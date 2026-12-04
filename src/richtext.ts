/**
 * ExpRichText: a rich text of Exponential as Vue VNodes, built from the tree of @exponentialcms/richtext with h(). No
 * HTML string is inserted anywhere: text is text, and addresses keep a safe scheme only (safeHref).
 */

import { defineComponent, h, Fragment, type PropType, type VNode, type VNodeChild } from 'vue';
import { parseRichText, safeHref, type Block, type EmbedAttributes, type Inline, type LinkAttributes, type RichTextDocument } from '@exponentialcms/richtext';

/** The props of a link element of yours (RouterLink, NuxtLink): href is already safe. */
export interface RichTextLinkProps {
  href: string;
  target?: string;
  title?: string;
}

export interface RichTextRenderers {
  /** The address of a link into the site (url_id, node_id, object_id); undefined: its href; null: no link. */
  resolveLink?: (attributes: LinkAttributes) => string | null | undefined;
  /** A link of yours (e.g. h(RouterLink, { to: props.href }, () => children)); default: <a>. */
  link?: (props: RichTextLinkProps, children: VNodeChild[]) => VNodeChild;
  /** An embedded object (an image, a video); default: nothing. */
  embed?: (attributes: EmbedAttributes, inline: boolean) => VNodeChild;
  /** A custom tag; default: <div data-custom> or <span data-custom> with its content. */
  custom?: (name: string, attributes: Record<string, string>, children: VNodeChild[], inline: boolean) => VNodeChild;
  /** Added to every heading level (the page has its own h1), at most h6. */
  headingOffset?: number;
}

/** The elements the tag prop may wrap the blocks in. */
const WRAPPERS = new Set(['div', 'article', 'section', 'main', 'aside', 'span']);
const ALIGN = /^(left|right|center|justify)$/;

function inline(nodes: Inline[], r: RichTextRenderers): VNodeChild[] {
  return nodes.map((node): VNodeChild => {
    switch (node.type) {
      case 'text':
        return node.value;
      case 'strong':
        return h('strong', inline(node.children, r));
      case 'emphasis':
        return h('em', inline(node.children, r));
      case 'break':
        return h('br');
      case 'anchor':
        return node.name ? h('a', { id: node.name }) : null;
      case 'link': {
        const children = inline(node.children, r);
        const resolved = r.resolveLink ? r.resolveLink(node.attributes) : undefined;
        const raw = resolved === undefined ? (node.attributes.href ?? null) : resolved;
        const href = safeHref(raw && node.attributes.anchor && !raw.includes('#') ? `${raw}#${node.attributes.anchor}` : raw);
        if (href === null) {
          return h(Fragment, children);
        }
        const props: RichTextLinkProps = { href };
        if (node.attributes.target === '_blank') props.target = '_blank';
        if (node.attributes.title) props.title = node.attributes.title;
        if (r.link) {
          return r.link(props, children);
        }
        return h('a', { href, target: props.target, rel: props.target ? 'noopener noreferrer' : undefined, title: props.title }, children);
      }
      case 'embed':
        return r.embed?.(node.attributes, true) ?? null;
      case 'custom': {
        const children = inline(node.children, r);
        return r.custom ? r.custom(node.name, node.attributes, children, true) : h('span', { 'data-custom': node.name }, children);
      }
    }
  });
}

function blocks(nodes: Block[], r: RichTextRenderers): VNodeChild[] {
  return nodes.map((node): VNodeChild => {
    switch (node.type) {
      case 'paragraph':
        return h('p', node.align && ALIGN.test(node.align) ? { class: `text-${node.align}` } : null, inline(node.children, r));
      case 'heading': {
        const offset = typeof r.headingOffset === 'number' && Number.isFinite(r.headingOffset) ? Math.trunc(r.headingOffset) : 0;
        const level = Math.min(6, Math.max(1, node.level + offset));
        return h(`h${level}`, { id: node.anchor }, inline(node.children, r));
      }
      case 'list':
        return h(node.ordered ? 'ol' : 'ul', node.items.map((item) => h('li', blocks(item, r))));
      case 'table':
        return h('table', [
          node.caption ? h('caption', node.caption) : null,
          h('tbody', node.rows.map((row) =>
            h('tr', row.map((cell) => h(cell.header ? 'th' : 'td', { colspan: cell.colspan, rowspan: cell.rowspan }, blocks(cell.children, r)))),
          )),
        ]);
      case 'literal':
        return h('pre', node.value);
      case 'embed':
        return r.embed?.(node.attributes, false) ?? null;
      case 'custom': {
        const children = blocks(node.children, r);
        return r.custom ? r.custom(node.name, node.attributes, children, false) : h('div', { 'data-custom': node.name }, children);
      }
    }
  });
}

/**
 * The VNodes of a rich text, for a render function of your own.
 *
 *   render() { return h('article', richTextNodes(parseRichText(this.xml), { resolveLink })); }
 */
export function richTextNodes(document: RichTextDocument, renderers: RichTextRenderers = {}): VNodeChild[] {
  return blocks(document.children, renderers);
}

/**
 * A rich text as Vue elements.
 *
 *   <ExpRichText :xml="node.body.xml" :resolve-link="(l) => (l.nodeId ? `/node/${l.nodeId}` : undefined)" />
 *
 * Give `xml` (the field xml of RichText) or `document` (a tree of parseRichText()); `tag` (div, article, section, main, aside or span) wraps the blocks in an
 * element (default: none, a fragment).
 */
export const ExpRichText = defineComponent({
  name: 'ExpRichText',
  props: {
    xml: { type: String as PropType<string | null>, default: null },
    document: { type: Object as PropType<RichTextDocument | null>, default: null },
    tag: { type: String as PropType<string | null>, default: null },
    resolveLink: { type: Function as PropType<RichTextRenderers['resolveLink']>, default: undefined },
    link: { type: Function as PropType<RichTextRenderers['link']>, default: undefined },
    embed: { type: Function as PropType<RichTextRenderers['embed']>, default: undefined },
    custom: { type: Function as PropType<RichTextRenderers['custom']>, default: undefined },
    headingOffset: { type: Number, default: 0 },
  },
  setup(props) {
    return (): VNode => {
      const document = props.document ?? parseRichText(props.xml);
      const renderers: RichTextRenderers = { headingOffset: props.headingOffset };
      if (props.resolveLink) renderers.resolveLink = props.resolveLink;
      if (props.link) renderers.link = props.link;
      if (props.embed) renderers.embed = props.embed;
      if (props.custom) renderers.custom = props.custom;
      const children = richTextNodes(document, renderers);
      return props.tag && WRAPPERS.has(props.tag) ? h(props.tag, children) : h(Fragment, children);
    };
  },
});
