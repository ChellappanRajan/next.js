const postcss = require('postcss')

// `(max-width: 600px)`, `(max-width:40em)`, `(width <= 600px)`
const MAX_WIDTH_RE =
  /\(\s*(?:max-width\s*:|width\s*<=?)\s*(\d*\.?\d+)\s*(px|em|rem)?\s*\)/i
const MIN_WIDTH_RE = /min-width|width\s*>=?|>=?\s*width/i

const toPx = (v, unit) => (unit === 'em' || unit === 'rem' ? v * 16 : v)

/** Every comma-separated query must be max-width <= breakpoint, no min-width. */
function isMobileMediaQuery(params, breakpoint) {
  return params.split(',').every((q) => {
    if (MIN_WIDTH_RE.test(q)) return false
    const m = MAX_WIDTH_RE.exec(q)
    return !!m && toPx(parseFloat(m[1]), m[2]) <= breakpoint
  })
}

/** Returns { base, mobile } or null if there are no top-level mobile @media. */
function splitMobileCss(css, breakpoint) {
  if (!/@media/i.test(css)) return null
  const root = postcss.parse(css)
  const mobile = postcss.root()
  root.each((node) => {
    if (
      node.type === 'atrule' &&
      node.name.toLowerCase() === 'media' &&
      isMobileMediaQuery(node.params, breakpoint)
    ) {
      mobile.append(node.clone())
      node.remove()
    }
  })
  if (!mobile.nodes.length) return null
  return { base: root.toString(), mobile: mobile.toString() }
}

module.exports = { isMobileMediaQuery, splitMobileCss }
