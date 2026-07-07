import pg from "pg";
import "dotenv/config";

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL
});

// Run once on boot. Idempotent, safe to run every start during Phase 1.
export async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS entries (
      id UUID PRIMARY KEY,
      site_id TEXT NOT NULL,
      category TEXT NOT NULL,
      condition_rating INTEGER NOT NULL,
      notes TEXT,
      gps_lat DOUBLE PRECISION,
      gps_lng DOUBLE PRECISION,
      timestamp TIMESTAMPTZ NOT NULL,
      status TEXT NOT NULL,
      device_id TEXT NOT NULL,
      submitted_by TEXT,
      photo_key TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    );
  `);

  await pool.query(`
    ALTER TABLE entries ADD COLUMN IF NOT EXISTS photo_key TEXT;
  `);
}
