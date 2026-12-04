# 08: With the query builder

**Shows:** a document and variables built by `nodeQuery()` of `@exponentialcms/query`, run by
`useExponentialQuery()`.

```bash
npm run build && npm run examples -- 08
```

The builder puts every value into variables, so a value from a route or a visitor can never change the query text.
Pass `q.variables` as they are, or a getter that builds a new query when its inputs change:
`useExponentialQuery(() => build(props.alias).document, ...)` is **not** supported (the document is fixed); build the
document once and vary the variables.
