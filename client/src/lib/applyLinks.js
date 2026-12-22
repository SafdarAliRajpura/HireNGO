// Until applying on HireNGO arrives, people apply to a role by email. A mailto: link alone does
// nothing on a computer with no email app set up, so the role's page also offers Gmail and Outlook
// on the web.

const encode = encodeURIComponent

/**
 * Links that start the application email, with the address, subject and body filled in:
 * { gmail, outlook, app }. gmail and outlook open the web compose page; app is a mailto: link for
 * the device's own email app.
 */
export function composeLinks({ to, subject, body }) {
  return {
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encode(to)}&su=${encode(subject)}&body=${encode(body)}`,
    outlook: `https://outlook.live.com/mail/0/deeplink/compose?to=${encode(to)}&subject=${encode(subject)}&body=${encode(body)}`,
    app: `mailto:${to}?subject=${encode(subject)}&body=${encode(body)}`,
  }
}
