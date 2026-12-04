# 06: Images

**Shows:** `ExpImage` with every prop: `image`, `alias`, `srcSetAliases`, `sizes`, `alt`, `loading`.

```bash
npm run build && npm run examples -- 06
```

Ask for the aliases in the query: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
The component renders nothing (an empty comment) when the alias is missing or its address is not `http(s)` or a site
path. Details: [docs/images.md](../../docs/images.md).
