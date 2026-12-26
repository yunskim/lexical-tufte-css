# Local blog example

Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm upstream:assets:sync
pnpm --filter @lexical-tufte/blog-example... build
export TUFTE_BLOG_DATA="$PWD/.blog-data"
export TUFTE_BLOG_ADMIN_TOKEN="<at least 24 secret bytes>"
pnpm --filter @lexical-tufte/blog-example start
```

The editor is at `http://127.0.0.1:5192/admin/` and the public site is at
`http://127.0.0.1:5192/`. The host uses a separate port from the Playground.
Set `TUFTE_BLOG_PORT` or `TUFTE_BLOG_DATA` to select a different port or
host-owned data directory. The token comes from the server environment and
is entered in the sign-in form. Admin state is stored in the data directory.
The example binds to loopback and checks the exact Host, Origin and session
on management operations. [OWASP origin verification](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#using-standard-headers-to-verify-origin)

Editors can create a draft, edit it in the reusable Tufte editor, attach a
validated raster image, preview, save and publish. Public pages use an
immutable snapshot. An editor can unpublish or restore a previous public
snapshot, without changing the current draft. Draft backup and private
editor recovery have separate controls. Explicitly renaming a slug preserves
the old public link as a redirect. Archives use the configured site time
zone, which defaults to Asia/Seoul. Publication feeds and the sitemap expose
public entries.

Export published pages, feeds, and managed assets into a new directory.

```sh
TUFTE_BLOG_BASE_URL="https://blog.example/" pnpm --filter @lexical-tufte/blog-example export /path/to/new-output
```

The export checks managed image availability before writing, includes
Tufte styles and their fonts, and refuses an existing destination. The
example's publication host accepts images from its own asset store.
Production integration supplies HTTPS, authenticated users and permissions,
trusted configuration, retention policies and an appropriate storage adapter.

## Install the public site

Set `TUFTE_BLOG_BASE_URL` to the final public URL, and keep the editor and its data
directory on the authoring machine. Export to a new directory and publish that
directory as the static site's root. Copy `theme/` and `assets/` with the HTML,
feeds, sitemap and robots file. Open a published post and check that the
canonical URL, images and fonts resolve on the host.

For local rehearsal, use a separate temporary data directory and print only the
server address. While the local server is stopped, make a copy of the entire
data directory, including both posts and images. Start a second instance with
the copy and a different port, then verify the latest drafts, public posts and
images before replacing production data. A downloaded draft backup restores one
draft revision. It is separate from the full directory copy and from a saved
editor recovery buffer.

For an integrated production authoring host, follow the TLS, role, request
origin and backup verification in [P6](../../docs/P6_VERIFICATION.ko.md).
The loopback example uses a single administrator token.

The [F01–F22 showcase](../../docs/SHOWCASE.ko.md) generates a separate public
sample with editable JSON downloads.
