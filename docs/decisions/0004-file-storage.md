# 0004. File storage for the demo: Backblaze B2 over the S3 API

- **Status:** Accepted
- **Date:** 18 December 2026
- **Settles:** where uploaded files live ([MVP spec 7.14](../MVP_SPEC.md#714-files)), starting with NGO logos and verification documents in NGO onboarding (B2 and B3), and later CVs (A3)

## 1. Context

NGO onboarding asks for a logo (PNG, JPG or WebP, up to 1 MB) and verification documents: the registration certificate and, if held, 12A or 12AB, 80G, CSR-1 and FCRA (PDF, JPG or PNG, up to 10 MB each, at most eight). The talent profile will add CVs.

The spec says every file is private and the API hands out links that are valid for five minutes. The demo adds three limits:

- **No disk to keep.** Render's free plan has no persistent disk: files written next to the app vanish at every deploy and restart.
- **Free, with no card.** The demo should not need a payment card on any account.
- **Small database.** MongoDB Atlas's free tier holds 512 MB in total, shared with every other collection.

## 2. Options considered

| Option | For | Against |
| :-- | :-- | :-- |
| MongoDB GridFS | No new account; files sit next to the data | Uses the 512 MB that the data needs; every download passes through the API; no expiring links |
| Cloudinary | Free plan with no card, made for images | Free accounts cannot deliver PDFs until a security setting is changed; built around public media rather than private documents |
| Cloudflare R2 | 10 GB free, no fee for downloads, the S3 API | Needs a payment card on the account, even on the free tier |
| Amazon S3 | The reference S3 service | The free tier ends after 12 months and needs an AWS account with billing |
| **Backblaze B2** | 10 GB free with no card, private buckets, the S3 API with expiring links | Downloads are free only up to three times the stored data each month, which a demo stays well under |

## 3. Decision

**Backblaze B2, through its S3-compatible API**, called from [`server/src/services/storage.js`](../../server/src/services/storage.js) with [aws4fetch](https://github.com/mhart/aws4fetch), a small library that signs `fetch` requests, with no SDK:

- **Bucket:** one private bucket. Objects are named `<purpose>/<organization or user id>/<random id>`, never after the uploaded file.
- **Uploads** go through our API, not straight from the browser: the server checks the size and the real type from the file's first bytes (not its name or the type the browser claims), then stores it with that type and a `Content-Disposition` that downloads documents rather than opening them in the page.
- **Downloads:** `GET /api/v1/files/:fileId/link` gives a member of the file's organization a signed link valid for five minutes, and `GET /api/v1/files/:fileId/open` redirects to one, so a plain link or `<img>` works without the page asking first. The browser fetches the file from B2 itself.
- **Records:** each file has a record in the `files` collection (owner, organization, purpose, storage key, name, type and size), as in the spec.
- **Settings:** `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID` and `STORAGE_SECRET_ACCESS_KEY`. [`render.yaml`](../../render.yaml) lists them with `sync: false`, so their values are typed into Render's dashboard and never committed. Any S3-compatible service works with the same settings, so a move to R2 or S3 changes the settings, not the code.
- **Where files go:**

  | Where | What happens |
  | :-- | :-- |
  | Tests | Kept in memory |
  | Development without the settings | Kept in memory until the API restarts, with links served by the API itself |
  | All five settings set, in development or production | Stored in the bucket |
  | Production without them | Uploads are refused with `503 STORAGE_OFF`, and the server warns when it starts |

  The server's start log says which of these is in use.

## 4. Consequences

- **No virus scan yet.** Files are checked for type and size only, and only members of the uploading organization (and, later, HireNGO staff) can fetch them. The spec's `scanning` status stays unused until a scanner is added; that belongs to the [go-live checklist](../PRODUCT_PLAN.md#9-go-live-checklist).
- **Content Security Policy:** the bucket's address is added to `img-src`, so a logo can be shown from its signed link.
- **Space:** 10 GB holds about a thousand NGOs' documents at the upper limits. Old files are deleted from the bucket when an NGO replaces or removes them.
- **Setting it up:** create a Backblaze account, a private bucket and an application key limited to that bucket, then add the five settings on Render. The steps are in the README, under [Deploy the demo](../../README.md#deploy-the-demo).
