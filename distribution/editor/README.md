# Lexical Tufte Editor for React

Embed the full writing toolbar, Tufte typography, figures, notes and reference search without the blog server. The component uses a same-origin iframe to isolate its styles. React and React DOM 18 or newer are peers.

## Install in a React app

Run these commands at the application root. The GitHub Release download works without a registry login.

```sh
npm install https://github.com/yunskim/lexical-tufte-css/releases/download/v0.1.0-rc.3/yunskim-lexical-tufte-editor-0.1.0-rc.3.tgz
npx lexical-tufte-editor public
```

If your @yunskim scope already uses GitHub Packages, install with `npm install @yunskim/lexical-tufte-editor@0.1.0-rc.3` instead, then run the same copy command. Repeat the copy step on upgrades or in your build before bundling the host. The argument is your static root. Serve the copied folder at `/tufte-editor/` on the same origin, including index.html, JS, CSS and fonts. Reserve that directory for the package. Deploy the React host and editor files together.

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
