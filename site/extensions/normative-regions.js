'use strict'

// Expose every normative block as an ARIA region (a landmark) named by its
// visible title, so screen-reader users can list the normative blocks of a
// page and jump between them (e.g. NVDA: D; JAWS: R; VoiceOver: rotor >
// Landmarks). A block without a title gets no region: an unnamed region is
// not a landmark, and the visible label is required anyway.
const BLOCK = /<div(?: id="([^"]+)")? class="openblock normative([^"]*)">\n<div class="title">/g

module.exports.register = function () {
  this.on('documentsConverted', ({ contentCatalog }) => {
    for (const page of contentCatalog.getPages((p) => p.out)) {
      const html = page.contents.toString()
      if (!html.includes('openblock normative')) continue
      let n = 0
      const updated = html.replace(BLOCK, (_, id, extra) => {
        const titleId = `${id || `normative-${++n}`}-title`
        return `<div${id ? ` id="${id}"` : ''} class="openblock normative${extra}" role="region" aria-labelledby="${titleId}">\n<div class="title" id="${titleId}">`
      })
      if (updated !== html) page.contents = Buffer.from(updated)
    }
  })
}
