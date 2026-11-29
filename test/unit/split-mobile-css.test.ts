/* eslint-env jest */
import {
  isMobileMediaQuery,
  splitMobileCss,
} from 'next/dist/build/webpack/plugins/split-mobile-css'

describe('split-mobile-css', () => {
  it('detects mobile media queries', () => {
    expect(isMobileMediaQuery('(max-width: 768px)')).toBe(true)
    expect(isMobileMediaQuery('only screen and (max-width:480px)')).toBe(true)
    expect(isMobileMediaQuery('(width <= 40em)')).toBe(true)
    expect(isMobileMediaQuery('(max-width: 1024px)')).toBe(false)
    expect(isMobileMediaQuery('(min-width: 400px) and (max-width: 600px)')).toBe(
      false
    )
    expect(isMobileMediaQuery('print')).toBe(false)
    expect(isMobileMediaQuery('(max-width: 600px), print')).toBe(false)
  })

  it('moves top-level mobile @media blocks into a separate sheet', () => {
    const result = splitMobileCss(
      'a{color:red}@media (max-width:600px){a{color:blue}}@media print{b{c:d}}'
    )!
    expect(result.base).toBe('a{color:red}@media print{b{c:d}}')
    expect(result.mobile).toBe('@media (max-width:600px){a{color:blue}}')
  })

  it('returns null when there is nothing to split', () => {
    expect(splitMobileCss('a{b:c}')).toBeNull()
    expect(splitMobileCss('@media (min-width:900px){a{b:c}}')).toBeNull()
  })
})
