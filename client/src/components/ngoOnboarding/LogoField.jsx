import { ImageIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { forms } from '../../data/forms.js'
import { LOGO_TYPES, fileUrl } from '../../lib/ngoOrganization.js'
import Button from '../forms/Button.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'
import FileButton from '../forms/FileButton.jsx'
import { describedBy } from '../forms/fieldStyles.js'

/**
 * The organization's logo, which is optional: a preview of the saved one (or of one just
 * chosen), a chooser and Remove. Nothing is sent until the step is saved; the line under the
 * preview says what will happen. id goes on the file input.
 * saved: the logo from the API, or null. change: { file, remove }, the change waiting to be sent.
 */
export default function LogoField({ copy, id, orgName, saved, change, onPick, onRemove, error }) {
  const inputRef = useRef(null)
  const previewRef = useRef(null)
  const [brokenSrc, setBrokenSrc] = useState(null)

  // Shows the chosen file from a temporary link, freed again once it is replaced or sent.
  useEffect(() => {
    const image = previewRef.current
    if (!change.file || !image) return undefined
    const url = URL.createObjectURL(change.file)
    image.src = url
    return () => URL.revokeObjectURL(url)
  }, [change.file])

  const showing = Boolean(change.file) || (Boolean(saved) && !change.remove)
  const savedSrc = showing && !change.file ? fileUrl(saved.id) : null
  const status = change.file ? copy.picked(change.file.name) : change.remove ? copy.removing : showing ? null : copy.none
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
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <span className="inline-flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-white">
          {change.file ? (
            <img ref={previewRef} alt={copy.alt(orgName)} className="size-full object-contain p-1.5" />
          ) : savedSrc && savedSrc !== brokenSrc ? (
            <img src={savedSrc} alt={copy.alt(orgName)} onError={() => setBrokenSrc(savedSrc)} className="size-full object-contain p-1.5" />
          ) : (
            <ImageIcon className="size-7 text-indigo/50" />
          )}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <FileButton
            ref={inputRef}
            id={id}
            accept={LOGO_TYPES.join(',')}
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
      </div>
      {status && (
        <p id={statusId} className="mt-2 text-sm text-fg-muted">
          {status}
        </p>
      )}
    </fieldset>
  )
}
