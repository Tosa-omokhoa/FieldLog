import { Router } from "express";
import crypto from "crypto";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireAuth } from "../middleware/requireAuth.js";

export const photosRouter = Router();

// R2 is S3-compatible, so the standard AWS SDK works against it. Only the
// endpoint and region differ from a real AWS setup.
const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
  }
});

// The client asks here first, uploads the photo directly to R2 with the
// URL this returns, then reports the key back as part of the entry it
// syncs. The photo bytes never pass through this server.
photosRouter.post("/presign", requireAuth, async (req, res) => {
  const { entryId, contentType } = req.body;

  if (!entryId) {
    return res.status(400).json({ error: "entryId is required." });
  }

  const extension = (contentType || "image/jpeg").split("/")[1] || "jpg";
  const key = `entries/${entryId}/${crypto.randomUUID()}.${extension}`;

  try {
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
      ContentType: contentType || "image/jpeg"
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
    res.json({ uploadUrl, key });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create an upload URL." });
  }
});

// The frontend calls this with a stored photo_key to get something it can
// actually put in an <img src>. Signed for ten minutes, generated fresh on
// each request rather than stored, since R2 keys can be long-lived but a
// public URL to them should not be.
photosRouter.get("/view", requireAuth, async (req, res) => {
  const { key } = req.query;

  if (!key) {
    return res.status(400).json({ error: "key is required." });
  }

  try {
    const command = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key
    });

    const viewUrl = await getSignedUrl(s3, command, { expiresIn: 600 });
    res.json({ viewUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create a view URL." });
  }
});
