import { ExternalLink, FileText, Trash2 } from 'lucide-react'
import { fileUrl, formatBytes } from '../../lib/ngoOrganization.js'

const ACTION =
  'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none motion-reduce:transition-none'

/**
 * The verification documents sent so far: which document each is, its file name and size, a
 * link that opens it in a new tab and, while the details can change, Remove.
 * busy: 'remove' while one is being removed (the others wait).
 */
export default function DocumentList({ copy, documents, busy, onRemove, className = '' }) {
  if (documents.length === 0) {
    return <p className={`text-sm text-fg-muted ${className}`}>{copy.none}</p>
  }

  return (
    <ul className={`divide-y divide-border rounded-2xl border border-border ${className}`}>
      {documents.map((item) => (
        <li key={item.file.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
          <span className="flex min-w-0 flex-1 basis-56 items-start gap-3">
            <FileText className="mt-0.5 size-5 shrink-0 text-accent-ink" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-fg">{copy.kinds[item.kind] ?? copy.kinds.other}</span>
              <span className="block truncate text-sm text-fg-muted">
                {item.file.name} · {formatBytes(item.file.size)}
              </span>
            </span>
          </span>
          <span className="-ml-3 flex items-center gap-1 sm:ml-0">
            <a
              href={fileUrl(item.file.id)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${ACTION} text-accent-ink hover:bg-accent/10`}
            >
              <ExternalLink className="size-4" />
              {copy.view}
              <span className="sr-only">
                {' '}
                {item.file.name} {copy.newTab}
              </span>
            </a>
            {onRemove && (
              <button
                type="button"
                aria-disabled={busy ? true : undefined}
                onClick={() => onRemove(item)}
                className={`${ACTION} text-fg-muted hover:bg-madder/10 hover:text-madder aria-disabled:cursor-wait aria-disabled:opacity-60`}
              >
                <Trash2 className="size-4" />
                {copy.remove}
                <span className="sr-only"> {item.file.name}</span>
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
