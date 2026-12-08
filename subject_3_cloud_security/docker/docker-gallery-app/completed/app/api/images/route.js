import { NextResponse } from "next/server";
import { listImages, saveImage } from "@/lib/storage";

// Always reflect the current uploads dir (no static caching of this route).
export const dynamic = "force-dynamic";

// GET /api/images  ->  { images: StoredImage[] }
export async function GET() {
  const images = await listImages();
  return NextResponse.json({ images });
}

// POST /api/images  (multipart form, field "file")  ->  { name }
export async function POST(request) {
  const form = await request.formData();
  const file = form.get("file");

  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (!file.type || !file.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "Only image files are allowed." },
      { status: 415 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const { name } = await saveImage(buffer, file.name);
  return NextResponse.json({ name }, { status: 201 });
}
