'use strict'

// Badges linking to a section of a published CF release, in the style of
// shields.io: the release on the left, the section number on the right
// (§7.1 for a section, App A for an appendix).
//
//   cfref:7.1[]          section 7.1 of the default release
//   cfref:A[]            Appendix A
//   cfref:7.1[1.12]      another release, if its data file exists
//
// Section numbers, anchors and titles come from site/data/cf-<version>-sections.json,
// taken from the published HTML of that release. The default release is the
// newest one for which there is a data file. Unknown sections are reported in
// the build log and left as written.
const fs = require('node:fs')
const ospath = require('node:path')

const MACRO = /cfref:([0-9A-Z](?:\.[0-9]+)*)\[([^\]]*)\]/g
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const byVersion = (a, b) => a.split('.').map(Number).reduce((r, n, i) => r || n - (Number(b.split('.')[i]) || 0), 0)

module.exports.register = function ({ playbook }) {
  const logger = this.getLogger('cf-refs')
  this.on('contentClassified', ({ contentCatalog }) => {
    const dir = ospath.join(playbook.dir, 'site', 'data')
    const releases = new Map()
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      if (!/^cf-[\d.]+-sections\.json$/.test(f)) continue
      const data = JSON.parse(fs.readFileSync(ospath.join(dir, f), 'utf8'))
      releases.set(data.version, data)
    }
    if (!releases.size) return
    const latest = [...releases.keys()].sort(byVersion).pop()

    const badge = (num, version, file) => {
      const rel = releases.get(version)
      const sec = rel && rel.sections[num]
      if (!sec) {
        logger.warn(`${file}: no section ${num} in CF-${version}`)
        return null
      }
      const kind = /^[A-Z]/.test(num) ? 'Appendix' : 'Section'
      return `+++<a class="cf-badge" href="${esc(rel.url)}#${esc(sec.anchor)}" target="_blank" rel="noopener" ` +
        `title="${esc(`${kind} ${num}: ${sec.title}`)}">` +
        `<span class="cf-badge-version">CF-${esc(version)}</span>` +
        `<span class="visually-hidden"> ${kind.toLowerCase()} </span>` +
        // The section sign and "App" are visual only; screen readers hear "section" or "appendix".
        `<span class="cf-badge-section"><span aria-hidden="true">${kind === 'Section' ? '\u00a7' : 'App\u00a0'}</span>${esc(num)}</span>` +
        `<span class="visually-hidden">: ${esc(sec.title)}</span></a>+++`
    }

    for (const page of contentCatalog.findBy({ family: 'page' })) {
      const text = page.contents.toString()
      if (!text.includes('cfref:')) continue
      let inBlock = false
      const out = text.split('\n').map((line) => {
        if (/^(----|\.\.\.\.)\s*$/.test(line)) inBlock = !inBlock
        if (inBlock) return line
        return line.replace(MACRO, (all, num, ver) => badge(num, ver.trim() || latest, page.src.relative) || all)
      })
      page.contents = Buffer.from(out.join('\n'))
    }
  })
}
