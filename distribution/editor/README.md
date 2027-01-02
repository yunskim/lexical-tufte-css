# Lexical Tufte Editor for React

Embed the full writing toolbar, Tufte typography, figures, notes and reference search without the blog server. The component uses a same-origin iframe to isolate its styles. React and React DOM 18 or newer are peers.

## Install in a React app

Run these commands at the application root. The GitHub Release download works without a registry login.

```sh
npm install https://github.com/yunskim/lexical-tufte-css/releases/download/v0.1.0-rc.5-dev.9/yunskim-lexical-tufte-editor-0.1.0-rc.5-dev.9.tgz
npx lexical-tufte-editor public
```

If your @yunskim scope already uses GitHub Packages, install with `npm install @yunskim/lexical-tufte-editor@0.1.0-rc.5-dev.9` instead, then run the same copy command. Repeat the copy step on upgrades or in your build before bundling the host. The argument is your static root. Serve the copied folder at `/tufte-editor/` on the same origin, including index.html, JS, CSS and fonts. Reserve that directory for the package. Deploy the React host and editor files together.

## Use

```jsx
import {useState} from 'react';
import {createDocument, TufteEditor} from '@yunskim/lexical-tufte-editor';

export default function Article() {
  const [doc, setDoc] = useState(() => createDocument({title: 'My essay'}));
  return <TufteEditor value={doc} onChange={setDoc} onError={console.error} />;
}
```

Use a client component. Pass a version 1 TufteDocument, including its id, locale, title, assets and lexicalState. Save the entire JSON snapshot from onChange in your application and pass it back as value to reopen. Keep the value stable while editing and debounce network writes separately. The component does not persist data, manage credentials or publish articles. Use readOnly to lock edits. The style prop controls the iframe dimensions. onReady fires after opening a document.

## Host integrations

Pass a stable references provider with search(query, signal), resolve(identity, signal) and backlinks. Search returns {items, nextCursor}. Each result needs namespace, kind, id, title and url. Use document, asset, task or thread. The host must enforce permissions on both search and resolve, returning null for unavailable references. Insert → Reference and inline `[[` completion use the resolved URL. To insert an image figure, return an additional `asset` object on resolve with `id`, `src` matching the URL, `mimeType`, `alt` and optional `caption` and `credit`. Shift+Enter inserts a link only. References without asset metadata remain links.

Use a React ref to call `ref.current.insertAsset(asset, alt, {caption})` after opening. Supply a trusted asset with id, src and mimeType from your own picker. Images become figures with editable captions. PDF and video insert as links. Serve files at stable root-relative or HTTPS URLs. No upload service is included.

The package includes MIT and third-party notices. Preserve them with redistributed copies.

Supply options.credit with title, author, source, license and licenseUrl for a Wikimedia Commons image. The editor places the linked credit in a Tufte margin note and keeps the caption under the picture. Omit this option for other sources.

## Optional AI paragraph editing

Open `ai-demo.html` in the installed package for an offline demo. Click **+ AI request**, type `Make it shorter`, and click **Send to AI**. Review the fixed reply and choose **Approve** or **Reject**. Refresh to reset.

To try a live provider, run `npx lexical-tufte-ai` with Node.js 24 or later and open the local URL. In **AI settings**, choose Codex CLI, OpenAI API, Claude API, or Ollama. Select **Check and connect**. Sending a request shares the paragraph and instruction with your provider and may incur charges. The server keeps keys in memory for up to one hour. Choose **Disconnect** when finished and press Ctrl+C to stop the server.

To show provider settings in a React host, replace `generate={suggest}` below with `providerEndpoint="/api/ai"`. Import `createAIProviders` from `@yunskim/lexical-tufte-editor/ai/server` in Node. Use one service per authenticated user. Handle same-origin JSON POST requests to `/api/ai/{providers,connect,disconnect,suggest}` with `service.request(action, body, signal)`. Call `service.close()` on shutdown. The included ai-local.mjs is a single-user loopback example. Keep it private. A shared host must enforce authentication, origin, document permissions and revision checks and avoid logging credentials or request bodies.

For a single plain paragraph with a host-defined endpoint, import the React component and its scoped CSS separately.

```jsx
import {AIEditPlugin, createAIEditClient} from '@yunskim/lexical-tufte-editor/ai';
import '@yunskim/lexical-tufte-editor/ai.css';

const suggest = createAIEditClient('/api/suggest');
export function Review({row, save, memo}) {
  return <AIEditPlugin documentId={row.documentId} paragraphId={row.id}
    revision={row.revision} text={row.text} generate={suggest}
    onMemo={memo} onApprove={save} />;
}
```

Use Ctrl or Command + Enter for @AI, adding Shift for @memo. Only explicit send calls the same-origin JSON endpoint with documentId, paragraphId, revision, draft and instruction. Supply a server returning text and reason or inject your own generate(request, signal). Keep model credentials on the server. Memo and approval have separate callbacks. Approval supplies documentId, paragraphId, revision, before and after. Check access and revision on the server and feed the new row back on success. Reject the save promise on conflict. The optional toParagraphPatch(plugin, change) converts this change to Document API v1. The plugin never publishes a document.

## Registering menus in a host such as Magnolia Works

Use the same version of the React package and its static iframe files. The
editor accepts trusted, same-origin plugins. Importing the editor alone does
not register AI commands or start network requests.

```jsx
import {useMemo} from 'react';
import {TufteEditor} from '@yunskim/lexical-tufte-editor';
import {createAIPlugin} from '@yunskim/lexical-tufte-editor/plugins';

export function NoteEditor({note, update, openConversation, readOnly}) {
  const plugins = useMemo(() => [createAIPlugin({
    onRequest({id, instruction, text}) {
      openConversation({noteId: note.id, action: id, instruction, selection: text});
    }
  })], [note.id, openConversation]);
  return <TufteEditor value={note.document} onChange={update}
    readOnly={readOnly} plugins={plugins} />;
}
```

The host owns credentials, permission checks, revision checks, conversation
history and mutations. Treat the optional Lexical range as an ephemeral
same-frame value. Do not persist it. Override actions with an array of
{id, label, instruction} records. The default actions use Korean prompts.

A plugin has a unique id, label and optional items. Each item supplies an
id, label and run(range, text) callback. Items appear in the toolbar.
Set selection or context to true for the floating or context menu.
The optional prompt accepts label, submit and run(instruction, range, text).
A setup callback may return a cleanup function. For imperative registration
after the editor is ready, keep the disposer returned by
ref.current.registerPlugin(plugin) and call it when the feature is disabled.
Use either the plugins prop or imperative registration for each id. Repeated
disposal is safe. Registrations are scoped to one editor and never serialized.

## Reader page navigation

Import the optional reader menu and stylesheet on read-only pages.
Supply your own page list and trusted same-origin URL builder. Call the
returned function when unmounting. The optional beforeNavigate hook can
store a reading position in browser history.

```js
import {mountReaderPosts} from '@yunskim/lexical-tufte-editor/reader-posts';
import '@yunskim/lexical-tufte-editor/reader-posts.css';

const unmount = mountReaderPosts(nav, {
  current: currentId,
  load: signal => fetch('/api/posts', {signal}).then(r => {
    if (!r.ok) throw Error();
    return r.json();
  }),
  href: id => '/read?subject=' + encodeURIComponent(id)
});
```

## Optional Blog navigation

Import `BlogNavigation` from `@yunskim/lexical-tufte-editor/blog-navigation` and load `@yunskim/lexical-tufte-editor/blog.css` in the Blog host. The stylesheet includes page styles for the complete Blog admin shell. Place the component directly under `main.blog-admin.writing`. Pass ordered post IDs and titles, the active ID, save status, busy and locked flags, and callbacks for posts, search, selection and reload. Supply the Read control through `read` and editing actions as children. The host owns navigation and persistence. See `examples/blog/src/main.tsx` for a working integration.

## Standalone Blog hosts

The optional `/blog-host` entry exports BlogWriter and AssetLibrary for React.
The Node-only `/blog-runtime` entry bundles document normalization, headless nodes,
article rendering, FileAssetStore and IMAGE_UPLOAD_LIMIT. Serve the matching
`theme/` assets and `static/` writer from the same version. Keep the Node
entry private. Build the application before deployment. No workspace checkout
is needed at runtime. PDF automation and host authentication are host services.
