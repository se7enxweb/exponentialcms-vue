# Rich text (deep dive)

**What this is.** How `ExpRichText` and `richTextNodes()` turn Exponential's stored rich text (`ezxmltext`) into Vue
elements, element by element, with every renderer you can plug in. **When to use it.** Rendering body text, intros,
any `RichText` field.

Quick example:

```vue
<script setup lang="ts">
import { h } from 'vue';
import { RouterLink } from 'vue-router';
import { ExpRichText, type RichTextLinkProps } from '@exponentialcms/vue';

defineProps<{ xml: string | null }>();
const resolveLink = (l: { nodeId?: number }) => (l.nodeId ? `/node/${l.nodeId}` : undefined);
const link = (p: RichTextLinkProps, children: unknown[]) => h(RouterLink, { to: p.href }, () => children);
</script>

<template>
  <ExpRichText :xml="xml" tag="div" :heading-offset="1" :resolve-link="resolveLink" :link="link" />
</template>
```

Ask for the XML: `body { xml }`. The `html` field of `RichText` is not used.

## Output, element by element

| Tree node (from `parseRichText`) | Default output |
|---|---|
| paragraph | `<p>`; an alignment `left`, `right`, `center` or `justify` becomes `class="text-<align>"` |
| heading (`<header>`) | `<h1>`..`<h6>` at its level plus `headingOffset`, kept within 1..6; `id` from its anchor |
| list | `<ul>` or `<ol>` with `<li>` holding blocks |
| table | `<table>`, `<caption>` when there is one, `<tbody>`, `<tr>`, `<th>`/`<td>` with `colspan`/`rowspan` |
| literal | `<pre>` with the text |
| strong / emphasis | `<strong>` / `<em>` |
| line break | `<br>` |
| anchor | `<a id="...">` (nothing without a name) |
| link | `<a href>` with a safe address; `target="_blank"` with `rel="noopener noreferrer"`; `title`; no safe address: the text alone |
| embed (block or inline) | nothing, unless `embed` renders it |
| custom tag | `<div data-custom="name">` (block) or `<span data-custom="name">` (inline) with its content, unless `custom` renders it |

Everything is a VNode built with `h()`; text from the XML is always a text node.

## Links

1. `resolveLink(attributes)` runs first, when given. Its result: a string is the address; `null` means "no link,
   just the text"; `undefined` means "look further".
   Then `links`, when given (the field `links` of `RichText` in GraphQL, Exponential 6.0.15 and later:
   `body { xml links { urlId nodeId objectId href anchor } }`): the entry that names the link by `urlId`, `nodeId`,
   `objectId` or a remote id gives the address the site itself links to; `href: null` (the reader may not read the
   content) means "no link". Otherwise the stored `href`.
2. A stored `anchor` is appended as `#anchor` when the address has no `#` yet.
3. The address must pass `safeHref()`: `http:`, `https:`, `mailto:`, `tel:`, a path or `#anchor`. Otherwise the
   children render without a link.
4. `link(props, children)` renders it when given (your router link), else an `<a>`.

| `LinkAttributes` field | From the stored link |
|---|---|
| `href` | `href` |
| `nodeId`, `objectId`, `urlId` | `node_id`, `object_id`, `url_id` |
| `nodeRemoteId`, `objectRemoteId` | remote ids |
| `anchor`, `target`, `title`, `className` | as stored |

## Embeds and custom tags

`embed(attributes, inline)` receives `objectId`, `nodeId`, `view`, `size`, `align`, `className` and every raw
attribute. A common pattern renders an `ExpImage` of the embedded object, fetched by a child component:

```ts
import { defineComponent, h } from 'vue';
import { ExpImage, useExponentialQuery } from '@exponentialcms/vue';
import type { ImageValueLike } from '@exponentialcms/client';

export const EmbeddedImage = defineComponent({
  props: { objectId: { type: Number, required: true } },
  setup(p) {
    const q = useExponentialQuery<{ content: { image?: ImageValueLike | null } | null }>(
      'query ($id: Int) { content(id: $id) { ... on image { image { alt variations(aliases: ["i480"]) { alias url width height } } } } }',
      () => ({ id: p.objectId }),
    );
    return () => h(ExpImage, { image: q.data.value?.content?.image ?? null, alias: 'i480' });
  },
});
// :embed="(e, inline) => e.objectId ? h(EmbeddedImage, { objectId: e.objectId }) : null"
```

`custom(name, attributes, children, inline)` renders custom tags (fact boxes, quotes, videos). The attributes are
editor input: check them before binding them to `href`, `src` or styles.

## richTextNodes() in render functions

```ts
import { computed, defineComponent, h } from 'vue';
import { parseRichText } from '@exponentialcms/richtext';
import { richTextNodes } from '@exponentialcms/vue';

export const Body = defineComponent({
  props: { xml: { type: String, default: null } },
  setup(p) {
    const tree = computed(() => parseRichText(p.xml)); // parsed once per change of xml
    return () => h('div', { class: 'prose' }, richTextNodes(tree.value, { headingOffset: 1 }));
  },
});
```

## Limits

- Parsing limits (size, nesting) are those of `@exponentialcms/richtext`; a document past them parses to what was
  read.
- No `lang` or `dir` is set; wrap the component.
- Table header rows are `<th>` cells inside `<tbody>` (no `<thead>`), as the tree has no header section.
