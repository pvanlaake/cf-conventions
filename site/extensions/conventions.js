'use strict'

// Single source for the normative conventions.
//
// All conventions live in partials/conventions.adoc, which is not published.
// Each level-2 section (==) is a section with an editable code (a capital
// letter, e.g. I), each level-3 section (===) an entry numbered within it
// (I.1, I.2, ...). IDs and codes are given in the block attribute line above
// the heading, together with optional relations to other conventions:
//
//   [#conv-sec,code=I]
//   == Section title
//
//   [#conv-x,depends="conv-y",related="conv-z conv-w"]
//   === Short title
//   Normative text, which may refer to <<conv-y>> inline.
//
// A page places a convention, or a whole section, with the block macro
//
//   convention::conv-x[]
//
// which is replaced by a normative box carrying the number, the title, the
// text and links to the conventions it depends on or is related to, wherever
// those are placed. Entry numbers follow the order in the file; IDs are stable.
const SOURCE = 'conventions.adoc'
const MACRO = /^convention::([A-Za-z0-9_-]+)\[\]\s*$/

function parseAttrs (line) {
  const m = line.match(/^\[(.*)\]\s*$/)
  if (!m) return null
  const attrs = {}
  for (const part of m[1].match(/(?:[^,"]+|"[^"]*")+/g) || []) {
    const p = part.trim()
    if (p.startsWith('#')) attrs.id = p.slice(1)
    else if (p.includes('=')) {
      const [k, v] = p.split(/=(.*)/s)
      attrs[k.trim()] = v.trim().replace(/^"|"$/g, '')
    }
  }
  return attrs
}

function parse (text, logger) {
  const sections = []
  const byId = new Map()
  let attrs = null
  let section = null
  let current = null
  for (const line of text.split('\n')) {
    const h = line.match(/^(==|===) (.+)$/)
    if (h) {
      const a = attrs || {}
      const node = {
        id: a.id,
        title: h[2].trim(),
        depends: (a.depends || '').split(/[\s,]+/).filter(Boolean),
        related: (a.related || '').split(/[\s,]+/).filter(Boolean),
        body: [],
      }
      if (h[1] === '==') {
        let code = a.code
        if (!code) {
          code = String(sections.length + 1)
          logger.warn(`section "${node.title}" has no code; using ${code}`)
        } else if (sections.some((sec) => sec.number === code)) {
          logger.warn(`section code ${code} is used more than once`)
        }
        section = Object.assign(node, { number: code, entries: [] })
        sections.push(section)
      } else if (section) {
        node.number = `${section.number}.${section.entries.length + 1}`
        node.section = section
        section.entries.push(node)
      }
      if (node.id) byId.set(node.id, node)
      current = node
      attrs = null
      continue
    }
    if (attrs) { if (current) current.body.push(attrs.raw); attrs = null }
    const a = parseAttrs(line)
    if (a && (a.id || a.code || a.depends || a.related)) { attrs = Object.assign(a, { raw: line }); continue }
    if (current) current.body.push(line)
  }
  for (const node of byId.values()) node.text = node.body.join('\n').trim()
  return { sections, byId }
}

module.exports.register = function () {
  const logger = this.getLogger('conventions')
  this.on('contentClassified', ({ contentCatalog }) => {
    for (const component of contentCatalog.getComponents()) {
      for (const { version } of component.versions) {
        const scope = { component: component.name, version }
        const source = contentCatalog.findBy({ ...scope, family: 'partial' })
          .find((f) => f.src.relative === SOURCE)
        if (!source) continue
        const { byId } = parse(source.contents.toString(), logger)
        const pages = contentCatalog.findBy({ ...scope, family: 'page' })

        // Where is each convention placed? A placed section places its entries.
        const placedOn = new Map()
        for (const page of pages) {
          for (const line of page.contents.toString().split('\n')) {
            const m = line.match(MACRO)
            if (!m) continue
            const node = byId.get(m[1])
            if (!node) continue
            const ref = `${page.src.module}:${page.src.relative}`
            if (placedOn.has(node.id)) logger.warn(`convention ${node.id} is placed more than once`)
            placedOn.set(node.id, ref)
            for (const e of node.entries || []) placedOn.set(e.id, ref)
          }
        }
        for (const node of byId.values()) {
          // A section counts through its entries; only entries (or empty sections) must be placed.
          if (node.entries && node.entries.length) continue
          if (!placedOn.has(node.id)) logger.warn(`convention ${node.id} (${node.number}) is not placed on any page`)
        }

        const label = (n) => (n.entries ? n.title : `${n.number} ${n.title}`)
        const link = (id, text) => {
          const n = byId.get(id)
          if (!n) { logger.error(`reference to unknown convention ${id}`); return text || id }
          const where = placedOn.get(id)
          return where ? `xref:${where}#${id}[${text || label(n)}]` : (text || label(n))
        }
        const inline = (text) => text.replace(/<<([A-Za-z0-9_-]+)(?:,([^>]*))?>>/g,
          (all, id, t) => (byId.has(id) ? link(id, t && t.trim()) : all))
        const relations = (n) => {
          const out = []
          if (n.depends.length) out.push(`Depends on: ${n.depends.map((id) => link(id)).join(', ')}.`)
          if (n.related.length) out.push(`Related: ${n.related.map((id) => link(id)).join(', ')}.`)
          return out.length ? ['', '[.convention-relations]', out.join(' +\n')] : []
        }
        const entry = (e) => [`[.convention-entry]\n[[${e.id}]]*${label(e)}*`, '', inline(e.text), ...relations(e)]
        const render = (n) => {
          // "Normative" is not shown, but screen readers announce it with the title.
          const lines = [`[.normative#${n.id}]`, `.[.visually-hidden]##Normative: ##${label(n)}`, '--']
          if (n.entries) {
            if (n.text) lines.push(inline(n.text), '')
            n.entries.forEach((e, i) => { if (i) lines.push(''); lines.push(...entry(e)) })
            lines.push(...relations(n))
          } else {
            lines.push(inline(n.text), ...relations(n))
          }
          lines.push('--')
          return lines.join('\n')
        }

        for (const page of pages) {
          const text = page.contents.toString()
          if (!text.includes('convention::')) continue
          let inListing = false
          const out = text.split('\n').map((line) => {
            if (/^(----|\.\.\.\.)\s*$/.test(line)) inListing = !inListing
            const m = !inListing && line.match(MACRO)
            if (!m) return line
            const node = byId.get(m[1])
            if (!node) { logger.error(`${page.src.relative}: unknown convention ${m[1]}`); return line }
            return render(node)
          })
          page.contents = Buffer.from(out.join('\n'))
        }
      }
    }
  })
}
