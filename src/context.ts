/**
 * The client of a Vue app: given once with app.use(createExponential(client)) or provideExponential(client), read by
 * the composables of every component below.
 */

import { inject, provide, type App, type InjectionKey } from 'vue';
import type { ExponentialClient } from '@exponentialcms/client';

/** What the composables use of a client: execute() (the answer with its cache tags). */
export type QueryClient = Pick<ExponentialClient, 'execute'>;

/** The injection key of the client (for a test or a Nuxt plugin that provides it itself). */
export const EXPONENTIAL_CLIENT: InjectionKey<QueryClient> = Symbol('exponential-client');

/**
 * A Vue plugin that gives the client to the whole app.
 *
 *   import { createClient } from '@exponentialcms/client';
 *   import { createExponential } from '@exponentialcms/vue';
 *   createApp(App).use(createExponential(createClient({ url: 'https://www.example.com' }))).mount('#app');
 *
 * In the browser, use an anonymous client (or one that signs in as the visitor): an API key in a bundle is public.
 */
export function createExponential(client: QueryClient): { install(app: App): void } {
  return {
    install(app: App) {
      app.provide(EXPONENTIAL_CLIENT, client);
    },
  };
}

/**
 * Gives the client to the components below the one whose setup() calls it (another site, another siteaccess).
 *
 *   setup() { provideExponential(client.with({ siteaccess: 'eng' })); }
 */
export function provideExponential(client: QueryClient): void {
  provide(EXPONENTIAL_CLIENT, client);
}

/**
 * The client given by createExponential() or provideExponential(); throws when there is none.
 *
 *   const client = useExponentialClient();
 */
export function useExponentialClient(): QueryClient {
  const client = inject(EXPONENTIAL_CLIENT, null);
  if (!client) {
    throw new Error('No Exponential client: install createExponential(client) or call provideExponential(client) in a parent');
  }
  return client;
}
