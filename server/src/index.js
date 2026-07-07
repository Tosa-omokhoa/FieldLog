import express from "express";
import cors from "cors";
import "dotenv/config";
import { ensureSchema } from "./db.js";
import { entriesRouter } from "./routes/entries.js";
import { photosRouter } from "./routes/photos.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json({ limit: "10mb" }));

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/api/entries", entriesRouter);
app.use("/api/photos", photosRouter);

ensureSchema()
  .then(() => {
    app.listen(PORT, () => console.log(`FieldLog API running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to set up database schema:", err);
    process.exit(1);
  });
