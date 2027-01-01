# Customize the editor and blog

## Make a reversible style change

Start the portable application once. Open `custom.css` in the data folder shown at startup. Save this example, restart the server and refresh both an article and its editor.

```css
.tufte-article h2,
.editor-shell .tufte-document h2 {
  letter-spacing: -.015em;
}

.tufte-article p,
.editor-shell .tufte-document [data-tufte-editor="section"] p {
  line-height: 1.55;
  font-family: Georgia, "Lexical Tufte Han Serif", serif;
}

@media (min-width: 761px) {
  .tufte-article > section > p,
  .editor-shell .tufte-document [data-tufte-editor="section"] > p {
    width: 53%;
  }
}
```

Use **Reading in the margins** to check the note position. A wider paragraph leaves less room for notes. Test at 375 and 1280 pixels, with a long link, a figure and a note. Preserve the mobile note controls. To undo your changes, empty the file and restart. The stylesheet is public. Keep secrets and private URLs out of it. Standalone exported HTML uses its own styles.

## Choose the right source file

| Goal | Source |
| --- | --- |
| Site navigation, archive and colors | packages/theme/blog.css |
| Article typography, tables and media | packages/render/styles.css |
| Match the live writing surface | examples/blog/src/writer-article.css |
| Change admin buttons or dialog spacing | examples/blog/src/style.css |
| Change the first-run pages | distribution/examples.mjs and distribution/playground.json |
| Change reference lookup and result order | examples/blog/server.mjs and packages/editor-ports/src/referenceSearch.ts |
| Add a file type | packages/adapter-fs/src/assets.ts, the server, library, renderer, export and backup allowlists |

Keep the same accessible label, keyboard action and focus return for repeated controls. File inputs use the native chooser with a styled file-selector-button. Check light and dark modes before shipping.

## Connect an external catalog

The integration contracts live in `packages/editor-ports/src/index.ts`. Bind each provider to the signed-in workspace on the server. An AssetCatalog can list files without exposing uploads or storage credentials. AssetProvider adds revision selection and URL resolution.

```ts
import type {AssetCatalog} from '@lexical-tufte/editor-ports';

const catalog: AssetCatalog = {
  async search(query, signal) {
    const response = await fetch('/api/catalog/search', {
      method: 'POST', signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(query)
    });
    if (!response.ok) throw Error('Catalog unavailable');
    return response.json();
  }
};
```

Implement this endpoint in your host. Return a page with items and nextCursor. A minimal item has id, title and mediaType. Validate responses against your host schema and recheck access before resolving a file. Store a stable identifier and revision in durable content. Keep temporary signed URLs out of published HTML.

For documents, tasks and threads, implement ReferenceProvider.search, resolve and backlinks. The picker cancels obsolete requests and resolves a selected identity again. In the sample blog, post-links searches active publications by title, slug, summary and tags. The published site derives backlinks from article links and slug aliases.

Query types accept an optional mode of keyword, vector, hybrid or recommend, plus a context identity. A provider may return a score, method and short reason. Only keyword matching ships here. A future semantic provider should filter within the caller's workspace, combine candidates by stable identity and return a cursor tied to that search. Treat suggested references as choices. Require explicit selection and check permissions before insertion. Never send drafts or embeddings to a remote service by default.

## Build from source

Use Node.js 24 or later, the pnpm version in package.json, npm, Bash, curl and tar on macOS or Linux. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm upstream:assets:sync
pnpm check
bash scripts/build-blog-writer.sh
npm ci --prefix distribution --ignore-scripts
mkdir -p dist
node distribution/build.mjs dist/portable dist/playground
node dist/portable/start.mjs
```

Choose fresh output directories. The public playground expects the URL prefix `/lexical-tufte-css/`. It runs in the browser and has no publishing server. Use Save JSON to keep a copy. The portable edition includes the server and the same editor. See [Installation](INSTALL.md) for runtime settings.

## Embedding the editor

You can embed the MIT-licensed editor in an open-source or proprietary application. Include the [copyright and license notice](../LICENSE) with copies or substantial portions of the code. Ship the [third-party notices](../THIRD_PARTY_NOTICES.md) and applicable files from [licenses](../licenses/) with your bundle, including Lexical, Tufte CSS and the fonts you distribute. Keep media attribution with the article. For the MIT version, build from this revision or a later MIT release. The original v0.1.0-rc.1 archive carries GPL-3.0-only.

## Inline reference completion

Choose **Insert → Reference** at the caret, or type `[[` and a search phrase in the body. In the dialog, omit the opening brackets. Spaces stay in the query. Use the arrow keys and press Tab or Enter to insert a result, tap a row on mobile, or press Escape to keep your text. A closing bracket ends the search. The picker only opens in an eligible text run outside links and code.

| Example | Scope |
| --- | --- |
| `[[five mornings` | All available types |
| `[[page:five mornings` | Pages (document references) |
| `[[asset:rain chart` | Assets |
| `[[task:verify editor` | Tasks |
| `[[thread:full page` | Threads |

The standalone playground searches a local example catalog. The blog searches other published posts and uploaded assets. An asset link makes the file accessible when the post is published. Tab, Enter and pointer selection insert a figure, video or PDF for supported blog assets. Shift+Enter keeps a plain link. In the playground, try `[[five mornings` and select Asset to insert the sample chart.

For an embedded workspace, register the completion controller once per editor and call the returned cleanup function when the editor unmounts. Include HostLinkNode in the editor node registry and load the editor-react stylesheet.

```ts
import {registerReferenceCompletion} from '@lexical-tufte/lexical';
import type {ReferenceProvider} from '@lexical-tufte/editor-ports';
import type {LexicalEditor} from 'lexical';
import '@lexical-tufte/editor-react/styles.css';

export function connectReferences(editor: LexicalEditor, provider: ReferenceProvider) {
  return registerReferenceCompletion(editor, {
    provider,
    query: {kinds: ['document', 'asset', 'task', 'thread']},
  });
}
```

Implement search and resolve against the authenticated workspace API. Honor AbortSignal, filter both calls by permission, and return null for missing or revoked targets. The default output stores namespace, kind and ID plus the visible title. The host controls navigation. For portable links, set output to `'link'`, register Lexical LinkNode and return a safe public URL in the resolved reference. Keep signed download URLs and session credentials out of stored documents.

## Figure credits

When you insert a Commons image, the description stays in an editable figcaption under the picture. The author, source and license use a Tufte margin note. On narrow public pages, select ⊕ to read the credit. The editor keeps the note available for editing. Existing captions are preserved on upgrade. Reinsert an older image from Assets to use the new arrangement, retaining any custom description.

## React without the blog

See the [standalone editor](https://github.com/yunskim/lexical-tufte-css/tree/v0.1.0-rc.4/distribution/editor) for installation, JSON state, reference providers and asset insertion.

## Hosted demo analytics

Only the project's GitHub Pages playground and blog tour report page views to a self-hosted Umami instance. The script sends the page path, a fixed title, the hostname, a site ID and the origin of an external referrer when available. It omits editor content, query strings and fragments. Session recording is disabled. The collector receives the browser's user agent and network address.

The counter respects Global Privacy Control and Do Not Track. [Opt out in this browser](https://yunskim.github.io/lexical-tufte-css/?analytics=off) or [undo that preference](https://yunskim.github.io/lexical-tufte-css/?analytics=on). The preference is stored locally when available. Neither the installable blog nor the React editor includes this counter.
