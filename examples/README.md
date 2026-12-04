# Examples

**What this is.** Runnable programs covering every export of `@exponentialcms/vue`. Each renders with
`vue/server-renderer` or runs the composable in an `effectScope()`, against the mock site in
[`_mock/site.ts`](_mock/site.ts), and asserts its results. CI runs them on every push. **When to use it.** Copy the
closest one.

Quick example:

```bash
npm ci && npm run build && npm run examples
```

| # | Example | Shows |
|---|---|---|
| 01 | [plugin-and-ssr](01-plugin-and-ssr/) | `createExponential`, `useExponentialQuery` + `ready()` in async `setup()`, `ExpImage`, `ExpRichText`, `renderToString` |
| 02 | [reactive-variables](02-reactive-variables/) | getter variables, aborts, dropped late answers, no duplicate sends, `effectScope` |
| 03 | [enabled-refresh-errors](03-enabled-refresh-errors/) | `enabled`, `devtoolsLabel`, `refresh()`, the `error` ref |
| 04 | [providing-clients](04-providing-clients/) | `provideExponential`, `useExponentialClient`, `EXPONENTIAL_CLIENT`, `QueryClient`, the missing-client error |
| 05 | [rich-text](05-rich-text/) | every `ExpRichText` prop, `richTextNodes`, `RichTextRenderers`, `RichTextLinkProps`, unsafe links |
| 06 | [images](06-images/) | every `ExpImage` prop, refusals |
| 07 | [ssr-cache-tags](07-ssr-cache-tags/) | `cacheTags` of every query of a page into a CDN tag header |
| 08 | [query-builder](08-query-builder/) | documents from `@exponentialcms/query` |

Run one: `npm run examples -- 05`. Each example's README says how to point it at a real site.
