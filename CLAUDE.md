# CLAUDE.md

Guidance for working on the CF semantics study in this repository
(branch `devel-semantics`).

## Purpose

A study that restructures the CF Metadata Conventions into a clean separation
of semantics and encoding, published as a hyperlinked Antora site:

- **Part I – Conventions** (`semantics/`): what CF metadata means,
  independent of any container.
- **Part II – Encodings** (`encodings/<encoding>/`): how Part I is written in
  a container. netCDF is the reference encoding; Zarr is the second.

It does not change CF semantics, add conventions or deprecate the netCDF
encoding. The upstream CF sources in the repository root (`ch*.adoc`,
`app*.adoc`) are left untouched.

## Build and publish

- Local: `npx antora antora-playbook.yml`, output in `build/site/`
  (Cmd-Shift-B in VS Code runs the same task).
- CI: `.github/workflows/antora-site.yml` builds on every push to
  `devel-semantics` and publishes to `gh-pages` under
  `branch/devel-semantics/site/`.
- Antora and its extensions are pinned in `package.json`; use `npm ci`.

## Layout

```
antora-playbook.yml          playbook: extensions, UI, output
site/antora.yml              component "cf"; collector setup
site/modules/ROOT/
  nav.adoc                   navigation; also defines the section hierarchy
  pages/semantics/           Part I
  pages/encodings/<enc>/     Part II, one folder per encoding
  partials/conventions.adoc  single source of all normative conventions
  images/                    diagrams (SVG)
site/data/                   cf-<version>-sections.json for cfref badges
site/diagrams/               generators for the diagrams in images/
site/extensions/             Antora extensions (below)
site/supplemental-ui/        CSS and UI partial overrides
```

Sections (e.g. General topics, Coordinate systems) are pages next to their
topic pages; the hierarchy comes from `nav.adoc`, not from folders.

## Extensions (site/extensions/)

- `appendix-letter.js` – correct appendix letters for the collected
  upstream appendices.
- `cf-version.js` – makes the attributes of upstream `version.adoc`
  (`current-version-as-attribute` etc.) available on every page.
- `cf-refs.js` – `cfref:7.1[]` becomes a CF-1.13 section badge linking to
  the published document; `cfref:A[]` for appendices.
- `conventions.js` – `convention::<id>[]` places a section or entry of
  `partials/conventions.adoc` as a normative box, with numbering and
  "Depends on" / "Related" links.
- `normative-regions.js` – makes normative boxes ARIA regions.
- `encoding-links.js` – buttons from a Part I topic to the same topic in
  each encoding, a back link at the top of encoding pages, and
  `subpages::[]` lists on section pages.

## Writing Part I

### Terminology

| Part I | netCDF (Part II) | Zarr (Part II) |
|---|---|---|
| data variable | data variable | array |
| axis (OGC sense) | dimension | array axis, `dimension_names` |
| size | dimension length | entry in `shape` |
| coordinate | coordinate, auxiliary coordinate or scalar coordinate variable | |
| coordinate tuple | values of all of the above at one position | |
| bounds | boundary variable | |
| coordinate reference system (CRS) | grid mapping variable, `formula_terms`, time `units`/`calendar` | |

The Part I terms are defined in `semantics/coordinates.adoc#terms`; each
encoding's coordinate system page maps them to its own constructs. Part I
pages give no encoding terms.

- Never use "dimension" in Part I. It has three meanings in CF and means the
  number of axes in OGC.
- Do not use the data-model terms "dimension coordinate" and "auxiliary
  coordinate" either: they mirror netCDF. Coordinates are explained through
  the coordinate tuple: one coordinate value per axis that together locate
  one data value. A data variable may have several sets of coordinates
  (coordinate systems), each giving its own tuple, e.g. (time, y, x) and
  (time, latitude, longitude).
- "Variable" appears in Part I only in "data variable". Everything else is
  named for what it is (coordinate, bounds, CRS), not for the netCDF
  variable that stores it (coordinate variable, boundary variable, grid
  mapping variable, scalar coordinate variable, ...).
- X, Y, Z and T each identify at most one axis of a data variable. Several
  axes may have time-valued coordinates (e.g. NWP reference time and forecast
  period); only one is T.
- The CF data model (Appendix I) is the source for concepts, after removing
  what is netCDF in it: the "In CF-netCDF" sentences, the domain-axis
  definition as an integer, the horizontal/vertical split of coordinate
  references, and the domain ancillary construct as a separate construct.

### Rules

- Decoupling from netCDF (following the textual changes on CF's
  `devel-no-netcdf` branch): no references to COARDS or the NUG, except to
  acknowledge the provenance of CF; write "dataset", not "netCDF file" or
  "file". Links to netCDF's own documentation (CDL, data types) are fine on
  the netCDF encoding pages.
- The reference text is the CF source in this repository (`ch*.adoc`,
  `app*.adoc`), not the last release; `cfref:` badges still point to the
  last release until a draft data file is added.

- Stay as close to the CF-1.13 text as possible. Never change normative
  meaning when moving text; if neutral wording cannot be found, keep the
  original and flag it.
- Give the source of every statement with a `cfref:` badge.
- Statements that are only implicit in CF-1.13 are made explicit openly:
  list them under "Study notes" on the page.
- Flag, don't fix, errors in the upstream text.
- Requirements use BCP 14 keywords and live only in
  `partials/conventions.adoc`; pages place them with `convention::<id>[]`.
  IDs are stable once published; section codes (e.g. `I`) are set with
  `code=`; entry numbers follow the file order.
- Verify against the CF sources in the repository root; do not quote CF
  from memory.

### Pages

- One page per topic. A Part I topic and its encoding pages share a file
  name (`semantics/names.adoc`, `encodings/netcdf/names.adoc`).
- Section pages contain their title and `subpages::[]`.
- Diagrams are SVG files generated by scripts in `site/diagrams/`; every
  image has descriptive alt text.

## Styling and accessibility

All styling is in `site/supplemental-ui/css/site-extra.css`, which records
the contrast ratios. Target WCAG 2.2 AA: text at least 4.5:1, borders and
other non-text at least 3:1, nothing conveyed by colour alone, visible focus
rings, forced-colours and print rules for every component. Text meant for
screen readers only uses the `visually-hidden` class.
