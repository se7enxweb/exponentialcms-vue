# Security

**What this is.** What `@exponentialcms/vue` does to keep a Vue app safe with CMS content, and what stays your job.
**When to use it.** Before going to production, and in reviews of components that render CMS content.

Quick example, rich text without `v-html`:

```vue
<script setup lang="ts">
import { ExpRichText } from '@exponentialcms/vue';
defineProps<{ xml: string | null }>();
</script>

<template>
  <!-- never: <div v-html="html" /> -->
  <ExpRichText :xml="xml" tag="div" />
</template>
```

## What the package does

| Risk | What the package does |
|---|---|
| HTML injection from rich text | `ExpRichText` builds every element with `h()` from the parsed tree; no HTML string is inserted; text nodes are text |
| `javascript:` and other unsafe link schemes | links pass `safeHref()` of `@exponentialcms/richtext` (http, https, mailto, tel, a path or an anchor); anything else renders as plain text |
| tabnabbing | a `target="_blank"` link gets `rel="noopener noreferrer"` |
| unsafe image addresses | `ExpImage` uses `imageAttributes()` of the client: `javascript:`, `data:` and `//other-host` render nothing |
| arbitrary wrapper elements | `ExpRichText`'s `tag` accepts only div, article, section, main, aside and span |
| values changing the query | the composable sends variables; it never pastes values into the document |
| stale data after navigation | a late answer never overwrites a newer one; unmounting aborts the request |

## What stays your job

- **Credentials.** Never ship a personal API key in a browser bundle (`VITE_*`, `NUXT_PUBLIC_*` are public). Use an
  anonymous client, a visitor's token or a public read key in the browser.
- **Your renderers.** `link`, `embed` and `custom` render what you return. `props.href` is already safe; anything
  else you take from `attributes` (an embed's `view`, a custom tag's attributes) is editor input: never bind it to
  `innerHTML`, `href` or `src` without checking it.
- **Your own `v-html`.** If you render the `html` field of `RichText` with `v-html`, you trust your editors fully;
  prefer `ExpRichText`.
- **Server rendering.** A page rendered with a visitor's token or a preview token must not be cached or tagged.
  Make a client per request for visitor credentials; never store one in module state.
- **Error details.** `error.value.message` may contain server text; show your own messages by `kind` and `codes`.

## Content Security Policy

The package injects no scripts or inline styles. Rich text alignments become classes (`text-left`, `text-center`
...), never `style` attributes, so a strict CSP (`style-src 'self'`) works.
