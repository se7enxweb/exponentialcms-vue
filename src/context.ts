/**
 * The client of a Vue app: given once with app.use(createExponential(client)) or provideExponential(client), read by
 * the composables of every component below.
 */

import { inject, provide, type App, type InjectionKey } from 'vue';
import type { ExponentialClient } from '@exponentialcms/client';

/**
 * What the composables use of a client: only `execute()` (the answer with its cache tags). An
 * `ExponentialClient` of `@exponentialcms/client` fits; so does a stand-in of your own in a test.
 *
 * @example
 * ```ts
 * import type { QueryClient } from '@exponentialcms/vue';
 *
 * // a client that answers every query from memory, for a unit test
 * const fake = {
 *   execute: async () => ({ data: { node: { name: 'Home' } }, cacheTags: ['ez-all'] }),
 * } as unknown as QueryClient;
 * ```
 */
export type QueryClient = Pick<ExponentialClient, 'execute'>;

/**
 * The injection key of the client. `createExponential()` and `provideExponential()` provide under it and
 * `useExponentialClient()` injects it. Use it directly in a test or a framework plugin that provides the client itself.
 *
 * @example
 * ```ts
 * import { createSSRApp, h } from 'vue';
 * import { EXPONENTIAL_CLIENT } from '@exponentialcms/vue';
 *
 * const root = createSSRApp({ render: () => h('p', 'page') });
 * root.provide(EXPONENTIAL_CLIENT, client);
 * ```
 */
export const EXPONENTIAL_CLIENT: InjectionKey<QueryClient> = Symbol('exponential-client');

/**
 * A Vue plugin that gives the client to the whole app (`app.use(createExponential(client))`). In the browser use
 * an anonymous client, or one that signs in as the visitor: an API key in a bundle is public.
 *
 * @param client - The client (an `ExponentialClient`, or anything with its `execute()`).
 * @returns A plugin object with `install(app)`.
 *
 * @example
 * ```ts
 * import { createApp, h } from 'vue';
 * import { createClient } from '@exponentialcms/client';
 * import { createExponential } from '@exponentialcms/vue';
 *
 * const site = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
 * createApp({ render: () => h('main') }).use(createExponential(site)).mount('#app');
 * ```
 */
export function createExponential(client: QueryClient): { install(app: App): void } {
  return {
    install(app: App) {
      app.provide(EXPONENTIAL_CLIENT, client);
    },
  };
}

/**
 * Gives a client to the components below the one whose `setup()` calls it: another siteaccess, another site, or a
 * client that signs in as the visitor. Must be called inside `setup()`.
 *
 * @param client - The client for the subtree.
 *
 * @example
 * ```ts
 * import { defineComponent, h } from 'vue';
 * import { provideExponential } from '@exponentialcms/vue';
 *
 * export const GermanSection = defineComponent({
 *   setup(_props, { slots }) {
 *     provideExponential(client.with({ siteaccess: 'ger' }));
 *     return () => h('section', slots['default']?.());
 *   },
 * });
 * ```
 */
export function provideExponential(client: QueryClient): void {
  provide(EXPONENTIAL_CLIENT, client);
}

/**
 * The client given by `createExponential()` or `provideExponential()`, the nearest one above. Call it inside
 * `setup()`.
 *
 * @throws Error ("No Exponential client ...") when no client is provided above.
 *
 * @example
 * ```ts
 * import { defineComponent, h, ref } from 'vue';
 * import { useExponentialClient } from '@exponentialcms/vue';
 *
 * export const SiteName = defineComponent({
 *   setup() {
 *     const name = ref('');
 *     const site = useExponentialClient();
 *     void site.execute<{ siteaccess: { name: string } }>('{ siteaccess { name } }').then((r) => (name.value = r.data.siteaccess.name));
 *     return () => h('span', name.value);
 *   },
 * });
 * ```
 */
export function useExponentialClient(): QueryClient {
  const client = inject(EXPONENTIAL_CLIENT, null);
  if (!client) {
    throw new Error('No Exponential client: install createExponential(client) or call provideExponential(client) in a parent');
  }
  return client;
}
