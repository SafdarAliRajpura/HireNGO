// Copy for the staff review of NGO verifications at /admin/verifications (docs/MVP_SPEC.md, C3).
// Headings are { lead, emphasis }; the emphasis is in italics.

export const adminVerifications = {
  queue: {
    eyebrow: 'Platform admin',
    heading: { lead: 'NGO', emphasis: 'verifications' },
    intro:
      'NGOs waiting for a decision come first, oldest at the top. Aim to decide within two working days of each submission.',
    tabsLabel: 'Verification queues',
    tabs: { pending: 'Waiting', verified: 'Verified', rejected: 'Not approved' },
    loading: 'Loading the queue',
    loadFailed: {
      heading: { lead: 'We could not load', emphasis: 'the queue' },
      body: 'Check your connection and try again. If it keeps happening, the server may be restarting.',
      action: 'Try again',
    },
    empty: {
      pending: {
        heading: { lead: 'Nothing is', emphasis: 'waiting' },
        body: 'Every NGO that sent its details has a decision. New submissions appear here.',
      },
      verified: {
        heading: { lead: 'No verified', emphasis: 'NGOs yet' },
        body: 'NGOs you approve are listed here, the latest decision first.',
      },
      rejected: {
        heading: { lead: 'Nothing', emphasis: 'sent back' },
        body: 'NGOs that were not approved, or lost their verification, are listed here.',
      },
    },
    // "Sent 3 days ago", "Decided yesterday"
    sent: (when) => `Sent ${when}`,
    decided: (when) => `Decided ${when}`,
    overdue: 'Over two working days',
    documents: (count) => (count === 1 ? '1 document' : `${count} documents`),
    flags: {
      duplicates: (count) => (count === 1 ? '1 possible duplicate' : `${count} possible duplicates`),
      emailMismatch: 'Email not on its website',
      darpanId: 'Darpan ID looks wrong',
    },
  },

  review: {
    back: 'All verifications',
    loading: 'Loading the organization',
    loadFailed: {
      heading: { lead: 'We could not load', emphasis: 'this organization' },
      body: 'Check your connection and try again.',
      action: 'Try again',
    },
    notFound: {
      meta: { title: 'Organization not found' },
      heading: { lead: 'This organization is', emphasis: 'not here' },
      body: 'The link may be old, or the organization may have been closed.',
      action: 'Back to the queue',
    },
    status: {
      unsubmitted: 'Not sent yet',
      pending: 'Waiting for review',
      verified: 'Verified',
      rejected: 'Not approved',
    },
    sent: (date) => `Sent ${date}`,
    decided: (date, name) => (name ? `Decided ${date} by ${name}` : `Decided ${date}`),
    suspended: 'This organization is suspended.',
    sections: {
      registration: 'Registration',
      documents: 'Documents',
      checks: 'Automatic checks',
      organization: 'Organization',
      history: 'Earlier decisions',
    },
    fields: {
      darpanId: 'NGO Darpan ID',
      registrationNumber: 'Registration number',
      description: 'About',
      legalType: 'Legal type',
      founded: 'Founded',
      place: 'Based in',
      causes: 'Causes',
      website: 'Website',
      email: 'Contact email',
      phone: 'Phone',
      owner: 'Owner',
      notGiven: 'Not given',
      newTab: '(opens in a new tab)',
    },
    checks: {
      darpanId: {
        ok: 'The Darpan ID has the expected format.',
        bad: 'The Darpan ID does not have the expected format.',
      },
      duplicates: {
        none: 'No other NGO uses this Darpan ID or registration number.',
        some: (count) =>
          count === 1 ? 'Another NGO uses the same details:' : `${count} other NGOs use the same details:`,
        matches: { darpanId: 'Darpan ID', registrationNumber: 'registration number' },
        // "Same Darpan ID and registration number"
        same: (fields) => `Same ${fields}`,
      },
      emailDomain: {
        match: (domain) => `The contact email is on the website’s domain, ${domain}.`,
        mismatch: (domain, host) =>
          `The contact email is on ${domain}, but the website is on ${host}. Check that the email belongs to the NGO.`,
        'no-website': 'There is no website to compare the contact email with.',
      },
    },
    history: {
      none: 'No decisions yet. This is the first review.',
      decisions: { approve: 'Approved', reject: 'Not approved', revoke: 'Verification revoked' },
      by: (name) => `by ${name}`,
      badges: (names) => `Badges: ${names}`,
      reason: 'Reason',
      note: 'Note',
    },
    decision: {
      heading: 'Decision',
      readOnly: 'Only moderators can decide. You can read everything here.',
      settled: {
        unsubmitted: 'This NGO has not sent its details yet.',
        rejected:
          'This NGO was not approved. When it fixes its details and sends them again, it comes back to the queue.',
      },
      choice: {
        legend: 'What is your decision?',
        approve: { label: 'Approve', description: 'Verify the NGO and choose its badges.' },
        reject: { label: 'Send back', description: 'Say what to fix. The NGO can send its details again.' },
      },
      badges: {
        legend: 'Badges to show',
        hint: 'Give a badge only for a certificate you have checked.',
        missing: 'No certificate sent',
      },
      reason: {
        legend: 'Reason',
        options: {
          unreadable: 'A document cannot be read',
          mismatch: 'The details do not match',
          not_registered: 'Not a registered NGO',
          other: 'Something else',
        },
      },
      note: {
        label: 'Note to the NGO',
        hint: 'Say what to fix. The NGO sees this on HireNGO and in its email.',
      },
      revoke: {
        intro: 'If this NGO turns out not to qualify, revoke its verification. Its badges go at once and it is told why.',
        open: 'Revoke verification',
        cancel: 'Cancel',
      },
      submit: {
        approve: 'Approve and email the NGO',
        reject: 'Send back and email the NGO',
        revoke: 'Revoke and email the NGO',
      },
      saving: 'Saving…',
      done: {
        approve: 'Approved. The NGO’s owner and admins have been emailed.',
        reject: 'Sent back. The NGO’s owner and admins have been emailed.',
        revoke: 'Verification revoked. The NGO’s owner and admins have been emailed.',
      },
      errors: {
        reason: 'Pick a reason.',
        note: 'Add a note that tells the NGO what to fix.',
        noteTooLong: 'Keep the note to 1,000 characters.',
      },
    },
  },
}
