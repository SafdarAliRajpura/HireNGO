import { LoaderCircle, Upload } from 'lucide-react'
import { forwardRef } from 'react'
import StitchBorder from '../thread/StitchBorder.jsx'

/**
 * A file chooser drawn as a secondary button: a hidden <input type="file"> inside a label that
 * names it. onFile(file) gets the chosen file; the input is cleared, so the same file can be
 * chosen again. loading shows a spinner and `loadingLabel` and ignores clicks, while keeping
 * the chooser focusable. Other props (id, accept, aria-describedby…) go to the input.
 */
const FileButton = forwardRef(function FileButton(
  { onFile, loading = false, loadingLabel, icon: Icon = Upload, className = '', children, ...inputProps },
  ref,
) {
  return (
    <label
      className={`group relative inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold whitespace-nowrap text-fg transition-colors duration-150 hover:text-accent-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface motion-reduce:transition-none ${loading ? 'cursor-wait' : 'cursor-pointer'} ${className}`}
    >
      <StitchBorder className="text-fg-muted transition-colors group-hover:text-accent group-has-[:focus-visible]:text-accent" />
      <input
        ref={ref}
        type="file"
        className="sr-only"
        aria-disabled={loading || undefined}
        onClick={(event) => {
          if (loading) event.preventDefault()
        }}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
        {...inputProps}
      />
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-spin" />
      ) : (
        Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />
      )}
      {loading && loadingLabel ? loadingLabel : children}
    </label>
  )
})

export default FileButton
