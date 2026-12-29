import { CircleQuestionMark, Clock, Mail, ShieldCheck } from 'lucide-react'
import { contactPage } from '../../data/contact.js'
import TextLink from '../account/TextLink.jsx'
import { FOCUS_RING } from '../forms/fieldStyles.js'
import WovenPattern from '../thread/WovenPattern.jsx'

const copy = contactPage.aside
const ICONS = { faq: CircleQuestionMark, email: Mail, time: Clock }
const LINK = `rounded-sm font-semibold break-all text-accent-ink underline decoration-1 underline-offset-4 hover:decoration-2 ${FOCUS_RING}`

/**
 * Beside the Contact Us form: other ways to get help (the FAQ, plain email, when we reply), and an
 * indigo band saying HireNGO never asks for money.
 */
export default function ContactAside() {
  return (
    <aside aria-labelledby="contact-aside-heading" className="space-y-4">
      <h2 id="contact-aside-heading" className="text-2xl leading-tight">
        {copy.heading}
      </h2>
      <ul className="space-y-3">
        {copy.items.map((item) => {
          const Icon = ICONS[item.id]
          return (
            <li key={item.id} className="flex gap-4 rounded-3xl border border-border bg-surface p-5 shadow-soft">
              <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/15 text-accent-ink">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-lg leading-snug">{item.title}</h3>
                <p className="mt-1 text-sm text-fg-muted">{item.body}</p>
                {item.link && (
                  <p className="mt-2 text-sm">
                    {item.link.to ? (
                      <TextLink to={item.link.to}>{item.link.label}</TextLink>
                    ) : (
                      <a href={item.link.href} className={LINK}>
                        {item.link.label}
                      </a>
                    )}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      <section
        data-theme="dark"
        aria-labelledby="contact-safety-heading"
        className="relative isolate overflow-hidden rounded-3xl bg-indigo p-6 text-fg shadow-soft"
      >
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={0.8} opacity={0.06} />
        </div>
        <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-accent text-indigo">
          <ShieldCheck className="size-5" />
        </span>
        <h2 id="contact-safety-heading" className="mt-4 text-2xl leading-tight">
          {copy.safety.heading.lead} <em>{copy.safety.heading.emphasis}</em>
        </h2>
        <p className="mt-2 text-sm text-fg-muted">{copy.safety.body}</p>
      </section>
    </aside>
  )
}
