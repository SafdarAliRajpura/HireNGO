// The look of every HireNGO email, in the site's "Thread" design: the woven H and wordmark, a
// swatch woven from the eight cause colours, a marigold button and a stitched note.
//
// Email apps support little CSS, so the layout is tables with inline styles. It uses no images
// and no web fonts (nothing is loaded from elsewhere), and the mark and swatch are table cells.
// A <style> block adds a phone layout and a dark theme where the app supports them. Every email
// also gets a plain-text version made from the same content.

const LIGHT = {
  bg: '#f6f1e7',
  surface: '#fffdf8',
  fg: '#1b1f4b',
  muted: '#4a4f75',
  border: '#e3d9c6',
  accent: '#f2a20c',
  accentInk: '#8a5300',
}

const DARK = {
  bg: '#0f1230',
  surface: '#171b45',
  fg: '#efe8d8',
  muted: '#a9a6c4',
  border: '#2a2f63',
  accent: '#f5b335',
}

// The cause dyes from client/src/data/categories.js, in the same order.
const DYES = ['#3b5bdb', '#c2410c', '#2f855a', '#b83280', '#d69e2e', '#c53030', '#8b5e34', '#6b8e23']

const SERIF = "Georgia, 'Times New Roman', Times, serif"
const SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', Arial, sans-serif"

const BRAND = {
  name: 'HireNGO',
  wordmark: { lead: 'Hire', emphasis: 'NGO' },
  tagline: 'Where purpose meets work',
  signOff: 'The HireNGO team',
  fallback: 'Button not working? Paste this link into your browser:',
}

const STYLE = `
  body { margin: 0; padding: 0; }
  a { color: ${LIGHT.accentInk}; }
  @media (max-width: 600px) {
    .page { padding: 24px 10px !important; }
    .card-pad { padding: 28px 22px !important; }
    .heading { font-size: 28px !important; }
  }
  @media (prefers-color-scheme: dark) {
    .bg { background-color: ${DARK.bg} !important; }
    .card { background-color: ${DARK.surface} !important; border-color: ${DARK.border} !important; }
    .fg { color: ${DARK.fg} !important; }
    .muted { color: ${DARK.muted} !important; }
    .ink { color: ${DARK.accent} !important; }
    .note { background-color: ${DARK.bg} !important; border-color: ${DARK.accent} !important; }
    .rule { border-color: ${DARK.border} !important; }
    .warp { background-color: ${DARK.fg} !important; }
  }
`

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Makes text safe to put in HTML, including inside attribute values. */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char])
}

const TABLE = 'role="presentation" border="0" cellpadding="0" cellspacing="0"'

/** A cell of solid colour, sized to the pixel in every app (Outlook included). */
function fill(width, height, colour, { className, radius } = {}) {
  const classAttr = className ? ` class="${className}"` : ''
  const background = colour ? `background-color:${colour};` : ''
  const corners = radius ? `border-radius:${radius};` : ''
  return (
    `<td${classAttr} width="${width}" height="${height}" style="width:${width}px;height:${height}px;${background}${corners}` +
    `font-size:0;line-height:${height}px;mso-line-height-rule:exactly;">&nbsp;</td>`
  )
}

function grid(rows) {
  return `<table ${TABLE} aria-hidden="true">${rows.map((cells) => `<tr>${cells.join('')}</tr>`).join('')}</table>`
}

/** The woven H: two warp threads and a marigold weft that passes over the left one and under the right. */
function mark() {
  const warp = (height) => fill(5, height, LIGHT.fg, { className: 'warp' })
  const weft = (width) => fill(width, 5, LIGHT.accent)
  return grid([
    [fill(3, 9), warp(9), fill(9, 9), warp(9), fill(3, 9)],
    [weft(3), weft(5), weft(9), warp(5), weft(3)],
    [fill(3, 9), warp(9), fill(9, 9), warp(9), fill(3, 9)],
  ])
}

/** A small swatch in plain weave: the cause colours as warp, crossed by a marigold weft. */
function swatch() {
  const rows = [['warp', 10], ['weft', 4, 0], ['warp', 4], ['weft', 4, 1], ['warp', 4], ['weft', 4, 0], ['warp', 10]]
  return grid(
    rows.map(([kind, height, parity]) =>
      DYES.flatMap((dye, index) => {
        const isWeft = kind === 'weft'
        const thread = fill(6, height, isWeft && index % 2 === parity ? LIGHT.accent : dye)
        return index === 0 ? [thread] : [fill(5, height, isWeft ? LIGHT.accent : null), thread]
      }),
    ),
  )
}

function row(content, paddingTop = 0) {
  return `<tr><td style="padding-top:${paddingTop}px;">${content}</td></tr>`
}

function paragraph(text, { className = 'fg', colour = LIGHT.fg, size = 16 } = {}) {
  return (
    `<p class="${className}" style="margin:0;font-family:${SANS};font-size:${size}px;line-height:1.7;color:${colour};">` +
    `${text}</p>`
  )
}

function link(label, url) {
  return (
    `<a class="ink" href="${escapeHtml(url)}" target="_blank" ` +
    `style="color:${LIGHT.accentInk};font-weight:700;text-decoration:underline;">${escapeHtml(label)}</a>`
  )
}

function button({ label, url }) {
  return (
    `<table ${TABLE}><tr><td align="center" bgcolor="${LIGHT.accent}" style="border-radius:999px;background-color:${LIGHT.accent};">` +
    `<a href="${escapeHtml(url)}" target="_blank" style="display:inline-block;padding:15px 30px;border-radius:999px;` +
    `font-family:${SANS};font-size:16px;font-weight:700;line-height:20px;color:${LIGHT.fg};text-decoration:none;">` +
    `${escapeHtml(label)}&nbsp;&rarr;</a></td></tr></table>`
  )
}

/** A note inside a dashed marigold "stitch", with a knot in front of it. */
function stitchedNote(text) {
  return (
    `<table ${TABLE} width="100%" class="note" style="border:2px dashed ${LIGHT.accent};border-radius:16px;background-color:${LIGHT.bg};">` +
    `<tr><td width="10" valign="top" style="padding:20px 0 0 18px;">${grid([[fill(8, 8, LIGHT.accent, { radius: '50%' })]])}</td>` +
    `<td style="padding:13px 18px 13px 12px;">${paragraph(escapeHtml(text), { size: 14 })}</td></tr></table>`
  )
}

function heading({ text, emphasis }) {
  return (
    `<h1 class="fg heading" style="margin:0;font-family:${SERIF};font-size:32px;line-height:1.2;font-weight:600;` +
    `letter-spacing:-0.02em;color:${LIGHT.fg};">${escapeHtml(text)} ` +
    `<em class="ink" style="font-style:italic;color:${LIGHT.accentInk};">${escapeHtml(emphasis)}</em></h1>`
  )
}

function html(content, siteUrl) {
  const { subject, preheader, eyebrow, greeting, paragraphs, action, links = [], note, safety, reason } = content
  const { lead, emphasis } = BRAND.wordmark

  const card = [
    row(swatch()),
    row(
      `<p class="ink" style="margin:0;font-family:${SANS};font-size:12px;line-height:1.5;font-weight:700;` +
        `letter-spacing:0.2em;text-transform:uppercase;color:${LIGHT.accentInk};">${escapeHtml(eyebrow)}</p>`,
      28,
    ),
    row(heading(content.heading), 10),
    row(grid([[fill(56, 3, LIGHT.accent, { radius: '3px' })]]), 18),
    row(paragraph(escapeHtml(greeting)), 26),
    ...paragraphs.map((text) => row(paragraph(escapeHtml(text), { className: 'muted', colour: LIGHT.muted }), 12)),
    row(button(action), 28),
    ...links.map(({ before, label, url }) => row(paragraph(`${escapeHtml(before)} ${link(label, url)}`, { size: 15 }), 18)),
    note ? row(stitchedNote(note), 28) : '',
    row(
      paragraph(escapeHtml(BRAND.fallback), { className: 'muted', colour: LIGHT.muted, size: 13 }) +
        `<p style="margin:4px 0 0;font-family:${SANS};font-size:13px;line-height:1.6;word-break:break-all;">` +
        `<a class="ink" href="${escapeHtml(action.url)}" target="_blank" style="color:${LIGHT.accentInk};">${escapeHtml(action.url)}</a></p>`,
      24,
    ),
    row(`<div class="rule" style="border-top:2px dashed ${LIGHT.border};font-size:0;line-height:0;">&nbsp;</div>`, 28),
    safety ? row(paragraph(escapeHtml(safety), { className: 'muted', colour: LIGHT.muted, size: 14 }), 20) : '',
    row(
      `<p class="fg" style="margin:0;font-family:${SERIF};font-size:17px;font-style:italic;line-height:1.5;color:${LIGHT.fg};">` +
        `${escapeHtml(BRAND.signOff)}</p>`,
      16,
    ),
  ].join('')

  // Fills the inbox preview after the preheader, so it does not run on into the body text.
  const previewPad = '&#847;&zwnj;&nbsp;'.repeat(60)

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>${STYLE}</style>
</head>
<body class="bg" style="margin:0;padding:0;width:100%;background-color:${LIGHT.bg};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${LIGHT.bg};">${escapeHtml(preheader)}${previewPad}</div>
<div role="article" aria-roledescription="email" aria-label="${escapeHtml(subject)}" lang="en">
<table ${TABLE} width="100%" class="bg" style="background-color:${LIGHT.bg};">
<tr><td class="page" align="center" style="padding:40px 16px;">
<!--[if mso]><table ${TABLE} width="560"><tr><td><![endif]-->
<table ${TABLE} width="100%" style="max-width:560px;">
<tr><td align="center" style="padding-bottom:24px;">
<table ${TABLE}><tr>
<td valign="middle" style="padding-right:10px;">${mark()}</td>
<td valign="middle" class="fg" style="font-family:${SERIF};font-size:24px;font-weight:600;line-height:1;letter-spacing:-0.02em;color:${LIGHT.fg};">${lead}<em class="ink" style="font-style:italic;color:${LIGHT.accentInk};">${emphasis}</em></td>
</tr></table>
</td></tr>
<tr><td class="card" style="background-color:${LIGHT.surface};border:1px solid ${LIGHT.border};border-radius:24px;">
<table ${TABLE} width="100%"><tr><td class="card-pad" style="padding:40px;">
<table ${TABLE} width="100%">${card}</table>
</td></tr></table>
</td></tr>
<tr><td align="center" style="padding:28px 24px 0;">
${paragraph(escapeHtml(reason), { className: 'muted', colour: LIGHT.muted, size: 13 })}
<p class="muted" style="margin:8px 0 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${LIGHT.muted};">${link(BRAND.name, siteUrl)} &middot; ${escapeHtml(BRAND.tagline)}</p>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</div>
</body>
</html>`
}

function text(content, siteUrl) {
  const { greeting, paragraphs, action, links = [], note, safety } = content
  return [
    greeting,
    ...paragraphs,
    `${action.label}:\n${action.url}`,
    ...links.map(({ before, label, url }) => `${before} ${label}:\n${url}`),
    note,
    safety,
    `${BRAND.signOff}\n${siteUrl}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

/**
 * Turns an email's content into { subject, text, html }.
 *
 * content: subject; preheader (the inbox preview line); eyebrow; heading { text, emphasis };
 * greeting; paragraphs (plain strings); action { label, url } for the button; optional links
 * [{ before, label, url }]; optional note (shown stitched); optional safety line; and reason,
 * the footer line that says why the person got the email. All of it is plain text: the layout
 * escapes it, so names and addresses can never add HTML.
 */
export function renderEmail(content, { siteUrl }) {
  return { subject: content.subject, text: text(content, siteUrl), html: html(content, siteUrl) }
}
