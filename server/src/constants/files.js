// Uploaded files (docs/MVP_SPEC.md, 7.14; docs/decisions/0004-file-storage.md).

export const FILE_PURPOSES = ['cv', 'verification', 'logo', 'export']
// Files are checked for type and size; `scanning` waits for a virus scanner.
export const FILE_STATUSES = ['uploading', 'scanning', 'clean', 'rejected']
export const FILE_NAME_MAX_LENGTH = 120

const MB = 1024 * 1024

export const LOGO_MAX_BYTES = 1 * MB
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export const DOCUMENT_MAX_BYTES = 10 * MB
export const DOCUMENT_TYPES = ['application/pdf', 'image/png', 'image/jpeg']
export const MAX_DOCUMENTS = 8

// One current CV per person (docs/MVP_SPEC.md, A3).
export const CV_MAX_BYTES = 5 * MB
export const CV_TYPES = ['application/pdf']

// How long a link to a file works.
export const FILE_LINK_SECONDS = 300
