import { useEffect, useState } from "react";
import { getPhoto } from "../db";
import { getAuthHeaders } from "../supabaseClient";

const STATUS_LABEL = {
  pending: "Pending sync",
  synced: "Synced",
  failed: "Sync failed, will retry"
};

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

// Tries the local Dexie Blob first, since that is instant and works offline.
// Falls back to asking the backend for a signed R2 view URL, which is what
// makes this work on a device other than the one the photo was captured on,
// or after local storage has been cleared. Only one of photoBlobId or
// photoKey needs to be present.
function PhotoThumbnail({ photoBlobId, photoKey }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let objectUrl;
    let cancelled = false;

    async function load() {
      if (photoBlobId) {
        const record = await getPhoto(photoBlobId);
        if (record && !cancelled) {
          objectUrl = URL.createObjectURL(record.blob);
          setUrl(objectUrl);
          return;
        }
      }

      if (photoKey && !cancelled) {
        try {
          const res = await fetch(`${API_URL}/api/photos/view?key=${encodeURIComponent(photoKey)}`, {
            headers: await getAuthHeaders()
          });
          if (res.ok) {
            const { viewUrl } = await res.json();
            if (!cancelled) setUrl(viewUrl);
          }
        } catch {
          // No connection and no local copy. Nothing to show, not an error.
        }
      }
    }

    load();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoBlobId, photoKey]);

  if (!url) return null;
  return <img src={url} alt="Field site" className="entry-photo" />;
}

export default function EntryLog({ entries }) {
  if (entries.length === 0) {
    return <p className="empty">No entries yet. Submit one from the form tab.</p>;
  }

  return (
    <ul className="entry-log">
      {entries.map((entry) => (
        <li key={entry.id} className={`entry entry-${entry.status}`}>
          <div className="entry-header">
            <strong>{entry.siteId}</strong>
            <span className={`sync-badge sync-${entry.syncStatus}`}>
              {STATUS_LABEL[entry.syncStatus]}
            </span>
          </div>
          <div className="entry-meta">
            {entry.category} · rating {entry.conditionRating}/5 ·{" "}
            {new Date(entry.timestamp).toLocaleString()}
          </div>
          {entry.notes && <p className="entry-notes">{entry.notes}</p>}
          {(entry.photoBlobId || entry.photoKey) && (
            <PhotoThumbnail photoBlobId={entry.photoBlobId} photoKey={entry.photoKey} />
          )}
          {entry.gpsLat && (
            <div className="entry-gps">
              {entry.gpsLat.toFixed(4)}, {entry.gpsLng.toFixed(4)}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
