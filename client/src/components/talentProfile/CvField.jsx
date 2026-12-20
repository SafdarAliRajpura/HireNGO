import { useRef } from 'react'
import { forms } from '../../data/forms.js'
import { CV_TYPES } from '../../lib/talentProfileEditor.js'
import Button from '../forms/Button.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'
import FileButton from '../forms/FileButton.jsx'
import { describedBy } from '../forms/fieldStyles.js'
import CvFile from './CvFile.jsx'

/**
 * The CV, which is optional: the saved one (or the one just chosen), a chooser and Remove.
 * Nothing is sent until the section is saved; the line under the file says what will happen.
 * id goes on the file input. saved: the CV from the API, or null. change: { file, remove }.
 */
export default function CvField({ copy, id, saved, change, onPick, onRemove, error }) {
  const inputRef = useRef(null)
  const showing = change.file ? { name: change.file.name, size: change.file.size, pending: true } : change.remove ? null : saved
  const status = change.file ? copy.picked(change.file.name) : change.remove ? copy.removing : null
  const hintId = `${id}-hint`
  const errorId = error ? `${id}-error` : null
  const statusId = status ? `${id}-status` : null

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold text-fg">
        {copy.label}
        <span className="font-normal text-fg-muted"> {forms.optional}</span>
      </legend>
      <FieldMessage id={hintId}>{copy.hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      {showing && <CvFile copy={copy} file={showing} className="mt-3" />}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <FileButton
          ref={inputRef}
          id={id}
          accept={[...CV_TYPES, '.pdf'].join(',')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(hintId, errorId, statusId)}
          onFile={onPick}
        >
          {showing ? copy.change : copy.choose}
        </FileButton>
        {showing && (
          <Button
            variant="quiet"
            onClick={() => {
              onRemove()
              // The Remove button goes, so focus moves to the chooser.
              inputRef.current?.focus()
            }}
          >
            {copy.remove}
          </Button>
        )}
      </div>
      {status && (
        <p id={statusId} className="mt-2 text-sm text-fg-muted">
          {status}
        </p>
      )}
    </fieldset>
  )
}
