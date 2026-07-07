import Dexie from "dexie";

// One database. Two tables: entries (the field data itself) and syncQueue
// (pending pushes to the backend). Entries are always written here first;
// syncQueue is drained separately whenever the device is online.
export const db = new Dexie("fieldlog");

db.version(1).stores({
  entries: "id, siteId, category, status, syncStatus, timestamp",
  syncQueue: "id, entryId, retryCount"
});

// v2 adds a dedicated photos table. Photos are stored as real Blobs, not
// object URLs, so they survive a page reload or the app being closed and
// reopened days later out in the field.
db.version(2).stores({
  entries: "id, siteId, category, status, syncStatus, timestamp",
  syncQueue: "id, entryId, retryCount",
  photos: "id, entryId"
});

function makeId() {
  return crypto.randomUUID();
}

function getDeviceId() {
  let deviceId = localStorage.getItem("fieldlog_device_id");
  if (!deviceId) {
    deviceId = makeId();
    localStorage.setItem("fieldlog_device_id", deviceId);
  }
  return deviceId;
}

// Stores a photo as a real Blob, keyed to the entry it belongs to. Returns
// the photo's id, which the entry stores as photoBlobId. Kept in its own
// table so entries stay small and fast to query and list.
async function savePhotoBlob(entryId, file) {
  const id = makeId();
  await db.photos.add({ id, entryId, blob: file });
  return id;
}

// Looks up a stored photo record, { id, entryId, blob }, or undefined if
// there is none. Callers turn blob into a display URL with
// URL.createObjectURL and must revoke it when done.
export async function getPhoto(photoId) {
  return db.photos.get(photoId);
}

// Called once a photo has been uploaded to R2 during sync. Stores the
// storage key on the entry so a retry does not upload the same photo twice.
export async function setPhotoKey(entryId, photoKey) {
  await db.entries.update(entryId, { photoKey });
}

// Saves an entry locally and queues it for sync. Never talks to the network
// directly. This function must succeed even with zero connectivity.
// Pass photoFile as a File or Blob if the entry has a photo attached; it
// is stored separately and referenced by photoBlobId.
export async function saveEntry({ photoFile, ...entryData }) {
  const id = makeId();
  const photoBlobId = photoFile ? await savePhotoBlob(id, photoFile) : null;

  const entry = {
    id,
    timestamp: new Date().toISOString(),
    deviceId: getDeviceId(),
    syncStatus: "pending",
    photoBlobId,
    photoKey: null,
    ...entryData
  };

  await db.entries.add(entry);
  await db.syncQueue.add({
    id: makeId(),
    entryId: entry.id,
    retryCount: 0
  });

  return entry;
}

export async function getAllEntries() {
  return db.entries.orderBy("timestamp").reverse().toArray();
}

export async function getPendingCount() {
  return db.entries.where("syncStatus").equals("pending").count();
}

export async function markSynced(entryId) {
  await db.entries.update(entryId, { syncStatus: "synced" });
  const queued = await db.syncQueue.where("entryId").equals(entryId).first();
  if (queued) await db.syncQueue.delete(queued.id);
}

export async function markFailed(entryId) {
  await db.entries.update(entryId, { syncStatus: "failed" });
}
