# Gallery App

A simple image gallery: **upload an image**, and the page shows everything you've
uploaded as an **auto-rotating slideshow**. Images are stored on the local
filesystem (in `uploads/`). No database, no accounts — just the essentials.

Built with **Next.js (App Router) + React**. See [`PLAN.md`](./PLAN.md) for the
design and the two-app roadmap (this local version → an S3 + EC2 deploy version).

## Run it locally

```bash
cd resources/gallery-app
npm install
npm run dev
```

Then open <http://localhost:3000>. Upload an image and it joins the slideshow.
Uploaded files land in `resources/gallery-app/uploads/`.

## How it works

```
app/
  page.js                  upload form + auto-rotating slideshow + delete
  api/images/
    route.js               GET (list)  ·  POST (upload)
    [name]/route.js        GET (serve bytes)  ·  DELETE
lib/
  storage.js               local-filesystem storage (the one "swap point")
uploads/                   your uploaded images (created at runtime)
```

All file access goes through the four functions in `lib/storage.js`
(`saveImage`, `listImages`, `readImage`, `deleteImage`). Nothing else touches
storage — which is what makes the future S3 version "the same app, one file
changed."

## API

| Method | Path                | Does                                         |
| ------ | ------------------- | -------------------------------------------- |
| GET    | `/api/images`       | List uploaded images                         |
| POST   | `/api/images`       | Upload an image (multipart form, field `file`) |
| GET    | `/api/images/:name` | Return the raw image bytes                    |
| DELETE | `/api/images/:name` | Delete an image                              |

## Not included (on purpose)

Docker, S3, EC2, auth, databases, captions, search. Kept minimal so the app stays
readable for students. Docker comes next as a separate step; the S3 + EC2 version
lives in `deploy-gallery-app`.
