# Maintainer guide

**What this is.** How `@exponentialcms/vue` is built, tested, documented and released, and how to extend it.
**When to use it.** Before a pull request, and before every release.

Quick example, the full local check CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts     the public API, nothing else
  context.ts   QueryClient, EXPONENTIAL_CLIENT, createExponential, provideExponential, useExponentialClient
  query.ts     useExponentialQuery: watcher on a JSON key, sequence numbers, AbortController per run
  richtext.ts  richTextNodes (tree -> VNodes with h()) and ExpRichText
  image.ts     ExpImage on imageAttributes() of the client
test/          node:test, server rendering with vue/server-renderer, hand-released fake clients
contract/      the composable against a real site
examples/      runnable examples; _mock/ holds the mock site and shared content
scripts/       build, tests, CommonJS check, docs and examples tooling
docs/          these pages; api-reference.md is generated
```

Design rules:

- **Render functions only.** No `.vue` files: no SFC compiler in the build, and Nuxt can register the components as
  they are.
- **No HTML strings.** Rich text is built with `h()` from the parsed tree; never `innerHTML`.
- **Peers, not dependencies.** `vue`, the client and richtext are peers, so an app has one copy of each.
- **The composable owns its signal.** Every run gets its own `AbortController`; only the latest run writes refs.
- **No caching.** Caching belongs to the app or framework; the composable exposes `cacheTags`.

## Build and checks

| Script | Does |
|---|---|
| `npm run build` | ESM and CommonJS builds into `dist/` |
| `npm run typecheck`, `npm run lint`, `npm test` | types, ESLint, unit tests |
| `npm run check:cjs` | the CommonJS build loads and exports the same names |
| `npm run test:contract` | against `EXPONENTIAL_CONTRACT_URL` (a test site, never production) |
| `npm run docs:api` | regenerates `docs/api-reference.md` from TSDoc |
| `npm run docs:check` | fails on a stale reference or an export without an example (or with a broken example fence); type-checks every TypeScript block of README, docs and example READMEs against the build (Vue SFC blocks are counted, not compiled) |
| `npm run examples` | compiles and runs every example against the mock |

`docs:check` and `examples` resolve the package by its own name to `dist/`: build first. On a shared host, run
builds niced and one at a time.

## CI

`.github/workflows/ci.yml` runs on Node 20, 22 and 24 for every push to `main` and every pull request: lint,
typecheck, test, build, check:cjs, docs:check, examples, pack --dry-run. A separate live workflow runs against a real
site (maintained by the SDK lead).

## Documentation rules

- Every export has a TSDoc summary and a ` ```ts ` `@example`; `docs/api-reference.md` is generated, never edited.
- Every page opens with **What this is / When to use it** and a quick example; terms follow [glossary.md](glossary.md).
- Short TypeScript blocks may use the ambient names of `scripts/doc-globals.d.ts` (`client`, `app`, `url`, `props`,
  `Page`); `scripts/doc-shims.d.ts` declares `*.vue` imports.
- A new feature gets: TSDoc with an example, a row in [configuration.md](configuration.md), a section in its deep
  page, an example in `examples/`, a CHANGELOG line.

## Adding things

**A prop of a component.** Add it to `props` with a type and a default, pass it on in the render function, test it
with `renderToString`, document it in [configuration.md](configuration.md) and the deep page.

**A rich text element.** New node types come from `@exponentialcms/richtext` first (its tree). Then add a `case` in
`inline()` or `blocks()` of `src/richtext.ts`; TypeScript's exhaustive `switch` shows where. Document it in the table
of [rich-text.md](rich-text.md).

**A new datatype or field.** Nothing to do here: the composable is schema-agnostic. A datatype that needs its own
component (a map for `ezgmaplocation`) is a new component in `src/`, built on the value type of
`@exponentialcms/datatypes`.

**An option of the composable.** Add it to `ExponentialQueryOptions` with TSDoc; keep the default behavior; test the
order of answers with a hand-released fake client.

## Regenerating from the schema

This package has no generated code. Apps generate their types with `@exponentialcms/codegen`; when the site's
`schemaHash` changes, regenerate there. The background page's tables follow the server documentation.

## Release checklist

A published version is permanent, on npm and as a git tag: never move, delete or re-publish one.

1. Pick the version by [upgrading.md](upgrading.md); check existing tags (`git tag -l 'v*' --sort=version:refname`)
   and npm versions first.
2. Raise `version` in `package.json` and date the CHANGELOG heading, in one commit.
3. Raise the peer ranges if the release needs newer client or richtext features.
4. Full check on a clean checkout; CI green on `main`.
5. `npm pack` and inspect the file list.
6. A maintainer tags `v<version>`, publishes, and creates the GitHub release.
7. Update `@exponentialcms/nuxt` to the new version in its own release.
