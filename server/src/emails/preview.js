// Writes every email, filled with sample details, to HTML files you can open in a browser, so the
// design can be checked without sending anything. Run it with: npm run email:preview
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { DEV_APP_URL as appUrl } from '../config/appUrl.js'
import * as emails from '../auth/emails.js'
import * as contact from './contact.js'
import * as roleReview from './roleReview.js'
import * as team from './team.js'
import * as verification from './verification.js'

const user = { name: 'Asha Rao', email: 'talent@hirengo.example', accountType: 'talent' }
const api = `${appUrl}/api/v1/auth`
const owner = { name: 'Meera Iyer', email: 'ngo-owner@hirengo.example', accountType: 'ngo' }
const org = { name: 'Seva Shiksha Trust', badges: ['12a', '80g'] }
const sentBack = {
  ...org,
  badges: [],
  verification: {
    reasonCode: 'mismatch',
    reason: 'The registration number on the certificate is E-2241/Pune.\nPlease correct it and send the details again.',
  },
}

const role = { _id: 'sample', title: 'Programme Coordinator', slug: 'programme-coordinator-seva-shiksha-trust', status: 'open' }
const decided = (reasonCode, reason) => ({ ...role, review: { reasonCode, reason } })

const contactMessage = {
  name: 'Asha Rao',
  email: 'talent@hirengo.example',
  topic: 'roles',
  reference: '3F9A2C',
  message: 'I applied for the Programme Coordinator role last week.\n\nHow do I know the NGO has read my application?',
}

const samples = {
  'verify-email': emails.verifyEmail({ user, url: `${api}/verify-email?token=sample&callbackURL=%2Fverify-email`, appUrl }),
  'existing-account': emails.existingAccount({ user, appUrl }),
  'reset-password': emails.resetPassword({ user, url: `${api}/reset-password/sample?callbackURL=%2Freset-password`, appUrl }),
  'password-changed': emails.passwordChanged({ user, appUrl }),
  'verification-approved': verification.verificationApproved({ user: owner, org, appUrl }),
  'verification-rejected': verification.verificationRejected({ user: owner, org: sentBack, appUrl }),
  'verification-revoked': verification.verificationRevoked({ user: owner, org: sentBack, appUrl }),
  'role-approved': roleReview.roleApproved({ user: owner, org, role, appUrl }),
  'role-sent-back': roleReview.roleSentBack({
    user: owner,
    org,
    role: decided('fee', 'Roles cannot ask for a registration fee.\nTake out the fee and publish again.'),
    appUrl,
  }),
  'role-removed': roleReview.roleRemoved({ user: owner, org, role: decided('unclear', 'This is not a real opening.'), appUrl }),
  'contact-received': contact.contactReceived({ message: contactMessage, appUrl }),
  'contact-copy': contact.contactCopy({ message: contactMessage, to: 'team@hirengo.example', appUrl }),
  'team-invite': team.teamInvite({
    invite: { email: 'ravi@example.org', role: 'recruiter', expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    org,
    inviter: owner,
    url: `${appUrl}/invite/sample`,
    appUrl,
  }),
}

const folder = join(tmpdir(), 'hirengo-email-previews')
mkdirSync(folder, { recursive: true })

for (const [name, email] of Object.entries(samples)) {
  const file = join(folder, `${name}.html`)
  writeFileSync(file, email.html)
  writeFileSync(join(folder, `${name}.txt`), email.text)
  console.log(`${email.subject}\n  ${pathToFileURL(file)}`)
}
console.log(`\nThe plain-text versions are next to them, in ${folder}`)
