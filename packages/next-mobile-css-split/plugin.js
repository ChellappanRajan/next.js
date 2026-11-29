const { splitMobileCss } = require('./split')

const NAME = 'MobileCssSplitPlugin'
const MANIFEST_RE = /^server\/app\/.*_client-reference-manifest\.js$/
const PREFIX = 'globalThis.__RSC_MANIFEST['

class MobileCssSplitPlugin {
  constructor({ breakpoint, media }) {
    this.breakpoint = breakpoint
    this.media = media
  }

  apply(compiler) {
    const { webpack } = compiler
    const { RawSource } = webpack.sources
    compiler.hooks.compilation.tap(NAME, (compilation) => {
      compilation.hooks.processAssets.tap(
        {
          name: NAME,
          // After ClientReferenceManifestPlugin (ANALYSE) wrote the manifests.
          stage: webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT,
        },
        () => {
          const splits = new Map() // css path -> { mobilePath, mobile } | null
          const splitFile = (file) => {
            if (splits.has(file)) return splits.get(file)
            let out = null
            const asset = compilation.getAsset(file)
            if (asset) {
              const css = asset.source.source().toString()
              const r = splitMobileCss(css, this.breakpoint)
              if (r) {
                const mobilePath = file.replace(/\.css$/, '.mobile.css')
                compilation.updateAsset(file, new RawSource(r.base))
                compilation.emitAsset(mobilePath, new RawSource(r.mobile))
                out = { mobilePath, mobile: r.mobile, base: r.base }
              }
            }
            splits.set(file, out)
            return out
          }

          for (const { name } of compilation.getAssets()) {
            if (!MANIFEST_RE.test(name)) continue
            const text = compilation.getAsset(name).source.source().toString()
            const start = text.indexOf(';' + PREFIX)
            const at = start < 0 ? -1 : text.indexOf(']=', start)
            if (at < 0 || !text.endsWith(';')) {
              compilation.warnings.push(
                new webpack.WebpackError(
                  `${NAME}: unrecognized manifest format in ${name}; skipped`
                )
              )
              continue
            }
            const head = text.slice(0, at + 2)
            const manifest = JSON.parse(text.slice(at + 2, -1))
            let changed = false
            for (const entry of Object.keys(manifest.entryCSSFiles || {})) {
              const next = []
              for (const css of manifest.entryCSSFiles[entry]) {
                const s = css.path.startsWith('static/css/pages/')
                  ? null
                  : splitFile(css.path)
                if (!s) {
                  next.push(css)
                  continue
                }
                changed = true
                next.push(css.inlined ? { ...css, content: s.base } : css)
                next.push(
                  css.inlined
                    ? { ...css, path: s.mobilePath, content: s.mobile, media: this.media }
                    : { ...css, path: s.mobilePath, media: this.media }
                )
              }
              manifest.entryCSSFiles[entry] = next
            }
            if (changed) {
              compilation.updateAsset(
                name,
                new RawSource(head + JSON.stringify(manifest) + ';')
              )
            }
          }
        }
      )
    })
  }
}

module.exports = { MobileCssSplitPlugin }
