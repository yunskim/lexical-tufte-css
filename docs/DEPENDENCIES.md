# Dependency baseline

Checked against npm registry on 2026-10-16.

- lexical and direct @lexical packages: 0.52.0, exact versions.
- @lexical/react peer requirements: React/React DOM >=18.x, TypeScript >=5.2, Yjs >=13.5.37.
- React/React DOM 19.2.0, TypeScript 6.0.2 and Yjs 13.6.27 are pinned compatible baselines, not claims of latest releases.
- Tufte CSS: 1.9.0; upstream source commit is in PLAN.ko.md.
- pnpm 11.25.0; Node >=22.

Run `pnpm install --frozen-lockfile`, then `pnpm check`. CI is intentionally omitted.

## P1 prototype additions

- Vite 8.3.7 in both examples, parse5 8.1.1 in the document parser, @types/react and @types/react-dom 19.2.2.
- Playwright 1.55.1 and html-validate 10.17.1 are the local regression tools. Set `CHROMIUM_PATH` to the Brave executable for local browser verification.
- The workspace scopes its overrides to `@lexical/headless@0.52.0` → happy-dom 21.0.4, happy-dom 21.0.4 → ws 8.23.0 and html-validate 10.17.1 → glob 14.0.9. Review each override when its parent changes. The Lexical server comparison and publication HTML conformance tests cover the two major-version overrides.
- `pnpm check` now also executes the headless regression tests. `pnpm test:browser` builds first, then checks actual browser interaction.
