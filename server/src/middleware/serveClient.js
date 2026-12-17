import { existsSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import express from 'express'

const YEAR_IN_SECONDS = 60 * 60 * 24 * 365
// Paths the app never answers with a page: the API, and the build's hashed files.
const NOT_PAGES = /^\/(api|assets)(\/|$)/

/** Reads the client build in dir (client/dist), or returns null when there is none. */
export function readClientBuild(dir) {
  const indexFile = join(dir, 'index.html')
  if (!existsSync(indexFile)) return null
  return { dir, indexHtml: readFileSync(indexFile, 'utf8') }
}

/**
 * Serves the built React app, so the site and the API share one address and the session
 * cookie stays first-party. Files in /assets have hashed names, so browsers keep them for a
 * year. Any other GET that asks for a page gets index.html and React Router takes over. API
 * paths and missing assets fall through to the JSON 404.
 */
export function serveClient({ dir, indexHtml }) {
  const router = express.Router()

  router.use(
    express.static(dir, {
      index: false,
      setHeaders(res, filePath) {
        if (relative(dir, filePath).split(sep)[0] === 'assets') {
          res.setHeader('Cache-Control', `public, max-age=${YEAR_IN_SECONDS}, immutable`)
        }
      },
    }),
  )

  router.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    if (NOT_PAGES.test(req.path) || !req.accepts('html')) return next()
    // Always checked again, so a new deploy is picked up on the next visit.
    res.set('Cache-Control', 'no-cache').type('html').send(indexHtml)
  })

  return router
}
