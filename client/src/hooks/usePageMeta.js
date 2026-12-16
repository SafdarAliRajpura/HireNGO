import { useEffect } from 'react'
import { site } from '../data/site.js'

/**
 * Sets the tab title and meta description for the current page.
 * usePageMeta({ title: 'About Us', description }) gives "About Us | HireNGO".
 * Without a title (Home) it gives "HireNGO | <tagline>"; without a description, the site's own.
 */
export default function usePageMeta({ title, description } = {}) {
  useEffect(() => {
    document.title = title ? `${title} | ${site.siteName}` : `${site.siteName} | ${site.tagline}`

    let meta = document.head.querySelector('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.append(meta)
    }
    meta.setAttribute('content', description ?? site.description)
  }, [title, description])
}
