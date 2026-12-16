import { pages } from '../data/pages.js'
import usePageMeta from '../hooks/usePageMeta.js'

const { meta, heading } = pages.privacy

export default function Privacy() {
  usePageMeta(meta)

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
      <h1>
        {heading.lead} <em>{heading.emphasis}</em>
      </h1>
    </section>
  )
}
