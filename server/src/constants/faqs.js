// The FAQ (Week 2): questions grouped by who they are for, each group in the order staff set.

// everyone: about HireNGO itself; talent: for job seekers and volunteers; ngo: for NGO teams.
export const FAQ_AUDIENCES = ['everyone', 'talent', 'ngo']

export const FAQ_LIMITS = {
  questionMin: 10,
  questionMax: 160,
  answerMin: 20,
  answerMax: 2000,
  // Hidden questions count too, so a group stays short enough to read.
  perAudience: 50,
}

export const FAQ_DIRECTIONS = ['up', 'down']

// How FAQ changes are named in the audit log. Each entry's target is the question.
export const FAQ_ACTIONS = {
  create: 'faq.create',
  edit: 'faq.edit',
  hide: 'faq.hide',
  show: 'faq.show',
  move: 'faq.move',
}
