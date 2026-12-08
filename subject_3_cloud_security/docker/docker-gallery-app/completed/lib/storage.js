import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Where uploaded images live. Override with the UPLOAD_DIR env var.
 * Defaults to <project>/uploads.
 */
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

/**
 * The storage contract. Both this local-filesystem version and the future S3
 * version (in `deploy-gallery-app`) implement exactly these four functions —
 * nothing else in the app touches storage. Swap this file, keep the rest.
 *
 * @typedef {Object} StoredImage
 * @property {string} name        Stored filename (the id).
 * @property {string} url         Path the browser uses to fetch the bytes.
 * @property {number} size        File size in bytes.
 * @property {number} uploadedAt  Last-modified time (ms since epoch).
 */

async function ensureDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

/** Strip path separators and odd characters so a filename is safe to store. */
function safeName(name) {
  return path.basename(name || "image").replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Save an uploaded image and return its stored name.
 * @param {Buffer} buffer
 * @param {string} originalName
 * @returns {Promise<{ name: string }>}
 */
export async function saveImage(buffer, originalName) {
  await ensureDir();
  const name = `${Date.now()}-${safeName(originalName)}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return { name };
}

/**
 * List stored images, newest last (so the slideshow plays in upload order).
 * @returns {Promise<StoredImage[]>}
 */
export async function listImages() {
  await ensureDir();
  const files = await fs.readdir(UPLOAD_DIR);
  const items = await Promise.all(
    files
      .filter((f) => !f.startsWith("."))
      .map(async (name) => {
        const stat = await fs.stat(path.join(UPLOAD_DIR, name));
        return {
          name,
          url: `/api/images/${encodeURIComponent(name)}`,
          size: stat.size,
          uploadedAt: stat.mtimeMs,
        };
      })
  );
  return items.sort((a, b) => a.uploadedAt - b.uploadedAt);
}

/**
 * Read the raw bytes of one stored image.
 * @param {string} name
 * @returns {Promise<{ buffer: Buffer, name: string }>}
 */
export async function readImage(name) {
  const safe = safeName(name);
  const buffer = await fs.readFile(path.join(UPLOAD_DIR, safe));
  return { buffer, name: safe };
}

/**
 * Delete one stored image.
 * @param {string} name
 * @returns {Promise<void>}
 */
export async function deleteImage(name) {
  const safe = safeName(name);
  await fs.unlink(path.join(UPLOAD_DIR, safe));
}
