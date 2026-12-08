# Gallery App (S3 + EC2)

The **same** image gallery as [`gallery-app`](../gallery-app) — upload an image,
the page shows everything as an **auto-rotating slideshow** — but uploads are
stored in an **AWS S3 bucket**, and the app is **deployed to an EC2 instance** so
it's reachable on the internet.

The code is **already complete** (S3 storage + Dockerfile). All you do is point it
at your own S3 bucket, then deploy it to EC2.

> **One file changed.** Only `lib/storage.js` differs from `gallery-app`. The
> routes, the frontend, and the Dockerfile are identical. That's the whole point
> of the "storage seam": four functions (`saveImage`, `listImages`, `readImage`,
> `deleteImage`) are the only thing that touches storage, so swapping in S3
> touches nothing else.

## Configure your S3 bucket

The app needs an S3 bucket to store images and AWS credentials to read/write it.
Three steps:

### 1. Create an S3 bucket

In the [AWS S3 Console](https://s3.console.aws.amazon.com/s3/buckets):

1. Click **Create bucket**.
2. Give it a globally-unique **name** (e.g. `your-name-gallery-uploads`).
3. Pick a **region** (e.g. `us-east-1`) — write it down, you'll need it.
4. Leave **Block all public access** ON (the default). The app serves images
   itself, so the bucket stays private — nothing is exposed to the internet.
5. Click **Create bucket**.

### 2. Create AWS access keys

In the [AWS IAM Console](https://console.aws.amazon.com/iam/):

1. Go to **Users → Create user**, give it a name (e.g. `gallery-app`).
2. Attach a policy that lets it use S3. For class use, **AmazonS3FullAccess**
   is the quickest; a least-privilege policy scoped to just your bucket is
   better practice.
3. Open the user → **Security credentials → Create access key** → choose
   **Application running outside AWS**.
4. Copy the **Access key ID** and **Secret access key** now — the secret is only
   shown once.

> ⚠️ Treat these keys like a password. Never commit them to git. `.env` is
> already git-ignored for this reason.

### 3. Set the environment variables

Copy the example file and fill in the four values from steps 1 and 2:

```bash
cp .env.example .env
```

```ini
S3_BUCKET=your-name-gallery-uploads      # the bucket from step 1
AWS_REGION=us-east-1                      # the bucket's region from step 1
AWS_ACCESS_KEY_ID=AKIA...                 # from step 2
AWS_SECRET_ACCESS_KEY=...                 # from step 2
```

## Deploy to an EC2 instance

The instance is launched in the **AWS Console** (point-and-click). You copy the
project up with a single `scp` command, then run a few commands in a
**browser-based terminal**. Because images live in S3 (not the server's disk),
you can stop, rebuild, or replace the instance and every image is still there.

### 1. Launch an EC2 instance

In the [EC2 Console](https://console.aws.amazon.com/ec2/) → **Launch instance**:

1. **Name** it (e.g. `gallery-server`).
2. **AMI:** Amazon Linux 2023.
3. **Instance type:** `t3.micro` (or `t2.micro`) is plenty.
4. **Key pair:** create one and **download the `.pem`** — you'll use it to copy
   the project up in step 2.
5. **Network settings → Security group:** allow
   - **SSH (port 22)** — needed for the file copy and the browser terminal, and
   - **HTTP (port 80)** — so people can reach the app (the launch wizard has an
     **"Allow HTTP traffic from the internet"** checkbox for this).
6. Click **Launch instance**, then note its **Public IPv4 address**.

### 2. Copy the project to the instance

You already filled in `.env` back in [Configure your S3 bucket](#configure-your-s3-bucket),
so the app's settings ride along inside the folder. On **your Mac**, from the
folder that contains the project, zip it and send it up with the key pair from
step 1:

```bash
scp -i your-key.pem gallery.zip ec2-user@<EC2_PUBLIC_IP>:~/
```

### 3. Connect from the browser

Select the instance → **Connect** → **EC2 Instance Connect** tab → **Connect**. A
terminal opens right in your browser — no `ssh` command needed.

### 4. Install Docker

In that browser terminal:

```bash
sudo dnf install -y docker            # install docker
sudo systemctl enable --now docker    # start it now + on every boot
sudo usermod -aG docker ec2-user      # lets you run docker without sudo (after you reconnect)
```

Then click **Connect** again to reopen the terminal — this activates the Docker
permission so you don't need `sudo` for the next commands.

### 5. Unzip and run

```bash
unzip gallery.zip
cd deployment-gallery-app-*            # the project folder you just unzipped
docker build -t gallery-app .
docker run --env-file .env -p 80:3000 gallery-app   # host port 80 → the app's port 3000
```

Open `http://<EC2_PUBLIC_IP>` — upload an image and it goes to your S3
bucket. Confirm it in the [S3 Console](https://s3.console.aws.amazon.com/s3/buckets)
→ your bucket → **Objects**.

(Mapping to port **80** means the URL needs no `:3000` — port 80 is the default
for `http://`.)

**Stop it:** press `Ctrl+C` in the terminal. (To keep it running after you close
the browser tab, start it detached instead: `docker run -d --env-file .env -p 80:3000 gallery-app`.)

## Configuration

| Env var                 | Required | Example                  | Notes                              |
| ----------------------- | -------- | ------------------------ | ---------------------------------- |
| `S3_BUCKET`             | yes      | `my-gallery-uploads`     | The bucket that stores uploads     |
| `AWS_REGION`            | yes      | `us-east-1`              | The bucket's region                |
| `AWS_ACCESS_KEY_ID`     | yes      | `AKIA...`                | Access key from your IAM user      |
| `AWS_SECRET_ACCESS_KEY` | yes      | `wJalr...`               | Secret for that access key         |

Credentials are read by the AWS SDK's default chain, so the access key in `.env`
is picked up automatically — `lib/storage.js` never reads the keys directly.

## How it works

```
app/
  page.js                  upload form + auto-rotating slideshow + delete
  api/images/
    route.js               GET (list)  ·  POST (upload)
    [name]/route.js        GET (serve bytes)  ·  DELETE
lib/
  storage.js               ★ S3 storage — the one file changed from gallery-app
```

Image bytes are streamed back **through** `/api/images/[name]` (a `GetObject`),
so the bucket stays **private** and the public API is byte-identical to the local
app. No public-read objects, no presigned URLs.

## API

| Method | Path                | Does                                           |
| ------ | ------------------- | ---------------------------------------------- |
| GET    | `/api/images`       | List uploaded images (S3 `ListObjectsV2`)      |
| POST   | `/api/images`       | Upload an image (multipart form, field `file`) |
| GET    | `/api/images/:name` | Return the raw image bytes (S3 `GetObject`)    |
| DELETE | `/api/images/:name` | Delete an image (S3 `DeleteObject`)            |
