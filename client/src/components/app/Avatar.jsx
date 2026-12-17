import { initials } from '../../lib/appAreas.js'

/**
 * A round picture of the account: its image, or its initials on marigold.
 * Decorative: the button or text beside it carries the name.
 */
export default function Avatar({ user, className = 'size-10' }) {
  if (user.image) {
    return <img src={user.image} alt="" className={`${className} rounded-full object-cover`} />
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} inline-flex items-center justify-center rounded-full bg-accent text-sm font-bold text-indigo`}
    >
      {initials(user.name)}
    </span>
  )
}
