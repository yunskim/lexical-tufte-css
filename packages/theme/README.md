# Tufte theme

Serve the CSS entries and their sibling asset directories from the same base
URL. The CSS package has no browser JavaScript dependencies.

| Entry | Use |
| --- | --- |
| `@lexical-tufte/theme/full-page.css` | Dedicated public page. Applies the pinned Tufte CSS page defaults and the publication styles. |
| `@lexical-tufte/theme/embedded.css` | Article embedded in an existing site. Put rendered article elements directly inside a `<div class="tufte-embedded">`. Layout and note disclosure use the wrapper's inline width. |
| `@lexical-tufte/theme/editor.css` | Shared font policy for a host editor. Apply `tufte-editor-theme` to its editing surface. |

The embedded mode leaves the host root font size unchanged. It uses a
15px internal unit, which the host may set on the wrapper with
`--tufte-embedded-unit`. A site can use the editor and embedded styles in the
same document. Use the full-page styles on a dedicated page or preview frame.

The themes load ET Book for Latin and Source Han Serif or Source Han Sans for
Korean. Packaged font URLs are relative to the stylesheet. Keep the `fonts/`
and `et-book/` directories next to it when deploying. The license files and
asset checksums are included with the local package. Run
`pnpm upstream:assets:sync` when the pinned ET Book WOFF files need to be
populated for a fresh checkout before packaging.

At 760px and below, native checkboxes allow keyboard and pointer access to
collapsed notes. At wider sizes, notes are expanded and their controls are out
of the tab order. Without the stylesheet, note content is visible in the
article's reading order.
