'use strict'

// Each appendix is rendered as a page of its own, so Asciidoctor letters every
// one of them "A". Restore the upstream letter, taken from the file name
// (appf.adoc -> F), by seeding the appendix counter with the preceding letter.
module.exports.register = function () {
  this.on('contentClassified', ({ contentCatalog }) => {
    for (const file of contentCatalog.findBy({ family: 'page' })) {
      const m = file.src.relative.match(/^appendices\/app([b-z])\.adoc$/)
      if (!m) continue
      const prev = String.fromCharCode(m[1].toUpperCase().charCodeAt(0) - 1)
      // Drop a leading byte order mark (appi.adoc has one), or it ends up
      // mid-file and breaks the line that follows the inserted attribute.
      let body = file.contents
      if (body[0] === 0xef && body[1] === 0xbb && body[2] === 0xbf) body = body.subarray(3)
      file.contents = Buffer.concat([Buffer.from(`:appendix-number: ${prev}\n`), body])
    }
  })
}
