# Deploy the demo

The demo is live at **https://hirengo.onrender.com**. It runs as one free web service on [Render](https://render.com), which builds the React app and serves it from the same address as the API, so the session cookie stays first-party and there is one thing to deploy. [`render.yaml`](../render.yaml) describes the service, and [decision 0002](decisions/0002-demo-hosting.md) explains the choices.

You need a Render account (sign in with GitHub), your Atlas cluster, a [Brevo](https://www.brevo.com) account for the sign-up and password emails, a [Backblaze](https://www.backblaze.com/cloud-storage) account for NGO logos and documents and, optionally, a [Google Cloud](https://console.cloud.google.com) project for "Continue with Google" and a [Sentry](https://sentry.io) account for error tracking. All of them have free plans.

## 1. Prepare the database

1. **Give the demo its own database user.** In Atlas, open **Database Users → Add New Database User**. Name it `hirengo-demo`, choose **Autogenerate Secure Password**, and under **Specific Privileges** give it only `readWrite` on the database `hirengo-demo`. If its password ever leaks, nothing else on the cluster is exposed.
2. **Build the demo connection string.** Start from the one in `server/.env`, then change three parts: the username to `hirengo-demo`, the password to the new one, and the database name (between `.mongodb.net/` and `?`) to `hirengo-demo`. Keep it out of `server/.env`, so local experiments never touch the demo.
3. **Let Render reach Atlas.** In Atlas, open **IP Access List → Add IP Address** and enter `0.0.0.0/0`, because the free plan has no fixed address. The database users' long, random passwords are then what protect the data.
4. **Load the sample roles and demo accounts** from your machine. Choose a demo password of 10 or more characters; the three demo accounts log in with it. In one PowerShell window at the repository root, run these one at a time:

   ```text
   $env:MONGODB_URI = '<demo connection string>'
   $env:DEMO_PASSWORD = '<demo password>'
   ```

   ```powershell
   $env:MONGODB_URI.Contains('/hirengo-demo?')
   ```

   ```powershell
   npm run seed
   ```

   ```powershell
   Remove-Item Env:MONGODB_URI, Env:DEMO_PASSWORD
   ```

   Single quotes keep a `$` in a password as typed. The check must print `True` before you seed. Values set in the terminal win over `server/.env`, so the seed touches the demo database only. It should end with `Seeded 12 NGOs with 32 roles.`, `Added 15 FAQ questions.` (or `Kept the 15 FAQ questions already there.` on a later run) and `Created 3 demo accounts: ...`; "bad auth" means the username or password in the connection string is wrong.

   In bash: `MONGODB_URI='<demo connection string>' DEMO_PASSWORD='<demo password>' npm run seed`.

## 2. Create two Sentry projects (optional)

Create an **Express** project named `hirengo-server` and a **React** project named `hirengo-web`, and copy each one's DSN: the `dsn:` address in Sentry's setup code, or **Settings → Projects → (project) → Client Keys (DSN)**. Skip Sentry's install steps; the code is already here. Without the DSNs the demo runs the same, with error tracking off.

## 3. Set up email with Brevo

Render's free plan blocks SMTP, so the server sends email through Brevo's HTTPS API ([decision 0003](decisions/0003-email-provider.md)). In Brevo:

1. Sign up for the free plan (300 emails a day).
2. Under **Senders, Domains & Dedicated IPs → Senders**, add the address the emails should come from, and confirm it with the code Brevo sends to it.
3. Under **SMTP & API → API Keys**, generate a key and copy it. Brevo shows it only once.
4. Under **Security → Authorized IPs**, make sure unknown IP addresses are not blocked. Render's addresses change, and Brevo would refuse the demo's emails.

Without a domain of your own, emails for a free address such as Gmail go out from one of Brevo's addresses on its behalf, so they may land in spam. A domain with SPF, DKIM and DMARC fixes that before going live.

## 4. Set up file storage with Backblaze B2

NGO logos and verification documents live in a private Backblaze B2 bucket, reached through its S3-compatible API ([decision 0004](decisions/0004-file-storage.md)). The free plan holds 10 GB and needs no card. In Backblaze:

1. Sign up for **B2 Cloud Storage** and pick the region your data should live in.
2. Under **Buckets → Create a Bucket**, name it (bucket names are unique across Backblaze, for example `hirengo-demo-files-<something of yours>`) and set **Files in Bucket are** to **Private**.
3. Copy the bucket's **Endpoint**, such as `s3.eu-central-003.backblazeb2.com`. `STORAGE_ENDPOINT` is that address with `https://` in front, and `STORAGE_REGION` is the part between `s3.` and `.backblazeb2.com` (here `eu-central-003`).
4. Under **Application Keys → Add a New Application Key**, name it `hirengo-demo`, allow access to **the new bucket only**, with **Read and Write** access. Copy the **keyID** and the **applicationKey**: Backblaze shows the second one only once.

The bucket needs no CORS rules: uploads go through the API, and the browser only follows the five-minute links the API signs. Keep the key out of chats and commits; if it leaks, delete it in Backblaze and make a new one.

## 5. Turn on Google sign-in (optional)

Without these two values the Google button stays hidden and everything else works. In the [Google Cloud console](https://console.cloud.google.com):

1. Create a project, for example `HireNGO demo`.
2. Open **Google Auth Platform** (in older layouts, **APIs & Services → OAuth consent screen**). Give the app the name HireNGO and a support email, and choose the **External** audience. While the app is in **Testing**, only the test users you add can sign in with Google; publish it when anyone should.
3. Under **Clients** (or **Credentials → Create credentials → OAuth client ID**), make a **Web application** client:
   - **Authorized JavaScript origins:** `https://<your-service>.onrender.com` and, for development, `http://localhost:5173`
   - **Authorized redirect URIs:** `https://<your-service>.onrender.com/api/v1/auth/callback/google` and `http://localhost:5173/api/v1/auth/callback/google`
4. Copy the **Client ID** and the **Client secret**. Put them in `server/.env` for development, and on Render in the next step. Keep the secret out of chats and commits.

Someone who signs up with Google has no account type yet, so they land on `/welcome`, which asks whether they are looking for work or represent an NGO, with the 18+ and Terms boxes, and then opens that onboarding. Signing in with Google to an existing account with the same email links the two.

## 6. Create the service

1. In the Render dashboard, choose **New → Blueprint** and connect this repository. Render reads `render.yaml`.
2. Fill in the values it asks for:

   | Variable | Value |
   | :-- | :-- |
   | `MONGODB_URI` | The demo connection string from step 1 |
   | `SENTRY_DSN` | The Node.js project's DSN, or empty |
   | `VITE_SENTRY_DSN` | The React project's DSN, or empty. It is built into the app, so changing it needs a new deploy |
   | `BREVO_API_KEY` | The key from step 3. Without it the demo sends no email |
   | `EMAIL_FROM` | The sender address you confirmed in step 3 |
   | `CONTACT_INBOX` | The team's address for copies of Contact us messages, or empty to read them only at `/admin/contact` |
   | `STORAGE_ENDPOINT` | `https://` and the bucket's endpoint, from step 4 |
   | `STORAGE_REGION` | The region in that endpoint, such as `eu-central-003` |
   | `STORAGE_BUCKET` | The bucket's name |
   | `STORAGE_ACCESS_KEY_ID` | The application key's keyID |
   | `STORAGE_SECRET_ACCESS_KEY` | The application key's applicationKey. Without the five storage values, NGOs cannot upload a logo or documents |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | The OAuth client from step 5, or empty to keep Google off |

   Render makes `BETTER_AUTH_SECRET` itself, sets `NODE_ENV` and `PORT`, and the app takes its address from Render, so `CLIENT_URL` is only needed for a custom domain. If the service already exists, add new values on its **Environment** page instead; saving them deploys again.
3. Deploy. The build installs both apps, builds the client and starts `node server/src/server.js`. Render switches traffic over only when **/api/health** answers.

## 7. Check it

- `https://<your-service>.onrender.com/api/health` shows `"db":"connected"`.
- Log in at `/login` with a demo account and the demo password.
- The service's log says `Email: sent through Brevo` when it starts. Sign up at `/signup` with your own address: the email arrives within a minute or two (look in spam too), and its link signs you in.
- The log also says `Files: stored in the STORAGE_BUCKET bucket`. Sign up as an NGO, add a logo during onboarding, and it shows on `/org`; the file appears in the bucket under `logo/`.
- With Google set up, `/signup` and `/login` show the Google button. A new Google account lands on `/welcome` to choose job seeker or NGO.
- Errors appear under **Issues** in Sentry, tagged with the commit and the request id that the API's log line and error reply carry.

## How the demo behaves

- **Deploys:** every push to `master` deploys once the GitHub checks pass.
- **Connections:** the API keeps each connection from Render's proxy open for two minutes (Node's default is five seconds), so the proxy never sends a request down one the API is closing, which visitors would see as a 502. When a deploy stops the old instance, requests still running get up to ten seconds to finish.
- **Free plan:** the service sleeps after 15 minutes without visits, so the first visit after a quiet spell takes up to a minute. Free services share 750 hours a month.
- **Security headers:** a strict Content-Security-Policy (scripts only from the site, the inline theme script allowed by its hash), HSTS, and Secure, httpOnly, SameSite=Lax session cookies over HTTPS.
- **Email:** sign-up confirmations, password resets and "your password was changed" notices go out through Brevo's free plan, up to 300 a day. Until HireNGO has a domain they come from Brevo on behalf of the sender address, so they may land in spam. The demo accounts are already confirmed.
- **Files:** logos and documents are private in the bucket. The app shows them through links that last five minutes, and a replaced or removed file is deleted from the bucket.

## Try a production build locally

Production refuses to start without `BETTER_AUTH_SECRET`, so set one in `server/.env` first, and stop the development API so port 5000 is free. From the repository root:

```powershell
npm run build; cd server; $env:NODE_ENV = "production"; $env:CLIENT_URL = "http://localhost:5000"; npm start
```

```bash
npm run build && cd server && NODE_ENV=production CLIENT_URL=http://localhost:5000 npm start
```

Then open **http://localhost:5000**: the API serves the built app with the production headers. It reads the rest of `server/.env`, so it uses the same database as development. In PowerShell, close the terminal afterwards so `NODE_ENV` does not stay set.

Back to the [README](../README.md).
