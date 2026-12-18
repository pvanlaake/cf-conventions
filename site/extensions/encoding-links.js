'use strict'

// Below every Part I topic page (semantics/<topic>.adoc), add links to the
// pages of the same name in each encoding (encodings/<encoding>/<topic>.adoc),
// and at the top of each such encoding page a link back to the Part I topic.
// Encodings are discovered from their landing pages (encodings/<encoding>/index.adoc),
// labelled and ordered as in the navigation (falling back to the landing
// page's title), so a new encoding needs no change to any topic page.
module.exports.register = function () {
  this.on('contentClassified', ({ contentCatalog }) => {
    for (const component of contentCatalog.getComponents()) {
      for (const { version } of component.versions) {
        const pages = contentCatalog.findBy({ component: component.name, version, family: 'page' })
        const byPath = new Map(pages.map((p) => [`${p.src.module}:${p.src.relative}`, p]))
        const navText = contentCatalog.findBy({ component: component.name, version, family: 'nav' })
          .map((n) => n.contents.toString()).join('\n')
        const encodings = pages
          .map((p) => [p, p.src.relative.match(/^encodings\/([^/]+)\/index\.adoc$/)])
          .filter(([, m]) => m)
          .map(([p, m]) => ({
            module: p.src.module,
            name: m[1],
            label: (navText.match(new RegExp(`xref:encodings/${m[1]}/index\\.adoc\\[([^\\]]+)\\]`)) || [])[1] ||
              (p.contents.toString().match(/^= (.+)$/m) || [])[1] || m[1],
            order: navText.indexOf(`encodings/${m[1]}/index.adoc`),
          }))
          .sort((a, b) => (a.order < 0) - (b.order < 0) || a.order - b.order || a.name.localeCompare(b.name))
        for (const page of pages) {
          const m = page.src.relative.match(/^semantics\/([^/]+\.adoc)$/)
          if (!m || m[1] === 'index.adoc') continue
          const links = encodings
            .filter((e) => byPath.has(`${e.module}:encodings/${e.name}/${m[1]}`))
            .map((e) => `* xref:encodings/${e.name}/${m[1]}[${e.label}]`)
          if (!links.length) continue
          const block = ['', '', //'[discrete.encoding-links-heading]', '== This topic in each encoding', '',
            '[.encoding-links]', ...links, ''].join('\n')
          page.contents = Buffer.concat([page.contents, Buffer.from(block)])
        }
        for (const page of pages) {
          const m = page.src.relative.match(/^encodings\/[^/]+\/([^/]+\.adoc)$/)
          if (!m || m[1] === 'index.adoc') continue
          const topic = byPath.get(`${page.src.module}:semantics/${m[1]}`)
          if (!topic) continue
          //const title = (topic.contents.toString().match(/^= (.+)$/m) || [])[1] || m[1]
          const link = `[.part-link]\nxref:semantics/${m[1]}[Conventions]\n` //Part I: ${title}]\n`
          // Insert after the document header (title line plus attribute lines up
          // to the first blank line), so the page title stays the title.
          const lines = page.contents.toString().split('\n')
          let at = 0
          if (/^= /.test(lines[0])) {
            at = lines.findIndex((l) => l.trim() === '')
            if (at < 0) at = lines.length
          }
          lines.splice(at, 0, '', link)
          page.contents = Buffer.from(lines.join('\n'))
        }
      }
    }
  })
}
