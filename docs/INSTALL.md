# Install Lexical Tufte CSS

[Tufte CSS](https://edwardtufte.github.io/tufte-css/) is a stylesheet for long-form writing. It puts supporting notes beside the passages they explain. [Lexical](https://lexical.dev/) is a framework for building editors. Lexical Tufte CSS combines the two in an editor and a small publishing server. A post has a private working copy and a separately published version.

## Run the portable edition

1. Install [Node.js](https://nodejs.org/) version 24 or later. Open a new terminal and run `node --version`. Expect `v24` or a higher major version.
2. Open [Releases](https://github.com/yunskim/lexical-tufte-css/releases) and download the file ending in `-portable.zip`. GitHub's **Source code** archives are for developers. The portable archive includes the editor, fonts, server and runtime dependencies. It needs no Python, database, Docker or package installation.
3. Optionally compare the archive digest with the release's `SHA256SUMS`. In the download folder, run `shasum -a 256 *-portable.zip` on macOS, `sha256sum *-portable.zip` on Linux or `Get-FileHash *-portable.zip` in PowerShell.
4. On macOS, double-click the ZIP in Finder. On Windows, choose **Extract All**. On Linux, use the archive manager or `unzip *-portable.zip`. Open the folder containing `start.mjs` in a terminal. If the folder name contains spaces, quote the path after `cd`.
5. Start the blog and keep the terminal open.

```sh
node start.mjs
```

Open [the local site](http://127.0.0.1:5192/). A fresh installation publishes three editable examples. Start with **Reading in the margins**. Follow the link to **Five mornings of rain** and inspect **Linked from** below the chart. **How one page leads to another** explains the post picker. Unpublish these examples before sharing a site if you want to start with your own writing.

For a blank blog, set `TUFTE_EXAMPLES=0` on first start and create a page before turning examples back on. Existing blog directories are never seeded.

## Sign in and write

In a second terminal in the same folder, run

```sh
node start.mjs token
```

Copy the resulting value into **Admin token** on [the editor sign-in page](http://127.0.0.1:5192/admin/). Keep the token private. It persists across restarts. Use the same user account and environment in both terminals. After a session expires, sign in again in a second tab before retrying the save.

- Open an example or choose **New page**. Replace the title and write directly in the page. Wait for **Draft saved**. If saving fails, keep the tab open and check **Versions and recovery**.
- Under **Page details**, review the summary, tags and address. Choose **Preview** and then **Publish saved draft**. Further edits stay private until you publish again.
- Use **Assets** to upload PNG, JPEG, GIF, WebP, PDF, MP4 or WebM files up to 10 MiB each. Select a file to edit its details. Images require alternative text. Choose Figure or ImageQuilt and edit the caption in the page. PDFs include a download link and a preview in browsers with a PDF viewer. Videos include playback controls. Playback depends on browser codecs.
- **Public images** sends your search to Wikimedia Commons. Imported images include source and license details. Review the attribution before publishing.
- Use **Posts** to find and open drafts or published posts. To insert a link, place the cursor in body text and choose **Insert → Reference** or type `[[`. Search published pages and uploaded assets. Choose a result with the arrow keys and Tab or Enter, or tap it. Pages insert as links. Images insert as figures with editable captions and any saved credits. Videos and PDFs insert in their own paragraphs. Press Shift+Enter for just the asset link. Escape cancels the dialog without editing the article. To link selected text to a URL, use **Link**. A destination lists incoming links from published pages. Unpublishing a destination can leave a broken link in the source.
- Stop the server with Ctrl+C. Restart with the same command. Do not run two servers on one data directory.

## Configuration

The default data folder is `~/.lexical-tufte` on macOS and Linux or `$HOME\.lexical-tufte` in PowerShell. The server prints the location. Keep this folder separate from the extracted program. It holds your private token, style overrides, posts, revisions, assets and backups.

| Variable | Default | Purpose |
| --- | --- | --- |
| TUFTE_HOME | .lexical-tufte in your home folder | Select a separate blog, token and settings |
| TUFTE_BLOG_PORT | 5192 | Change the local listening port |
| TUFTE_BLOG_TITLE | Tufte Blog | Set the name on the site and feed |
| TUFTE_BLOG_ORIGIN | Local HTTP address | Set the browser-facing HTTPS origin behind a proxy |
| TUFTE_EXAMPLES | 1 | Set to 0 to skip example creation |

For example, on macOS or Linux run

```sh
export TUFTE_HOME="$HOME/my-notebook"
export TUFTE_BLOG_TITLE="Field Notes"
export TUFTE_BLOG_PORT=5292
node start.mjs
```

In PowerShell run

```powershell
$env:TUFTE_HOME = "$HOME\my-notebook"
$env:TUFTE_BLOG_TITLE = "Field Notes"
$env:TUFTE_BLOG_PORT = "5292"
node start.mjs
```

Visit http://127.0.0.1:5292/admin/ for this example. Repeat the same environment settings for token and backup commands. To rotate the token, stop the server, move `admin-token` out of the data folder to private storage and restart. Set the new value in your password manager.

## Back up, restore and update

Wait for saves to finish. Stop the server for a consistent copy. In the installation folder run

```sh
node start.mjs backup
```

The command prints the path of a verified .tgz archive under `backups`. Copy it to a private location on another device. Keep its filename intact. The archive contains posts, history, recovery data, media and library metadata. It is unencrypted. It excludes the token, environment variables and `custom.css`. Save your stylesheet separately. **Download backup** in the editor exports a single post and does not replace this full backup.

Replace ARCHIVE with the printed path and choose a new destination whose parent exists.

```sh
node start.mjs verify "ARCHIVE"
node start.mjs restore "ARCHIVE" "restored-blog"
```

Restore checks the archive digest and contents and refuses to overwrite a directory. Point `TUFTE_HOME` at the restored folder, preferably by absolute path. On macOS or Linux run `export TUFTE_HOME="$PWD/restored-blog"`. In PowerShell run `$env:TUFTE_HOME = "$PWD\restored-blog"`. Start the server, get the new token, and check a published page, a private draft and an asset before switching over. Keep the original copy until you have checked the restore.

To update, back up first. Extract the next release into a new program folder and use the same data location. Keep the previous version and a matching archive for rollback. Restore the archive into a fresh folder if you need to return to the previous version.

## Hosting and troubleshooting

The portable server listens on 127.0.0.1. For remote use, put it behind an HTTPS reverse proxy on the same machine. Set `TUFTE_BLOG_ORIGIN` to the exact browser origin, such as `https://notes.example.org`. Forward the original Host and Origin headers, cookies and Range requests. Serve the blog at the domain root. Restrict administrator access and keep data outside the public web root. This release supports one local store and one administrator token.

| Symptom | What to check |
| --- | --- |
| Cannot find start.mjs | Open the extracted portable folder, then check that it contains start.mjs and node_modules |
| Port in use | Stop the previous process or set a different port |
| Login or origin rejected | Use the printed address, check the token from this data folder and verify proxy headers |
| Empty site after restart | Check the account and TUFTE_HOME before writing anything |
| Upload rejected | Check file format, size, free space and write access |
| Backup stopped during a write | Stop editing, wait for saves and run the command again |
| Backup checksum mismatch | Preserve the existing site and try a known good, unmodified archive |

See [Customization](CUSTOMIZE.md) for styling, integration and source builds.
