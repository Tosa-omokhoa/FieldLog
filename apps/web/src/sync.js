import { db, markSynced, getPhoto, setPhotoKey } from "./db";
import { getAuthHeaders } from "./supabaseClient";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

// Uploads an entry's photo to R2 if it has one and it has not been uploaded
// yet. Returns the storage key, or null if there is no photo. Safe to call
// on every retry: once photoKey is set locally, this is a no-op, so a
// dropped connection after a successful upload never re-uploads the file.
async function uploadPhotoIfNeeded(entry) {
  if (!entry.photoBlobId) return null;
  if (entry.photoKey) return entry.photoKey;

  const photo = await getPhoto(entry.photoBlobId);
  if (!photo) return null;

  const contentType = photo.blob.type || "image/jpeg";

  const presignRes = await fetch(`${API_URL}/api/photos/presign`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
    body: JSON.stringify({ entryId: entry.id, contentType })
  });

  if (!presignRes.ok) throw new Error("Could not get an upload URL.");
  const { uploadUrl, key } = await presignRes.json();

  // The upload itself goes straight to R2 with no auth header, the
  // presigned URL is the permission.
  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: photo.blob
  });

  if (!uploadRes.ok) throw new Error("Photo upload to storage failed.");

  await setPhotoKey(entry.id, key);
  return key;
}

// Attempts to push every queued entry to the backend, uploading its photo
// first if it has one. Safe to call repeatedly; entries already synced are
// simply not in the queue anymore. Called on load, on a timer, and whenever
// the browser fires an "online" event.
export async function syncPendingEntries() {
  if (!navigator.onLine) return { attempted: 0, synced: 0 };

  const queued = await db.syncQueue.toArray();
  let synced = 0;

  for (const item of queued) {
    const entry = await db.entries.get(item.entryId);
    if (!entry) continue;

    try {
      const photoKey = await uploadPhotoIfNeeded(entry);

      const res = await fetch(`${API_URL}/api/entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({ ...entry, photoKey })
      });

      if (res.ok) {
        await markSynced(entry.id);
        synced += 1;
      } else {
        await db.syncQueue.update(item.id, { retryCount: item.retryCount + 1 });
      }
    } catch {
      // Offline mid-flight, a failed photo upload, or a failed request.
      // Leave it queued and try again on the next sync pass.
      await db.syncQueue.update(item.id, { retryCount: item.retryCount + 1 });
    }
  }

  return { attempted: queued.length, synced };
}

export function startSyncListener(onSyncComplete) {
  const run = () => syncPendingEntries().then(onSyncComplete);
  window.addEventListener("online", run);
  const interval = setInterval(run, 30000);
  run();
  return () => {
    window.removeEventListener("online", run);
    clearInterval(interval);
  };
}
