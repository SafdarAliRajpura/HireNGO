import { useEffect, useId, useRef, useState } from 'react'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import Button from '../forms/Button.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'

const copy = orgOpportunities.role
const ACTION_BUTTON = 'min-h-11 px-4 py-2 text-sm'

/**
 * The question a role asks before a change that cannot be undone, in place of its buttons:
 * closing (with why: filled or another reason) or deleting a draft. Focus moves to the question
 * when it appears. onConfirm gets the reason when closing.
 */
export default function RoleConfirm({ kind, title, busy, onConfirm, onCancel }) {
  const questionRef = useRef(null)
  const baseId = useId()
  const [reason, setReason] = useState(null)
  const [missing, setMissing] = useState(false)
  const question = copy.confirm[kind]

  useEffect(() => {
    questionRef.current?.focus()
  }, [])

  function confirm() {
    if (kind === 'close' && !reason) {
      setMissing(true)
      document.getElementById(`${baseId}-reason`)?.focus()
      return
    }
    onConfirm(reason)
  }

  return (
    <div className="mt-4 rounded-2xl border border-dashed border-border bg-bg/60 p-4">
      <p ref={questionRef} tabIndex={-1} className="font-semibold break-words text-fg focus:outline-none">
        {question.question(title)}
      </p>
      <p className="mt-1 text-sm text-fg-muted">{question.detail}</p>
      {kind === 'close' && (
        <ChoiceCards
          id={`${baseId}-reason`}
          name={`${baseId}-reason`}
          legend={question.legend}
          options={question.reasons}
          value={reason}
          onChange={(value) => {
            setReason(value)
            setMissing(false)
          }}
          error={missing ? question.missing : null}
          className="mt-4"
        />
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button loading={busy} loadingLabel={copy.working} onClick={confirm} className={ACTION_BUTTON}>
          {question.action}
        </Button>
        <Button variant="quiet" onClick={onCancel} className={ACTION_BUTTON}>
          {copy.cancel}
        </Button>
      </div>
    </div>
  )
}
