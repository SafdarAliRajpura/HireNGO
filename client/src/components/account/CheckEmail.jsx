import { MailCheck, PenLine } from 'lucide-react'
import { checkEmail } from '../../data/account.js'
import Button from '../forms/Button.jsx'
import AccountPage from './AccountPage.jsx'
import ResendButton from './ResendButton.jsx'

/**
 * The step after sign-up: where the confirmation link went, a way to send it again, and a way
 * back to the form to fix the address. It looks the same whether or not the address already
 * had an account (spec T-03).
 */
export default function CheckEmail({ email, next, headingRef, onStartAgain }) {
  return (
    <AccountPage
      eyebrow={checkEmail.eyebrow}
      heading={checkEmail.heading}
      headingRef={headingRef}
      intro={
        <>
          {checkEmail.sentBefore} <strong className="font-semibold break-all text-fg">{email}</strong>
          {checkEmail.sentAfter}
        </>
      }
      after={
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm text-fg-muted">{checkEmail.wrongAddress}</p>
          <Button variant="quiet" icon={PenLine} onClick={onStartAgain} className="-ml-2 min-h-11 px-3 py-2 text-sm">
            {checkEmail.startAgain}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-ink"
        >
          <MailCheck className="size-5" />
        </span>
        <p className="text-fg-muted">{checkEmail.spam}</p>
      </div>
      <div className="mt-6">
        <ResendButton email={email} next={next} />
      </div>
    </AccountPage>
  )
}
