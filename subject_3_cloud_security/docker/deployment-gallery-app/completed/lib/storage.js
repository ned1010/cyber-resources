import path from "node:path";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

/**
 * The S3 version of the storage seam.
 *
 * This is the ONLY file that differs from `gallery-app`. It implements exactly
 * the same four functions (saveImage / listImages / readImage / deleteImage)
 * with the same return shapes — so every route handler and the whole frontend
 * stay byte-identical. "Same app, one file changed."
 *
 * Config comes from the environment:
 *   S3_BUCKET   (required)  the bucket name, e.g. "my-gallery-uploads"
 *   AWS_REGION  (required)  the bucket's region, e.g. "us-east-1"
 *
 * Credentials are NOT read here. The AWS SDK resolves them automatically from
 * the default chain — the access keys you set in `.env` (see README step 3) are
 * picked up for you.
 *
 * @typedef {Object} StoredImage
 * @property {string} name        Stored object key (the id).
 * @property {string} url         Path the browser uses to fetch the bytes.
 * @property {number} size        Object size in bytes.
 * @property {number} uploadedAt  Last-modified time (ms since epoch).
 */

const BUCKET = process.env.S3_BUCKET;
const REGION = process.env.AWS_REGION;

/** Build the client lazily so a missing env var fails with a clear message. */
let _client;
function s3() {
  if (!BUCKET) {
    throw new Error("S3_BUCKET is not set. See .env.example / README.");
  }
  if (!_client) {
    // region falls back to the SDK's default chain if REGION is undefined.
    _client = new S3Client(REGION ? { region: REGION } : {});
  }
  return _client;
}

/** Strip path separators and odd characters so a key is safe to store. */
function safeName(name) {
  return path.basename(name || "image").replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Save an uploaded image and return its stored name (the S3 object key).
 *
 * Note: we don't set ContentType here. The bucket stays private and bytes are
 * always served back through `app/api/images/[name]/route.js`, which sets the
 * Content-Type from the file extension — so the on-S3 content type is unused.
 *
 * @param {Buffer} buffer
 * @param {string} originalName
 * @returns {Promise<{ name: string }>}
 */
export async function saveImage(buffer, originalName) {
  const name = `${Date.now()}-${safeName(originalName)}`;
  await s3().send(
    new PutObjectCommand({ Bucket: BUCKET, Key: name, Body: buffer })
  );
  return { name };
}

/**
 * List stored images, newest last (so the slideshow plays in upload order).
 * @returns {Promise<StoredImage[]>}
 */
export async function listImages() {
  const out = await s3().send(new ListObjectsV2Command({ Bucket: BUCKET }));
  const items = (out.Contents || [])
    .filter((obj) => obj.Key && !obj.Key.startsWith("."))
    .map((obj) => ({
      name: obj.Key,
      url: `/api/images/${encodeURIComponent(obj.Key)}`,
      size: obj.Size ?? 0,
      uploadedAt: obj.LastModified ? obj.LastModified.getTime() : 0,
    }));
  return items.sort((a, b) => a.uploadedAt - b.uploadedAt);
}

/**
 * Read the raw bytes of one stored image.
 * @param {string} name
 * @returns {Promise<{ buffer: Buffer, name: string }>}
 */
export async function readImage(name) {
  const safe = safeName(name);
  const out = await s3().send(
    new GetObjectCommand({ Bucket: BUCKET, Key: safe })
  );
  // transformToByteArray() buffers the stream and frees the socket (v3 way).
  const buffer = Buffer.from(await out.Body.transformToByteArray());
  return { buffer, name: safe };
}

/**
 * Delete one stored image.
 * @param {string} name
 * @returns {Promise<void>}
 */
export async function deleteImage(name) {
  const safe = safeName(name);
  await s3().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: safe }));
}
