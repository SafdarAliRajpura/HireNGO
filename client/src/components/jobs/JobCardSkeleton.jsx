const BAR = 'rounded-full bg-fg/10'

/** A placeholder card shaped like JobCard while results load. The pulse stops for reduced motion. */
export default function JobCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col rounded-3xl border border-border bg-surface p-6 shadow-soft motion-safe:animate-pulse"
    >
      <div className="flex justify-between">
        <span className={`${BAR} h-6 w-28`} />
        <span className={`${BAR} h-6 w-16`} />
      </div>
      <span className={`${BAR} mt-5 h-6 w-4/5`} />
      <span className={`${BAR} mt-2 h-4 w-1/2`} />
      <span className={`${BAR} mt-5 h-3.5 w-full`} />
      <span className={`${BAR} mt-2 h-3.5 w-11/12`} />
      <span className={`${BAR} mt-2 h-3.5 w-2/3`} />
      <span className={`${BAR} mt-6 h-4 w-1/2`} />
      <span className={`${BAR} mt-3 h-4 w-2/5`} />
      <span className={`${BAR} mt-3 h-4 w-3/5`} />
      <span className={`${BAR} mt-8 h-3 w-full`} />
    </div>
  )
}
