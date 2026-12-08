import path from "node:path";
import { deleteImage, readImage } from "@/lib/storage";

const MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
};

// GET /api/images/[name]  ->  the raw image bytes
export async function GET(_request, { params }) {
  const { name } = await params;
  try {
    const { buffer, name: safe } = await readImage(name);
    const type = MIME[path.extname(safe).toLowerCase()] || "application/octet-stream";
    return new Response(buffer, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

// DELETE /api/images/[name]
export async function DELETE(_request, { params }) {
  const { name } = await params;
  try {
    await deleteImage(name);
    return new Response(null, { status: 204 });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
