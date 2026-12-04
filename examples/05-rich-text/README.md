# 05: Rich text

**Shows:** `ExpRichText` with every prop, `richTextNodes()`, `RichTextRenderers`, `RichTextLinkProps`.

```bash
npm run build && npm run examples -- 05
```

- Every element is built with `h()`: no HTML string from the server is inserted, so `v-html` is never needed.
- Links keep a safe scheme only (`http`, `https`, `mailto`, `tel`, a path or an anchor); anything else becomes plain
  text.
- `tag` wraps the blocks in `div`, `article`, `section`, `main`, `aside` or `span`; any other value is ignored and
  the blocks render as a fragment.
- Heading levels are shifted by `headingOffset` and kept between `h1` and `h6`.

Element by element: [docs/rich-text.md](../../docs/rich-text.md).
