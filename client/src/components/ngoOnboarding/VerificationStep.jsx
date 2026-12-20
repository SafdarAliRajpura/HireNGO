import { EDITABLE_VERIFICATION, normalizeDarpanId } from '../../lib/ngoOrganization.js'
import FieldMessage from '../forms/FieldMessage.jsx'
import TextField from '../forms/TextField.jsx'
import { describedBy } from '../forms/fieldStyles.js'
import DocumentList from './DocumentList.jsx'
import DocumentUpload from './DocumentUpload.jsx'
import VerificationStatus from './VerificationStatus.jsx'

/**
 * Step 2: the NGO Darpan ID, the registration number and the documents, which upload as soon
 * as they are chosen. After a rejection the review's reason sits on top of the form. While a
 * review is pending, or once verified, the details are shown and cannot change; readOnly shows
 * them that way too (for a recruiter, who may not change them).
 * busy: 'upload' or 'remove' while a document is being sent or removed.
 */
export default function VerificationStep({
  copy,
  ids,
  verification,
  details,
  onChange,
  errors,
  busy,
  onUpload,
  onRemove,
  readOnly = false,
}) {
  const editable = !readOnly && EDITABLE_VERIFICATION.includes(verification.status)
  const documents = verification.documents
  const { documents: documentsCopy } = copy

  if (!editable) {
    const rows = [
      [copy.darpanId.label, verification.darpanId],
      [copy.registrationNumber.label, verification.registrationNumber],
    ]
    return (
      <div className="space-y-8">
        <VerificationStatus copy={copy.status} verification={verification} />
        <dl className="grid gap-6 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm font-semibold text-fg">{label}</dt>
              <dd className={`mt-1 break-words ${value ? 'text-fg' : 'text-fg-muted'}`}>{value || copy.notEntered}</dd>
            </div>
          ))}
        </dl>
        <section aria-labelledby={`${ids.documents}-heading`}>
          <h2 id={`${ids.documents}-heading`} className="text-sm font-semibold text-fg">
            {documentsCopy.legend}
          </h2>
          <DocumentList copy={documentsCopy} documents={documents} className="mt-3" />
        </section>
      </div>
    )
  }

  const hintId = `${ids.documents}-hint`
  const errorId = errors.documents ? `${ids.documents}-error` : null

  return (
    <div className="space-y-8">
      {verification.status === 'rejected' && <VerificationStatus copy={copy.status} verification={verification} />}
      <TextField
        id={ids.darpanId}
        label={copy.darpanId.label}
        hint={copy.darpanId.hint}
        error={errors.darpanId}
        name="darpanId"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={details.darpanId}
        onChange={(event) => onChange('darpanId', event.target.value)}
        onBlur={(event) => onChange('darpanId', normalizeDarpanId(event.target.value))}
      />
      <TextField
        id={ids.registrationNumber}
        label={copy.registrationNumber.label}
        hint={copy.registrationNumber.hint}
        error={errors.registrationNumber}
        name="registrationNumber"
        autoComplete="off"
        spellCheck={false}
        value={details.registrationNumber}
        onChange={(event) => onChange('registrationNumber', event.target.value)}
      />
      {/* min-w-0: a fieldset is otherwise as wide as its longest file name. */}
      <fieldset className="min-w-0" aria-describedby={describedBy(hintId, errorId)}>
        <legend className="text-sm font-semibold text-fg">{documentsCopy.legend}</legend>
        <FieldMessage id={hintId}>{documentsCopy.hint}</FieldMessage>
        <FieldMessage id={errorId} kind="error">
          {errors.documents}
        </FieldMessage>
        <DocumentList
          copy={documentsCopy}
          documents={documents}
          busy={busy}
          onRemove={onRemove}
          className="mt-3"
        />
        <DocumentUpload
          copy={documentsCopy}
          id={ids.documents}
          documents={documents}
          busy={busy}
          invalid={Boolean(errors.documents)}
          onUpload={onUpload}
        />
      </fieldset>
    </div>
  )
}
