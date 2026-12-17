// Class lists shared by the form components.

export const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

// Text inputs, selects and text areas. 16px text keeps phones from zooming in on focus.
// An invalid field gets a thicker madder border; the message beside it says what is wrong.
export const CONTROL = `block w-full rounded-xl border border-border bg-surface text-base text-fg transition-colors duration-150 placeholder:text-fg-muted hover:border-fg-muted disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-border aria-[invalid=true]:border-2 aria-[invalid=true]:border-madder motion-reduce:transition-none ${FOCUS_RING}`

/** The ids that describe a field: its hint and its error, when they are shown. */
export function describedBy(...ids) {
  return ids.filter(Boolean).join(' ') || undefined
}
