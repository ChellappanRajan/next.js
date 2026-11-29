# next-mobile-css-split

Splits top-level mobile `@media (max-width: <=768px)` rules out of App Router
CSS into `X.mobile.css`, linked with `media="(max-width: 768px)"`.

```js
// next.config.js
const withMobileCssSplit = require('next-mobile-css-split')
module.exports = withMobileCssSplit({ breakpoint: 768 })({})
```

Production `next build --webpack` only. Requires the Next.js patch in
`patches/next-css-media.patch` (forwards `media` from the manifest to the tag).
