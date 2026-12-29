import { CircleAlert, CircleCheck, ExternalLink, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { adminFaq } from '../../data/adminFaq.js'
import { FAQ_LIMITS, faqAudiences } from '../../data/faq.js'
import {
  createFaq,
  draftFrom,
  emptyDraft,
  faqChanges,
  faqFailure,
  groupSearch,
  groupSizes,
  moveFaq,
  updateFaq,
} from '../../lib/adminFaq.js'
import { DEFAULT_FAQ_AUDIENCE, FAQ_AUDIENCE_IDS, FAQ_PATH, readFaqParams } from '../../lib/faq.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import useSession from '../../session/useSession.js'
import QueueTabs from '../adminVerifications/QueueTabs.jsx'
import Button from '../forms/Button.jsx'
import JobsMessage from '../jobs/JobsMessage.jsx'
import FaqForm from './FaqForm.jsx'
import FaqRow from './FaqRow.jsx'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const LINK =
  'inline-flex items-center gap-1.5 rounded-sm font-semibold text-accent-ink underline decoration-accent/40 underline-offset-4 hover:decoration-accent focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'
const LABELS = Object.fromEntries(faqAudiences.map((audience) => [audience.id, audience.label]))
const HINTS = Object.fromEntries(faqAudiences.map((audience) => [audience.id, audience.hint]))

/**
 * The staff FAQ screen once the questions have loaded: a tab for each group (?for= in the
 * address) with its size, the group's questions in order with what each row can do, and a form
 * to add one. Every change answers with the whole list, which replaces the one shown. A note
 * says what each change did, and focus goes back to the question it touched.
 */
export default function FaqEditor({ initialItems, base }) {
  const { refresh } = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const audience = readFaqParams(searchParams).audience ?? DEFAULT_FAQ_AUDIENCE
  const addRef = useRef(null)

  const [items, setItems] = useState(initialItems)
  // null, 'new', or the id of the question being edited.
  const [editing, setEditing] = useState(null)
  // The id of the question a move, hide or show is waiting on.
  const [busy, setBusy] = useState(null)
  const [done, setDone] = useState(null)
  const [problem, setProblem] = useState(null)
  // Which question's button takes focus after the list redraws: { id, target, n }.
  const [focus, setFocus] = useState(null)

  const sizes = groupSizes(items)
  const shown = items.filter((item) => item.audience === audience)
  const full = sizes[audience] >= FAQ_LIMITS.perAudience

  function report(message) {
    setDone(message)
    setProblem(null)
  }

  function focusOn(id, target) {
    setFocus((current) => ({ id, target, n: (current?.n ?? 0) + 1 }))
  }

  function showGroup(next) {
    if (next !== audience) setSearchParams(new URLSearchParams(groupSearch(next).slice(1)), { replace: true })
  }

  function startEditing(next) {
    setEditing(next)
    setDone(null)
    setProblem(null)
  }

  async function act(faq, request, after) {
    if (busy) return
    setBusy(faq.id)
    try {
      const result = await request()
      setItems(result.items)
      report(after(result.items))
    } catch (error) {
      if (error.status === 401) {
        refresh()
        return
      }
      setDone(null)
      setProblem(faqFailure(error).message)
    } finally {
      setBusy(null)
    }
  }

  function move(faq, direction) {
    act(
      faq,
      () => moveFaq(faq.id, direction),
      (next) => {
        const group = next.filter((item) => item.audience === faq.audience)
        focusOn(faq.id, direction)
        return adminFaq.status.moved(faq.question, group.findIndex((item) => item.id === faq.id) + 1)
      },
    )
  }

  function toggle(faq) {
    const visible = !faq.visible
    act(
      faq,
      () => updateFaq(faq.id, { visible }),
      () => {
        focusOn(faq.id, 'toggle')
        return visible ? adminFaq.status.shown(faq.question) : adminFaq.status.hidden(faq.question)
      },
    )
  }

  async function add(draft) {
    const result = await createFaq(draft)
    setItems(result.items)
    setEditing(null)
    report(adminFaq.status.added(result.faq.question))
    focusOn(result.faq.id, 'edit')
    showGroup(result.faq.audience)
  }

  async function save(faq, draft) {
    const changes = faqChanges(faq, draft)
    if (Object.keys(changes).length === 0) {
      setEditing(null)
      focusOn(faq.id, 'edit')
      return
    }
    const result = await updateFaq(faq.id, changes)
    setItems(result.items)
    setEditing(null)
    report(adminFaq.status.saved(result.faq.question))
    focusOn(result.faq.id, 'edit')
    showGroup(result.faq.audience)
  }

  function cancelAdding() {
    setEditing(null)
    addRef.current?.querySelector('button')?.focus()
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {adminFaq.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {adminFaq.heading.lead} <em>{adminFaq.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {adminFaq.intro}
      </motion.p>
      <motion.p variants={fadeUp} className="mt-3">
        <a href={FAQ_PATH} target="_blank" rel="noreferrer" className={LINK}>
          {adminFaq.viewPage}
          <ExternalLink aria-hidden="true" className="size-4" />
          <span className="sr-only">{adminFaq.newTab}</span>
        </a>
      </motion.p>

      <motion.div variants={fadeUp}>
        <QueueTabs
          base={base}
          current={audience}
          counts={sizes}
          queues={FAQ_AUDIENCE_IDS}
          labels={LABELS}
          label={adminFaq.tabsLabel}
          searchOf={groupSearch}
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">{HINTS[audience]}</p>
          {editing !== 'new' && (
            <div ref={addRef}>
              <Button icon={Plus} disabled={full} onClick={() => startEditing('new')}>
                {adminFaq.add}
              </Button>
            </div>
          )}
        </div>
        {full && <p className="mt-2 text-sm text-fg-muted">{adminFaq.full(FAQ_LIMITS.perAudience)}</p>}

        {/* Always present, so screen readers hear each note when it appears. */}
        <p role="status" className="text-sm font-semibold text-leaf">
          {done && (
            <span className="mt-4 flex items-start gap-2">
              <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span className="break-words">{done}</span>
            </span>
          )}
        </p>
        <p role="alert" className="text-sm font-semibold text-madder">
          {problem && (
            <span className="mt-4 flex items-start gap-2">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span className="break-words">{problem}</span>
            </span>
          )}
        </p>

        {editing === 'new' && (
          <div className="mt-6">
            <FaqForm mode="add" initial={emptyDraft(audience)} onSubmit={add} onCancel={cancelAdding} />
          </div>
        )}

        {shown.length === 0 ? (
          editing !== 'new' && <JobsMessage heading={adminFaq.empty.heading} body={adminFaq.empty.body} />
        ) : (
          <ol className="mt-6 space-y-3">
            {shown.map((faq, index) =>
              editing === faq.id ? (
                <li key={faq.id}>
                  <FaqForm
                    mode="edit"
                    faq={faq}
                    initial={draftFrom(faq)}
                    onSubmit={(draft) => save(faq, draft)}
                    onCancel={() => {
                      setEditing(null)
                      focusOn(faq.id, 'edit')
                    }}
                  />
                </li>
              ) : (
                <FaqRow
                  key={faq.id}
                  faq={faq}
                  position={index + 1}
                  first={index === 0}
                  last={index === shown.length - 1}
                  busy={busy === faq.id}
                  focus={focus?.id === faq.id ? focus : null}
                  onMove={(direction) => move(faq, direction)}
                  onEdit={() => startEditing(faq.id)}
                  onToggle={() => toggle(faq)}
                />
              ),
            )}
          </ol>
        )}
      </motion.div>
    </motion.div>
  )
}
