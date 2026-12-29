import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { CircleCheck, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import MessageRow from '../../components/adminContact/MessageRow.jsx'
import QueueTabs from '../../components/adminVerifications/QueueTabs.jsx'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import Pagination from '../../components/jobs/Pagination.jsx'
import Knot from '../../components/thread/Knot.jsx'
import { adminContact as copy } from '../../data/adminContact.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { requestProblem } from '../../lib/account.js'
import {
  CONTACT_QUEUES,
  contactQueueApiPath,
  contactQueueFrom,
  contactQueueSearch,
  otherQueue,
  setContactStatus,
} from '../../lib/adminContact.js'
import { itemHref } from '../../lib/appAreas.js'
import { ease, fadeUp, stagger } from '../../lib/motion.js'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const searchOf = (status) => contactQueueSearch({ status })
const NO_CHANGES = { data: null, removed: [], updates: {}, counts: null }

/**
 * The staff inbox of Contact us messages at /admin/contact: new messages oldest first, and those
 * handled, latest first. ?status= picks the queue and ?page= the page. Marking a message handled
 * (or moving it back) folds it out of the list, updates the counts on the tabs and leaves a note
 * with an Undo button, which takes focus. When a page empties, the next messages load into it.
 */
export default function AdminContact({ area, item }) {
  usePageMeta({ title: item.label })
  const [searchParams, setSearchParams] = useSearchParams()
  const queue = contactQueueFrom(searchParams)
  const path = contactQueueApiPath(queue)
  const { status, data, dataPath, retry } = useAccountApi(path)
  const base = itemHref(area, item)
  const current = dataPath === path ? data : null
  const reduceMotion = useReducedMotion()
  // Ages are measured from when the page opened.
  const [now] = useState(() => new Date())

  // Changes made on this page since the list loaded; they lapse when another list loads.
  const [changes, setChanges] = useState(NO_CHANGES)
  const fresh = current !== null && changes.data === current
  const removed = fresh ? changes.removed : []
  const updates = fresh ? changes.updates : {}
  const counts = (fresh && changes.counts) || data?.counts || null
  const visible = current ? current.items.filter((message) => !removed.includes(message.id)) : []

  // Each row's state while it saves, and any problem, by message id.
  const [rows, setRows] = useState({})
  // The note after a change: { path, text, item (to undo, or null), undoing, problem, focusId }.
  // It belongs to the list it was made on and is not shown on another.
  const [saved, setNote] = useState(null)
  const note = saved?.path === path ? saved : null
  const undoRef = useRef(null)
  const buttons = useRef(new Map())

  useEffect(() => {
    if (!note) return
    if (note.item && !note.undoing) undoRef.current?.focus()
    else if (note.focusId) buttons.current.get(note.focusId)?.focus()
  }, [note])

  const setRow = (id, state) => setRows((prev) => ({ ...prev, [id]: state }))

  async function move(message) {
    const to = otherQueue(message.status)
    setRow(message.id, { saving: true })
    try {
      const result = await setContactStatus(message.id, to)
      setRow(message.id, {})
      setChanges((prev) => {
        const start = prev.data === current ? prev : { ...NO_CHANGES, data: current }
        return { ...start, removed: [...start.removed, message.id], counts: result.counts }
      })
      setNote({ path, text: copy.done[to](message.name), item: message })
      // The last one on this page: load the next messages into it.
      if (visible.length === 1 && result.counts[queue.status] > 0) retry()
    } catch (error) {
      setRow(message.id, { problem: error.status === 404 ? copy.row.gone : requestProblem(error) })
    }
  }

  async function undo() {
    const message = note.item
    setNote((prev) => ({ ...prev, undoing: true, problem: null }))
    try {
      const result = await setContactStatus(message.id, message.status)
      if (changes.data === current && changes.removed.includes(message.id)) {
        setChanges((prev) => ({
          ...prev,
          removed: prev.removed.filter((id) => id !== message.id),
          updates: { ...prev.updates, [message.id]: result.message },
          counts: result.counts,
        }))
      } else {
        retry()
      }
      setNote({ path, text: copy.done.undone, item: null, focusId: message.id })
    } catch (error) {
      setNote((prev) => ({ ...prev, undoing: false, problem: requestProblem(error) }))
    }
  }

  function changePage(page) {
    setSearchParams(new URLSearchParams(contactQueueSearch({ ...queue, page }).slice(1)))
  }

  // A page past the end (its last messages were handled elsewhere): go to the last page.
  if (current && current.items.length === 0 && current.page > current.pages) {
    return <Navigate replace to={`${base}${contactQueueSearch({ ...queue, page: current.pages })}`} />
  }

  const fold = reduceMotion ? { duration: 0 } : { duration: 0.35, ease }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {copy.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {copy.heading.lead} <em>{copy.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {copy.intro}
      </motion.p>

      <motion.div variants={fadeUp}>
        <QueueTabs
          base={base}
          current={queue.status}
          counts={counts}
          queues={CONTACT_QUEUES}
          labels={copy.tabs}
          label={copy.tabsLabel}
          searchOf={searchOf}
        />

        <div role="status" className={note ? 'mt-4' : undefined}>
          {note && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-leaf/10 px-4 py-2 text-sm text-fg">
              <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-leaf" />
              <span className="min-w-0 flex-1">{note.text}</span>
              {note.item && (
                <button
                  ref={undoRef}
                  type="button"
                  onClick={() => !note.undoing && undo()}
                  aria-disabled={note.undoing || undefined}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-accent-ink hover:underline focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none aria-disabled:cursor-wait aria-disabled:opacity-70"
                >
                  <Undo2 aria-hidden="true" className="size-4" />
                  {copy.done.undo}
                </button>
              )}
              {note.problem && <span className="basis-full font-semibold text-madder">{note.problem}</span>}
            </p>
          )}
        </div>

        {status === 'error' ? (
          <JobsMessage role="alert" heading={copy.loadFailed.heading} body={copy.loadFailed.body} action={{ label: copy.loadFailed.action, onClick: retry }} />
        ) : !current ? (
          <div role="status" className="grid min-h-64 place-items-center">
            <Knot size="lg" />
            <span className="sr-only">{copy.loading}</span>
          </div>
        ) : visible.length === 0 ? (
          <JobsMessage heading={copy.empty[queue.status].heading} body={copy.empty[queue.status].body} />
        ) : (
          <>
            <ul className="mt-6">
              <AnimatePresence initial={false}>
                {visible.map((message) => (
                  <motion.li
                    key={message.id}
                    className="pb-3"
                    exit={{ opacity: 0, height: 0, paddingBottom: 0, overflow: 'hidden', transition: fold }}
                  >
                    <MessageRow
                      item={{ ...message, ...updates[message.id] }}
                      now={now}
                      saving={rows[message.id]?.saving}
                      problem={rows[message.id]?.problem}
                      onMove={move}
                      buttonRef={(node) => {
                        if (node) buttons.current.set(message.id, node)
                        else buttons.current.delete(message.id)
                      }}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <Pagination page={current.page} pages={current.pages} onChange={changePage} />
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
