/**
 * Impact figures, two across: each number large in Fraunces on a marigold thread, with what it
 * counts beneath, so it reads "1,200 children taught". figures: [{ value, label }].
 */
export default function ImpactFigures({ figures, className = '' }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-5 ${className}`}>
      {figures.map((figure, index) => (
        <li key={`${index}-${figure.value}`} className="min-w-0 border-l-2 border-accent pl-3">
          <span className="type-display block text-3xl leading-none font-medium break-words text-accent-ink">
            {figure.value}
          </span>{' '}
          <span className="mt-1.5 block text-sm leading-snug break-words text-fg-muted">{figure.label}</span>
        </li>
      ))}
    </ul>
  )
}
