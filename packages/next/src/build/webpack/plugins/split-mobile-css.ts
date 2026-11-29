import postcss from 'postcss'

/**
 * Largest `max-width` (in px) that is still considered a mobile breakpoint.
 */
export const MOBILE_MAX_WIDTH_PX = 768

/**
 * `media` attribute used on the `<link>`/`<style>` for the split-out file.
 * It only applies on mobile-sized viewports, so desktops never apply it (and
 * browsers fetch it at low priority).
 */
export const MOBILE_CSS_LINK_MEDIA = `(max-width: ${MOBILE_MAX_WIDTH_PX}px)`

// `(max-width: 600px)`, `(max-width:40em)`, `(width <= 600px)`
const MAX_WIDTH_RE =
  /\(\s*(?:max-width\s*:|width\s*<=?)\s*(\d*\.?\d+)\s*(px|em|rem)?\s*\)/i
const MIN_WIDTH_RE = /min-width|width\s*>=?|>=?\s*width/i

function toPx(value: number, unit: string | undefined): number {
  return unit === 'em' || unit === 'rem' ? value * 16 : value
}

/**
 * A media query list is "mobile" when every comma separated query has a
 * `max-width` at or below the mobile breakpoint and no `min-width` lower bound
 * (which could make it apply on wider screens too).
 */
export function isMobileMediaQuery(params: string): boolean {
  const queries = params.split(',')
  return queries.every((query) => {
    if (MIN_WIDTH_RE.test(query)) return false
    const match = MAX_WIDTH_RE.exec(query)
    return (
      !!match && toPx(parseFloat(match[1]), match[2]) <= MOBILE_MAX_WIDTH_PX
    )
  })
}

/**
 * Moves top-level mobile `@media` blocks out of `css`.
 * Returns `null` when the stylesheet has none, so callers can leave it as is.
 */
export function splitMobileCss(
  css: string
): { base: string; mobile: string } | null {
  // Cheap bail-out so most files never get parsed.
  if (!/@media/i.test(css)) return null

  const root = postcss.parse(css)
  const mobile = postcss.root()

  root.each((node) => {
    if (
      node.type === 'atrule' &&
      node.name.toLowerCase() === 'media' &&
      isMobileMediaQuery(node.params)
    ) {
      mobile.append(node.clone())
      node.remove()
    }
  })

  if (mobile.nodes.length === 0) return null
  return { base: root.toString(), mobile: mobile.toString() }
}
