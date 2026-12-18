import { useState } from 'react'
import { DOCUMENT_KINDS, DOCUMENT_TYPES, MAX_DOCUMENTS, nextDocumentKind } from '../../lib/ngoOrganization.js'
import FileButton from '../forms/FileButton.jsx'
import SelectField from '../forms/SelectField.jsx'

/**
 * Adds a verification document: which one it is, then its file, which uploads at once.
 * After each upload the choice moves on to the next document not sent yet. With eight sent,
 * a note takes its place. id goes on the document choice, which the error summary links to.
 */
export default function DocumentUpload({ copy, id, documents, busy, invalid, onUpload }) {
  const [kind, setKind] = useState(() => nextDocumentKind(documents))
  const [count, setCount] = useState(documents.length)
  // A new list (one more or one fewer) offers the next document again.
  if (documents.length !== count) {
    setCount(documents.length)
    setKind(nextDocumentKind(documents))
  }

  if (documents.length >= MAX_DOCUMENTS) {
    return <p className="mt-4 text-sm text-fg-muted">{copy.full}</p>
  }

  const kinds = DOCUMENT_KINDS.map((value) => ({
    value,
    label: value === 'registration' ? `${copy.kinds[value]} (${copy.required})` : copy.kinds[value],
  }))

  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
      <SelectField
        id={id}
        label={copy.kind}
        name="documentKind"
        placeholder={false}
        options={kinds}
        value={kind}
        aria-invalid={invalid || undefined}
        onChange={(event) => setKind(event.target.value)}
      />
      <FileButton
        accept={DOCUMENT_TYPES.join(',')}
        loading={busy === 'upload'}
        loadingLabel={copy.uploading}
        onFile={(file) => onUpload(kind, file)}
      >
        {copy.choose}
      </FileButton>
    </div>
  )
}
