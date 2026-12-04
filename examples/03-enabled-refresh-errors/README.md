# 03: enabled, refresh and errors

**Shows:** the `enabled` option (a getter or ref), `devtoolsLabel`, `refresh()`, `ready()`, the `error` ref holding
the client's `ExponentialError`.

```bash
npm run build && npm run examples -- 03
```

- While `enabled` is false nothing is sent, `refresh()` resolves at once, and turning it false aborts the request on
  its way.
- `error` is set to the error of the latest request and cleared when the next one starts. `data` keeps the last good
  answer, so a page can show stale content with an error notice.
- Decide by `error.kind`, `instanceof` or `codes`, never by the message. See [docs/errors-and-retries.md](../../docs/errors-and-retries.md).

`devtoolsLabel` names the component in `@exponentialcms/devtools`: the composable passes it as `meta.component` of
each request, which client middleware sees and the server never does.
