import { Router } from "express";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const entriesRouter = Router();

// Receives one entry from a client's sync queue. Idempotent on id, so a
// device that retries a submission after a dropped connection won't create
// a duplicate row.
entriesRouter.post("/", requireAuth, async (req, res) => {
  const {
    id, siteId, category, conditionRating, notes,
    gpsLat, gpsLng, timestamp, status, deviceId, photoKey
  } = req.body;

  if (!id || !siteId || !category) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  try {
    await pool.query(
      `INSERT INTO entries
        (id, site_id, category, condition_rating, notes, gps_lat, gps_lng, timestamp, status, device_id, submitted_by, photo_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (id) DO UPDATE SET photo_key = EXCLUDED.photo_key`,
      [id, siteId, category, conditionRating, notes, gpsLat, gpsLng, timestamp, status, deviceId, req.user.id, photoKey || null]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not save entry." });
  }
});

entriesRouter.get("/", requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM entries ORDER BY timestamp DESC LIMIT 200"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not fetch entries." });
  }
});
