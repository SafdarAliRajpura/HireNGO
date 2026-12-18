# 0003. Email for the demo: Brevo over HTTPS

- **Status:** Accepted
- **Date:** 17 December 2026
- **Settles:** the gap "No email provider yet" in [decision 0001](0001-auth-library.md#7-gaps-and-how-we-close-them), the open item on whether the demo sends real emails, and adds the demo to the "Email" row of the [product plan](../PRODUCT_PLAN.md#6-architecture)

## 1. Context

The sign-up pages need email: the confirmation link, "you already have an account", and password reset. Until now the server printed each email to its log in development and refused to send in production.

The product plan names Resend or Amazon SES for email. The demo adds three limits:

- **No SMTP.** Render's free plan blocks outgoing SMTP ports (25, 465 and 587), so email has to leave over an HTTPS API.
- **No domain yet.** HireNGO does not have a domain of its own. Sending from one needs DNS records (SPF, DKIM and DMARC), which belong to the [go-live checklist](../PRODUCT_PLAN.md#9-go-live-checklist).
- **Free, and anyone can sign up.** A reviewer must be able to sign up with their own address and get the email.

## 2. Options considered

| Option | For | Against |
| :-- | :-- | :-- |
| Resend | A simple HTTP API, made for React Email | Without a verified domain it sends only to the account owner's address, so no one else could sign up |
| Amazon SES | Cheap at any volume | Starts in a sandbox that sends only to verified addresses. Leaving it needs a request to AWS and an AWS account with billing |
| Gmail over SMTP | Free, sends to anyone | Render's free plan blocks SMTP, and it needs an app password for a personal Google account |
| **Brevo** | A free plan of 300 emails a day to any address, an HTTP API, and one sender address verified by email, with no domain needed | Mail from a free mailbox such as Gmail goes out from a Brevo address on the sender's behalf and is more likely to land in spam. The API key can be limited to known IP addresses, and Render's can change |

## 3. Decision

**Brevo's transactional email API**, called with `fetch` from [`server/src/services/mailer.js`](../../server/src/services/mailer.js), with no SDK:

- **Request:** `POST https://api.brevo.com/v3/smtp/email` with the key in the `api-key` header, the email as HTML and plain text, the sender name "HireNGO" and the `EMAIL_FROM` address. It gives up after 10 seconds.
- **Settings:** `BREVO_API_KEY` and `EMAIL_FROM`. [`render.yaml`](../../render.yaml) lists both with `sync: false`, so their values are typed into Render's dashboard and never committed.
- **Where email goes:**

  | Where | What happens |
  | :-- | :-- |
  | Tests | Kept in an outbox in memory, which the tests read |
  | Development without the two settings | Printed to the API log, link included |
  | Both settings set, in development or production | Sent through Brevo |
  | Production without them | Not sent: the error is logged and reported to Sentry, and the server warns when it starts |

  The server's start log says which of these is in use.
- **Logs:** a sent email is logged with its subject and Brevo's message id, not the address. A failure is logged and reported to Sentry, and its message never contains the API key.
- **What visitors see:** Better Auth sends the sign-up email after it replies, so a failed send shows in the log and in Sentry, not on the page. The "Check your email" page lets the person ask for another link after a minute.

## 4. Consequences

- **Volume:** 300 emails a day is plenty for a demo. Alerts and digests in Phase 3 will need a paid plan or another provider.
- **Spam:** until there is a domain, emails come from Brevo on behalf of the `EMAIL_FROM` address and may land in spam. The "Check your email" pages say to look there.
- **Authorized IPs:** Brevo can refuse API calls from IP addresses it does not know. Render's outgoing addresses can change, so that blocking has to stay off for the demo. When it is on, sends fail with a 401 in the log.
- **Design:** every email is HTML in the site's woven design, with a plain-text version made from the same content ([`server/src/emails/layout.js`](../../server/src/emails/layout.js)). The layout is tables with inline styles, with no images or web fonts, so it looks the same in most inboxes and loads nothing from elsewhere. `npm run email:preview` writes the emails to files to look at. React Email can take over if the templates grow with the notifications in Phase 3.
- **Going live:** move the sender to HireNGO's own domain with SPF, DKIM and DMARC, and choose again between Brevo, Resend and SES for the volume by then. A switch changes `sendWithBrevo` and nothing else.
- **Setting it up:** the steps are in the README, under [Deploy the demo](../../README.md#deploy-the-demo).
