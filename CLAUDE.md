# solid-labels

pnpm monorepo (`packageManager` pins the pnpm version). Node 24 in CI. Targets Solid 2.0 (`solid-js@^2.0.0`, `@solidjs/web@^2.0.0`). Solid 1.x users stay on `solid-labels@0.17`.

## Packages

- `packages/core` (`solid-labels`): the compile-time functions (`$signal`, `$memo`, `$effect` and the rest) and the `solid:` JSX namespace.
  - `src/index.ts`: the type declarations users reference with `/// <reference types="solid-labels" />`. No runtime code.
  - `compiler/`: the compiler, exported as `solid-labels/compiler` (`compile(id, source, options)`). Parses with oxc, rewrites with magic-string. Read `compiler/CLAUDE.md` before editing it.
- `packages/unplugin` (`unplugin-solid-labels`): Vite, Rollup, webpack, esbuild and Bun adapters over the compiler.
- `examples/`: `ctf` (Vite) and `bun`. Not published.
- `website/`: the docs site and REPL (Vite, Solid 2, prerendered to static files). Pages are in `website/content/*.md`, routes and sidebar order in `website/src/routes.json`.
- `docs/roadmaps/`: past roadmaps. `solid2-compiler` is finished; its `CLAUDE.md` rules about the `1.0` branch no longer apply.

## Build and test

`unplugin`, the examples and the website import the built `dist` of `solid-labels`. Build it first, and again after every change to it:

```bash
pnpm -r --filter "./packages/*" build
pnpm -C packages/core test
pnpm -C packages/core typecheck
pnpm -C packages/unplugin test
```

- Snapshot output in `packages/core/test/__snapshots__` is the contract. A pull request that changes a snapshot says why.
- `fuzz.test.ts`, `oracle.test.ts` and the `arbitraries` tests generate programs. They are slow on a loaded machine; the timeout is 30s.
- Website: `pnpm -C website dev`, `pnpm -C website build` (Vite build, then `scripts/prerender.mjs`), `pnpm -C website preview` to serve `dist/client`. Check hydration and the REPL against the built files, not only the dev server.

## Lint and format

- `pnpm run lint` (oxlint, builds packages first) and `pnpm run format:check` (oxfmt) run in CI.
- Run them on the files you changed and fix only what you added.
- TypeScript style: for-of loops instead of callback Array methods, function declarations whose names start with a verb.

## Website

- Deployed on Cloudflare Pages from `main`. Static files only: no server, no functions.
- The design follows Banig (`~/Documents/GitHub/banig`): tokens as CSS custom properties, Bricolage Grotesque and Martian Mono, tiles on a gray ground, no borders or shadows. A raw hex value in a stylesheet is a bug.
- `/repl` needs cross-origin isolation (COOP and COEP headers) because the Solid JSX compiler runs as wasm on shared memory. Keep the headers in the host config and in `vite.config.ts` in step.
- Write docs as if the current branch is published. Sentence case for titles, buttons and nav.

## Pull requests and releases

- Branch from `main` and target `main`. Open pull requests as drafts; CI skips drafts.
- The repo is public, so CI runs on GitHub Actions.
- Add a changeset (`pnpm changeset`) for any change users see in `packages/`: `patch` for fixes, `minor` for new features. Skip it for tests, docs, the website, CI and examples.
- Pushes to `main` open or update the "Version Packages" pull request. Merging it publishes to npm through trusted publishing.
