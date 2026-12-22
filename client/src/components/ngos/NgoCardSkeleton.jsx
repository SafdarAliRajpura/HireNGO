const BAR = 'rounded-full bg-fg/10'

/** A placeholder card shaped like NgoCard while the directory loads. The pulse stops for reduced motion. */
export default function NgoCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col rounded-3xl border border-border bg-surface p-6 shadow-soft motion-safe:animate-pulse"
    >
      <div className="flex items-start gap-4">
        <span className="size-14 shrink-0 rounded-2xl bg-fg/10" />
        <div className="flex-1">
          <span className={`${BAR} block h-6 w-4/5`} />
          <span className={`${BAR} mt-2 block h-3.5 w-1/3`} />
        </div>
      </div>
      <span className={`${BAR} mt-5 h-3.5 w-full`} />
      <span className={`${BAR} mt-2 h-3.5 w-11/12`} />
      <span className={`${BAR} mt-2 h-3.5 w-2/3`} />
      <span className={`${BAR} mt-5 h-6 w-28`} />
      <span className={`${BAR} mt-8 h-4 w-1/2`} />
      <span className={`${BAR} mt-3 h-4 w-2/5`} />
    </div>
  )
}
