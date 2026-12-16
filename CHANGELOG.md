# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-09)

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Updated: README to the common structure of the packages (install with peers, quick start, API reference,
  configuration tables of the composable and both components, errors, runtime compatibility that names only what CI
  runs, security, related packages); Exponential 6.0.15 or later (main) is the version it needs.
- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
- Added: `ExpRichText` and `richTextNodes()` take `links`, the field `links` of `RichText` in GraphQL (Exponential
  6.0.15 and later): a link `resolveLink` does not resolve gets the address the server resolved with the reader's
  rights (`hrefFromLinks` of `@exponentialcms/richtext`), so URL-table, node and object links work without a
  resolver of yours.

- Added: `useExponentialQuery(document, variables, { devtoolsLabel })` sends the label as `meta.component` of each
  request (next to `requestOptions.meta`), so `@exponentialcms/devtools` shows cache tags, schema hash and request id
  per component; it is never sent to the server. Default: none.
- Updated: documentation: a guide per topic, deep dives on queries, rich text, images and providing clients, an API
  reference generated from TSDoc with an example for every export, and 8 runnable examples against a mock site; CI
  type-checks every TypeScript block of the documentation and runs the examples.
- Added: `createExponential()`, `provideExponential()`, `useExponentialClient()` and `EXPONENTIAL_CLIENT`: the client
  of the app through Vue's provide and inject.
- Added: `useExponentialQuery()`: data, error, pending and cache tags as refs, sent again when reactive variables
  change, the request before aborted and stale answers dropped.
- Added: `ExpRichText` and `richTextNodes()`: rich text as VNodes from the parsed tree, with link, embed and custom
  tag renderers, no HTML string inserted.
- Added: `ExpImage`: an image alias with width, height and a srcset, safe addresses only.
- Added: A contract test of the composable against a real site (`npm run test:contract` with
  `EXPONENTIAL_CONTRACT_URL`).
