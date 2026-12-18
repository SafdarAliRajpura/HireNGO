import { navbar } from '../../data/navbar.js'
import ButtonLink from '../ui/ButtonLink.jsx'

/** The navbar account panel for visitors: a line on what HireNGO is for, then Sign up and Log in. */
export default function NavAccountVisitor() {
  const { eyebrow, pitch, signUp, logIn } = navbar.account

  return (
    <div className="p-3">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">{eyebrow}</p>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">{pitch}</p>
      <div className="mt-4 grid gap-2">
        <ButtonLink to={signUp.to} variant="primary">
          {signUp.label}
        </ButtonLink>
        <ButtonLink to={logIn.to} variant="secondary">
          {logIn.label}
        </ButtonLink>
      </div>
    </div>
  )
}
