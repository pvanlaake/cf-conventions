'use strict'

// Make the attributes defined in the upstream version.adoc (current-version,
// current-version-as-attribute, doi, ...) available on every page, so the
// version is set in one place only. Setting the `final` attribute in the
// playbook selects the release values, as `-a final` does for the CF build.
const fs = require('node:fs')
const ospath = require('node:path')

module.exports.register = function ({ playbook }) {
  const Asciidoctor = this.require('@asciidoctor/core')()
  this.on('contentClassified', ({ contentCatalog }) => {
    const src = fs.readFileSync(ospath.join(playbook.dir, 'version.adoc'), 'utf8')
    const final = (playbook.asciidoc.attributes || {}).final
    const doc = Asciidoctor.load(src, { attributes: final == null ? {} : { final } })
    const names = ['version', 'current-version', 'current-version-as-attribute', 'doi', 'doi-text', 'doi-link']
    for (const component of contentCatalog.getComponents()) {
      for (const { asciidoc } of component.versions) {
        for (const name of names) {
          if (doc.hasAttribute(name)) asciidoc.attributes[name] = doc.getAttribute(name)
        }
      }
    }
  })
}
