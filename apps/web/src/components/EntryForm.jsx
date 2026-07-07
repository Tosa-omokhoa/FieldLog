import { useState, useEffect } from "react";
import { saveEntry } from "../db";

const CATEGORIES = ["infrastructure", "environmental", "equipment", "other"];

export default function EntryForm({ onSaved }) {
  const [siteId, setSiteId] = useState("");
  const [category, setCategory] = useState("infrastructure");
  const [conditionRating, setConditionRating] = useState(3);
  const [notes, setNotes] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [gps, setGps] = useState(null);
  const [status, setStatus] = useState("");

  // The preview URL is transient, just for showing the picked photo before
  // save. The actual persisted copy lives in Dexie as a Blob, wired up in
  // saveEntry. Revoke the preview URL whenever it changes or unmounts, so
  // it doesn't leak.
  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  function captureGps() {
    if (!navigator.geolocation) {
      setStatus("GPS not available on this device.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus("Location captured.");
      },
      () => setStatus("Could not get location. You can still submit without it.")
    );
  }

  function handlePhoto(e) {
    const file = e.target.files[0];
    if (file) setPhotoFile(file);
  }

  function severityFromRating(rating) {
    if (rating <= 2) return "critical";
    if (rating === 3) return "warning";
    return "normal";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!siteId.trim()) {
      setStatus("Site ID is required.");
      return;
    }

    await saveEntry({
      siteId: siteId.trim(),
      category,
      conditionRating: Number(conditionRating),
      notes: notes.trim(),
      gpsLat: gps?.lat ?? null,
      gpsLng: gps?.lng ?? null,
      status: severityFromRating(conditionRating),
      photoFile
    });

    setStatus("Saved. It will sync automatically when you're online.");
    setSiteId("");
    setNotes("");
    setPhotoFile(null);
    setGps(null);
    onSaved?.();
  }

  return (
    <form onSubmit={handleSubmit} className="entry-form">
      <label>
        Site ID
        <input value={siteId} onChange={(e) => setSiteId(e.target.value)} placeholder="e.g. SITE-014" />
      </label>

      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>

      <label>
        Condition rating: {conditionRating}
        <input
          type="range"
          min="1"
          max="5"
          value={conditionRating}
          onChange={(e) => setConditionRating(e.target.value)}
        />
      </label>

      <label>
        Notes
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </label>

      <div className="row">
        <button type="button" onClick={captureGps}>
          {gps ? `GPS: ${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}` : "Capture GPS"}
        </button>
        <label className="photo-input">
          Photo
          <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} />
        </label>
      </div>

      {photoPreview && <img src={photoPreview} alt="Captured site photo" className="preview" />}

      <button type="submit" className="submit">Save entry</button>
      {status && <p className="status">{status}</p>}
    </form>
  );
}
