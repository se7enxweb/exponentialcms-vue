# 01: The plugin and server rendering

**Shows:** `createExponential()`, `useExponentialQuery()` with `ready()` in an async `setup()`, `ExpImage`,
`ExpRichText`, rendered with `renderToString` of `vue/server-renderer`.

```bash
npm run build && npm run examples -- 01
```

- `app.use(createExponential(client))` gives the client to every component.
- `await page.ready()` in an async `setup()` makes the server wait for the answer. In the browser the same component
  must sit inside `<Suspense>`.
- Plain Vue SSR does not send the answer to the browser: the browser asks again when it hydrates. Nuxt
  (`@exponentialcms/nuxt`) avoids that second request; see [docs/rendering-ssr-ssg-edge.md](../../docs/rendering-ssr-ssg-edge.md).
