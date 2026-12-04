# Images (deep dive)

**What this is.** How `ExpImage` renders an Exponential image field as a responsive `<img>`, and what it refuses.
**When to use it.** Any `ezimage` field.

Quick example:

```vue
<script setup lang="ts">
import { ExpImage } from '@exponentialcms/vue';
defineProps<{ node: Page }>();
</script>

<template>
  <ExpImage :image="node.image" alias="i1200" :src-set-aliases="['i480', 'i1200']" sizes="(min-width: 60em) 50vw, 100vw" />
</template>
```

## The query

Image aliases are sizes the site makes from the original. Ask for every alias you use:

```graphql
image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
```

## What it renders

`ExpImage` passes the value to `imageAttributes()` of `@exponentialcms/client` and renders an `<img>` with:

| Attribute | From |
|---|---|
| `src` | the URL of `alias` |
| `alt` | the image's `alt`; when empty or missing, the `alt` prop; else `""` (decorative) |
| `width`, `height` | of `alias`, when positive integers |
| `srcset` | each of `srcSetAliases` with a safe URL and a positive integer width: `url 480w, url 1200w` |
| `sizes` | the `sizes` prop, only when there is a `srcset` |
| `loading` | the `loading` prop (`lazy`) |
| `decoding` | always `async` |

It renders **nothing** (a comment node) when:

- `image` is `null`, or has no variation named `alias` (not asked for in the query);
- the URL is not `http:`, `https:` or a path of the site (`javascript:`, `data:`, `//other-host` are refused).

## Patterns

- **Above the fold**: `loading="eager"` for the main image, so the browser does not wait for layout.
- **Art direction** (another crop on mobile): `ExpImage` renders one `<img>`; build a `<picture>` yourself with
  `imageAttributes()` per source.
- **Placeholders**: `ExpImage` renders nothing for a missing image; wrap it: `<ExpImage v-if="node.image" ... />` plus
  your fallback.
- **CDN rewriting**: rewrite the URLs in the value before passing it (`{ ...image, variations: image.variations.map(...) }`).
