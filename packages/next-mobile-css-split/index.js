const { MobileCssSplitPlugin } = require('./plugin')

/**
 * Usage (next.config.js):
 *   const withMobileCssSplit = require('next-mobile-css-split')
 *   module.exports = withMobileCssSplit({ breakpoint: 768 })(nextConfig)
 *
 * Requires `next build --webpack` and the small render-css-resource patch that
 * forwards `media` from the CSS manifest to the rendered tag.
 */
module.exports = (options = {}) => (nextConfig = {}) => {
  const breakpoint = options.breakpoint ?? 768
  const media = options.media ?? `(max-width: ${breakpoint}px)`
  return {
    ...nextConfig,
    webpack(config, ctx) {
      if (!ctx.isServer && !ctx.dev) {
        config.plugins.push(new MobileCssSplitPlugin({ breakpoint, media }))
      }
      return typeof nextConfig.webpack === 'function'
        ? nextConfig.webpack(config, ctx)
        : config
    },
  }
}
