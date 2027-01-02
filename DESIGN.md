---
version: alpha
name: Lexical Tufte CSS
description: Design guidelines for reading published posts and editing drafts in the blog and standalone editor.
---

## Navigation and first actions

- **Public blog.** List each post’s title, publication date, and summary in that order. Link the site name back to the list from each post. Keep Archive, Tags, and the Atom feed in consistent locations. Let Tufte CSS handle article margins and sidenotes.
- **Admin.** After sign-in, let writers select a post or start a draft. Mark the selected post with bold text, a vertical rule, and `aria-current`. Move focus to the title. Show unsaved changes and action results alongside the post. If an action fails, explain why and keep the relevant field visible for retry.
- **Standalone editor.** Always show the names of all three menus. On small screens, reserve space for menu names before secondary icons. Keep text editing and block controls distinct.

## Colors, typography, and layout

| Role | Light / dark | Usage |
| --- | --- | --- |
| Paper | `#fffff8` / `#151515` | Match the admin `--paper` to the published page background so the writing surface stays consistent. |
| Accent | `#245345` / `#b0dec8` | Use `--blog-accent` on public pages and `--accent` in admin. Underline links and fill primary buttons. |
| Secondary text | `#505c56` / `#c4cec6` | Use `--blog-muted` and `--muted` for dates and instructions. |
| Rules | `#bcc6bb` / `#59665f` | Use `--blog-rule` and `--rule` between posts and sections. Use `--edge` for input borders. |
| Errors | `#952d21` / `#ffb4a8` | Pair the admin `--danger` color with an error message. |

Use ET Book and Source Han Serif K for titles and body text. Use Source Han Sans K and system sans-serif fonts for menus and input hints. Keep the standalone editor’s `--tufte-ink`, `--tufte-paper`, and `--tufte-sans` variables.

Limit the public post list to 54rem, the sign-in form to 30rem, and the combined list and editor workspace to 76rem. Use one column on narrow screens. Keep primary touch buttons at least 44px tall and preserve visible focus outlines.

[Public blog](packages/theme/blog.css) · [Admin](examples/blog/src/style.css) · [Editor](playground/overlay/packages/lexical-playground/src/plugins/TuftePlayground.css)

## Verification

At 320px and 375px with touch input and on a wide screen, read a post, try an unsuccessful sign-in, retry, select a post, and edit it. In both light and dark themes, check contrast, keyboard navigation, focus return after Escape, clipped labels, and horizontal overflow. Test 200% browser zoom separately from text scaling. Record whether testing included physical devices.

### Top toolbar

The English block selector shows the current block. A document has at most one **Document Title** and one **Subtitle**. Selecting either moves to the existing element or creates it at the start of the document. **Paragraph**, **Section Heading**, and **Subheading** convert the current block. Use **Insert** to add a block and **More** for other formatting and editing commands. Keep the context menu’s own grouping.

Measure the available toolbar width after subtracting the editor’s outer margins and inner padding from the viewport width. Button counts include the three menus.

| Available width | Buttons | Layout |
| --- | --- | --- |
| 62rem and above | 17 | History, block selector, inline formatting, both list types, quote, both note types, figure, table, Insert, and More |
| 44rem to under 62rem | 12 | Move lists, quote, figure, and table into Insert |
| Under 44rem | 10 | Put Undo, Redo, Bold, Italic, Link, Sidenote, and Margin Note above the three menus |
| Under 15rem | 10 | Give each menu its own row so labels remain visible when zoomed in |

On mobile, place **New Thought** in **More** and **Inline Code** in **Insert**. Reuse menu icons, commands, and platform shortcuts. Distinguish disabled controls from pressed controls.

Use one Tab stop for the toolbar. Left and Right move through controls in visual order. Home and End move to the first and last controls. Verify changes with [toolbar tests](tests/playground-quick-actions-browser.mjs) and [accessibility tests](tests/p6-accessibility-browser.mjs).

### Tufte formatting and writing tools

Make the first action clear, reuse the existing type and colors, support one-handed operation, and restore focus. Keep editor controls out of published content.

- **Formatting.** Follow the [document policy](packages/document/src/tuftePolicy.ts) for `strong`, `em`, `code`, and `sup`. Preserve `sans`, `newthought`, `numeral`, and `danger` as structured spans. Retain link underlines and code token styling.
- **Document integrity.** Do not add underline, strikethrough, subscript, generic highlighting, or arbitrary alignment. Validate existing JSON and verify that it reopens without data loss. If formatting falls outside the policy, preserve the source, report the issue, and block HTML publication. Markdown conversion supports only bold, italic, inline code, and links. Use context-aware commands for lists and headings.
- **Writing tools.** On desktop and tablet, place **New Thought** in the usual underline position. Under **More → Writing Tools**, include Table of Contents, Find & Replace, Focus Mode, and Keyboard Shortcuts. Keep the table of contents outside the article body. Give the URL field an accessible name and provide keyboard-operable Edit, Remove, Apply, and Cancel buttons.
- **Counts.** Count non-whitespace Unicode code points as characters and whitespace-separated groups as words. Include titles and notes. Show counts in the file actions area without announcing them on every keystroke.
- **Local versions.** **Save Local Version** saves a manual copy in the current browser independently of automatic recovery. **Local Draft Recovery** lets writers compare, restore, and delete versions. Ask for confirmation before restoring or deleting. Show a message if saving fails.
- **Tests.** Once the build and Playground type checks pass, set the target browser and URL. Run `pnpm test:playground-tufte` to check input rules, writing tools, and toolbar layouts across widths.
