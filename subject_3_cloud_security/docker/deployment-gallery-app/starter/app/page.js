"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const ROTATE_MS = 3000;

// Shown as the background when the gallery has no uploads yet.
const STARTER = { name: "__starter__", url: "/starter.svg", starter: true };

export default function Home() {
  const [images, setImages] = useState([]);
  const [current, setCurrent] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  // The background slideshow always has at least the starter image.
  const slides = images.length > 0 ? images : [STARTER];
  const active = slides[current] ?? slides[0];

  const load = useCallback(async () => {
    const res = await fetch("/api/images");
    const data = await res.json();
    setImages(data.images || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Keep `current` in range whenever the number of slides changes.
  useEffect(() => {
    setCurrent((c) => (slides.length === 0 ? 0 : c % slides.length));
  }, [slides.length]);

  // Auto-rotate the background (only when there's more than one slide).
  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(
      () => setCurrent((c) => (c + 1) % slides.length),
      ROTATE_MS
    );
    return () => clearInterval(id);
  }, [slides.length]);

  async function handleUpload(e) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/images", { method: "POST", body });
    setUploading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Upload failed.");
      return;
    }
    if (fileRef.current) fileRef.current.value = "";
    await load();
  }

  async function handleDelete(name) {
    await fetch(`/api/images/${encodeURIComponent(name)}`, { method: "DELETE" });
    await load();
  }

  function go(delta) {
    setCurrent((c) => (c + delta + slides.length) % slides.length);
  }

  return (
    <>
      {/* current image as the full-page background (keyed so it crossfades in) */}
      <div
        className="bg"
        key={active.name}
        style={{ backgroundImage: `url(${active.url})` }}
      />
      <div className="scrim" />

      {slides.length > 1 && (
        <>
          <button className="nav prev" onClick={() => go(-1)} aria-label="Previous">
            ‹
          </button>
          <button className="nav next" onClick={() => go(1)} aria-label="Next">
            ›
          </button>
        </>
      )}

      <main className="wrap">
        <header className="head">
          <h1>Image Gallery</h1>
          <p>Your uploads play as a rotating background — add more below.</p>
        </header>

        <div className="spacer" />

        {/* floating control panel along the bottom */}
        <section className="panel">
          {slides.length > 1 && (
            <div className="dots">
              {slides.map((img, i) => (
                <button
                  key={img.name}
                  className={i === current ? "dot active" : "dot"}
                  onClick={() => setCurrent(i)}
                  aria-label={`Go to image ${i + 1}`}
                />
              ))}
            </div>
          )}

          {images.length > 0 ? (
            <div className="thumbs">
              {images.map((img, i) => (
                <div className={i === current ? "thumb active" : "thumb"} key={img.name}>
                  <img src={img.url} alt={img.name} onClick={() => setCurrent(i)} />
                  <button
                    className="del"
                    onClick={() => handleDelete(img.name)}
                    aria-label="Delete image"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="hint">No uploads yet — add your first image below.</p>
          )}

          <form className="uploader" onSubmit={handleUpload}>
            <input ref={fileRef} type="file" accept="image/*" name="file" />
            <button type="submit" disabled={uploading}>
              {uploading ? "Uploading…" : "Upload"}
            </button>
          </form>
          {error && <p className="error">{error}</p>}
        </section>
      </main>
    </>
  );
}
