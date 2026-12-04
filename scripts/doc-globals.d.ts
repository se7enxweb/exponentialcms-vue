// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with this file). Each stands for something your own application has.
import type { ExponentialClient, ImageValueLike } from '@exponentialcms/client';
import type { App } from 'vue';

declare global {
  /** A client of your site, as `createClient({ url, siteaccess })` makes it. */
  const client: ExponentialClient;
  /** Your Vue application, as `createApp(App)` makes it. */
  const app: App;
  /** The address of your site, `https://www.example.com`. */
  const url: string;
  /** The props of the component whose setup() the block is part of. */
  const props: { id: number; alias: string; path: string };
  /** A page type of your own, as your generated types or interfaces describe it. */
  interface Page {
    name: string;
    body: { xml: string | null };
    image: ImageValueLike | null;
  }
}

export {};
