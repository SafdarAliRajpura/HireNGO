import { useState } from 'react'
import { initials } from '../../lib/initials.js'
import { fileUrl } from '../../lib/ngoOrganization.js'

/**
 * An organization's logo on a white tile (logos are drawn for light backgrounds), or its
 * initials on indigo when it has none or the image cannot load. Decorative: the name sits
 * beside it. A public profile gives org.logoUrl; members' views give org.logo.
 */
export default function OrgLogo({ org, className = 'size-16' }) {
  const [brokenSrc, setBrokenSrc] = useState(null)
  const src = org.logoUrl ?? (org.logo ? fileUrl(org.logo.id) : null)

  if (src && src !== brokenSrc) {
    return (
      <img
        src={src}
        alt=""
        onError={() => setBrokenSrc(src)}
        className={`${className} shrink-0 rounded-2xl border border-border bg-white object-contain p-1.5`}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} type-display inline-flex shrink-0 items-center justify-center rounded-2xl border border-border bg-indigo text-xl font-medium text-accent`}
    >
      {initials(org.name)}
    </span>
  )
}
