import { FREE_EMAIL_DOMAINS } from './verification.js'

// The scam checks a role goes through when it is published, and when a live role's text or pay
// changes (docs/MVP_SPEC.md, 6.6), and the staff review of the roles they hold back (C4). The
// rules are data, so they can be tuned from what moderators see. A match sends the role to
// review; nothing is rejected automatically.

export const REVIEW_RULES = ['fee', 'payment-id', 'contact', 'pay-outlier', 'repeat']

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Patterns for each rule that reads the role's text. Each finds the words to highlight.
export const TEXT_RULES = {
  // Requests for money, in English, Hinglish and Hindi.
  fee: [
    /\b(?:registration|regn?\.?|security|processing|training|joining|application|admission|enrol(?:l)?ment|form|interview|kit|uniform|verification|documentation|placement|onboarding|caution)\s*(?:fee|fees|charge|charges|amount|deposit|money)\b/i,
    /\brefundable\s+(?:fee|fees|deposit|amount)\b/i,
    /\badvance\s+(?:payment|fee|fees|amount|deposit)\b/i,
    /\bpay\s+(?:(?:a|the|an)\s+)?(?:small\s+)?(?:fee\s+)?(?:to|before)\s+(?:apply|applying|join|joining|register|registering|start|starting|confirm)\b/i,
    /\bpay\s+(?:rs\.?|inr|₹)\s*[\d,]+(?:\s*\/-)?\s+(?:to|for|before)\b/i,
    /\bdeposit\s+(?:of\s+)?(?:rs\.?|inr|₹)\s*\d[\d,]*/i,
    /\b(?:fee|fees|fis|paise|paisa|rupaye|rupees|amount|charges?)\s+(?:jama|bharni|bharna|bharo|bharen|dena|deni|dene|dijiye|lagega|lagegi|lagenge)\b/i,
    /\bshulk\b/i,
    /शुल्क|फ़ीस|फीस/,
  ],
  // UPI IDs (name@okaxis: no dot after the @, unlike an email address) and payment links.
  'payment-id': [
    /\b[a-z0-9][a-z0-9._-]{1,63}@[a-z][a-z0-9]{1,29}\b(?!\.[a-z0-9])/i,
    /\bupi:\/\/pay\S*/i,
    /\b(?:p\.paytm\.me|paytm\.me|rzp\.io|razorpay\.me|pages\.razorpay\.com|paypal\.me|phon\.pe|instamojo\.com|imjo\.in|pmny\.in|gpay\.app\.goo\.gl|pay\.google\.com)\/\S*/i,
  ],
  // Phone numbers, personal email addresses and messaging-app links: contact goes through
  // applications, and until then through the role's apply email.
  contact: [
    /(?<![\d₹,])(?:\+?91[\s-]*|0)?[6-9](?:\d{9}|\d{4}[\s-]\d{5}|\d{2}[\s-]\d{3}[\s-]\d{4})(?!\d)/,
    /(?<![\d₹,])0\d{2,4}[\s-]\d{6,8}(?!\d)/,
    new RegExp(`\\b[a-z0-9._%+-]+@(?:${FREE_EMAIL_DOMAINS.map(escape).join('|')})\\b`, 'i'),
    /\b(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|web\.whatsapp\.com|t\.me|telegram\.me|telegram\.dog|signal\.me|m\.me|ig\.me)\/\S*/i,
  ],
}

// Pay outside this range a month (a year's pay is divided by 12) is worth a second look.
export const PAY_OUTLIER = { monthlyMin: 5_000, monthlyMax: 300_000 }

// A role rejected or removed in review within this many days sends the organization's next
// roles to review too.
export const REPEAT_WINDOW_DAYS = 30

// Each match is kept to this many characters, and a role keeps at most this many matches.
export const FLAG_MATCH_LENGTH = 120
export const MAX_FLAGS = 20

// The moderator's decisions on a role in review, and the queues they make.
export const REVIEW_DECISIONS = ['approved', 'rejected', 'removed']
export const ROLE_REVIEW_QUEUES = ['waiting', ...REVIEW_DECISIONS]
export const ROLE_REVIEW_PAGE_SIZE = 20

// Why a moderator sends a role back or removes it. The label opens the email to the NGO, and
// client/src/data/roleReviewReasons.js holds the same labels for the app.
export const ROLE_DECISION_REASONS = {
  fee: 'It asks applicants for money.',
  contact: 'It asks people to get in touch outside HireNGO.',
  pay: 'The pay does not look right for this role.',
  unclear: 'The role is unclear or does not look genuine.',
  other: 'Something needs another look.',
}
export const ROLE_DECISION_REASON_IDS = Object.keys(ROLE_DECISION_REASONS)
export const ROLE_DECISION_NOTE_MAX_LENGTH = 1000
