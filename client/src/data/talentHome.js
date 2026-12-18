// Copy for the talent home at /app (docs/MVP_SPEC.md, 7.3): the profile card and "Roles for you".
// Headings are { lead, emphasis }; the emphasis is in italics.

export const talentHome = {
  profile: {
    label: 'Your profile',
    // "45% complete"
    complete: 'complete',
    // Read out in place of the loom, which only draws the same list.
    summary: (done, missing) =>
      missing.length === 0 ? `Everything is in: ${done.join(', ')}.` : `In: ${done.join(', ') || 'nothing yet'}. Still to add: ${missing.join(', ')}.`,
    next: 'Next to add',
    // Before onboarding is finished, the card asks for that first.
    setUp: {
      title: 'Finish setting up',
      hint: 'Four short steps: what you are looking for, your causes, your skills and your time.',
      action: 'Continue setting up',
    },
    done: {
      title: 'Your profile is complete',
      hint: 'NGOs see the whole picture. Keep it fresh as your work grows.',
    },
    // The editor for these is still to come; until then the action opens the profile page.
    soon: 'The profile editor is on its way.',
    // Each item of the meter, in the order the server suggests them. short: its name in the
    // read-out summary. step: the onboarding step that sets it. page: the workroom page that will.
    items: {
      name: {
        short: 'name',
        label: 'Your name',
        hint: 'NGOs see it on every application.',
        action: 'Open your profile',
        page: 'profile',
      },
      causes: {
        short: 'causes',
        label: 'Your causes',
        hint: 'Pick the causes you care about, and roles for you will follow them.',
        action: 'Pick your causes',
        step: 'causes',
      },
      skills: {
        short: 'skills',
        label: 'Three or more skills',
        hint: 'Skills help NGOs see what you can bring.',
        action: 'Add your skills',
        step: 'skills',
      },
      city: {
        short: 'city',
        label: 'Your city',
        hint: 'So NGOs know where you are, and you see roles you can reach.',
        action: 'Add your city',
        step: 'availability',
      },
      headline: {
        short: 'headline',
        label: 'A headline',
        hint: 'One line on who you are, like “Teacher and youth mentor”.',
        action: 'Open your profile',
        page: 'profile',
      },
      background: {
        short: 'experience',
        label: 'Your experience',
        hint: 'Where you have worked, studied or volunteered.',
        action: 'Open your profile',
        page: 'profile',
      },
      cv: {
        short: 'CV',
        label: 'Your CV',
        hint: 'A PDF that NGOs can read when you apply.',
        action: 'Open your profile',
        page: 'profile',
      },
    },
    loading: 'Loading your profile',
    error: {
      text: 'We could not load your profile.',
      action: 'Try again',
    },
  },

  roles: {
    heading: { lead: 'Roles for', emphasis: 'you' },
    // "Open volunteer roles in Education and Healthcare, newest first."
    kinds: { job: 'paid roles', volunteer: 'volunteer roles', any: 'roles' },
    intro: (kind, causes) =>
      causes ? `Open ${kind} in ${causes}, newest first.` : `The newest open ${kind} across every cause.`,
    // Shown when the profile has no causes yet.
    pickCauses: 'Pick your causes to see roles picked for you.',
    pickCausesAction: 'Pick your causes',
    seeAll: (total) => `See all ${total.toLocaleString('en-IN')}`,
    seeAllLabel: (total) => `See all ${total.toLocaleString('en-IN')} roles for you`,
    loading: 'Finding roles for you',
    empty: {
      heading: { lead: 'Nothing open', emphasis: 'yet' },
      body: 'No open roles match your causes right now. New ones arrive every week; until then, browse everything that is open.',
      action: 'Browse all roles',
    },
    error: {
      heading: { lead: 'The loom', emphasis: 'stalled' },
      body: 'We could not load roles for you. Check your connection and try again.',
      action: 'Try again',
    },
  },
}
