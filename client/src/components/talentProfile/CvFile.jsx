import { Download, FileText } from 'lucide-react'
import { fileUrl, formatBytes } from '../../lib/ngoOrganization.js'
import { dayLabel } from '../../lib/talentProfileEditor.js'

const LINK =
  'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-accent-ink transition-colors duration-150 hover:bg-accent/10 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none motion-reduce:transition-none'

/**
 * A CV as a file row: its name, size and upload date, and a Download link once it is saved.
 * file: the CV from the API ({ id, name, size, uploadedAt }), or a chosen one still to be sent
 * ({ name, size, pending: true }), which has no link yet.
 */
export default function CvFile({ copy, file, className = '' }) {
  const details = [formatBytes(file.size), file.uploadedAt && copy.uploaded(dayLabel(file.uploadedAt))].filter(Boolean)

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-bg/60 p-4 ${className}`}>
      <span className="flex min-w-0 flex-1 basis-52 items-start gap-3">
        <FileText className="mt-0.5 size-5 shrink-0 text-accent-ink" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-fg">{file.name}</span>
          <span className="block text-sm text-fg-muted">{details.join(' · ')}</span>
        </span>
      </span>
      {file.id && !file.pending && (
        <a href={fileUrl(file.id)} target="_blank" rel="noopener noreferrer" className={`${LINK} -ml-3 sm:ml-0`}>
          <Download className="size-4" />
          {copy.download}
          <span className="sr-only">
            {' '}
            {file.name} {copy.newTab}
          </span>
        </a>
      )}
    </div>
  )
}
