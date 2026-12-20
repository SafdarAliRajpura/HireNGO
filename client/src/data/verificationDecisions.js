// Why a moderator did not verify an NGO, as the NGO reads it, and the names of the badges a
// verified NGO can show. server/src/constants/verification.js holds the same reasons for the
// emails.

export const decisionReasons = {
  unreadable: 'A document could not be read.',
  mismatch: 'The details do not match the documents.',
  not_registered: 'We could not confirm that this is a registered NGO.',
  other: 'Something needs another look.',
}

export const badgeNames = {
  '12a': '12A',
  '80g': '80G',
  csr1: 'CSR-1',
  fcra: 'FCRA',
}
