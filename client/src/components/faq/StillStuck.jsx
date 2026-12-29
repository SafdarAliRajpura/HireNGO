import { MessageCircleQuestionMark } from 'lucide-react'
import { faqPage } from '../../data/faq.js'
import WovenPattern from '../thread/WovenPattern.jsx'
import ButtonLink from '../ui/ButtonLink.jsx'

const copy = faqPage.stuck

/** "Still stuck?": an indigo band under the questions with a way to write to the HireNGO team. */
export default function StillStuck() {
  return (
    <section
      data-theme="dark"
      aria-labelledby="faq-stuck-heading"
      className="relative isolate mt-10 overflow-hidden rounded-3xl bg-indigo p-6 text-fg shadow-soft sm:p-10 md:mt-14"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={0.8} opacity={0.06} />
      </div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-indigo">
            <MessageCircleQuestionMark className="size-6" />
          </span>
          <div>
            <h2 id="faq-stuck-heading" className="text-2xl leading-tight sm:text-3xl">
              {copy.heading.lead} <em>{copy.heading.emphasis}</em>
            </h2>
            <p className="mt-2 max-w-xl text-fg-muted">{copy.body}</p>
          </div>
        </div>
        <ButtonLink to={copy.to} className="self-start sm:self-center">
          {copy.action}
        </ButtonLink>
      </div>
    </section>
  )
}
