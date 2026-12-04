# Changelog

## 1.0.0 (not released yet)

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
