/**
 * useExponentialQuery(): a query whose answer is a set of refs, sent again when its reactive variables change. The
 * request before is aborted, and an answer that arrives after a newer request started is dropped, so the refs always
 * show the answer of the latest variables.
 */

import { getCurrentInstance, getCurrentScope, onScopeDispose, ref, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref, type ShallowRef } from 'vue';
import type { RequestOptions, TypedDocument } from '@exponentialcms/client';
import { useExponentialClient, type QueryClient } from './context.js';

export interface ExponentialQueryOptions {
  /** The client (default: the one of createExponential() or provideExponential()). */
  client?: QueryClient;
  /** false: no request until it turns true (a route parameter that is not there yet). Default true. */
  enabled?: MaybeRefOrGetter<boolean>;
  /** Options of each request (headers, operationName ...); the signal is the composable's own. */
  requestOptions?: Omit<RequestOptions, 'signal'>;
  /**
   * The component the devtools show this query under: sent as `meta.component` of each request (added to
   * `requestOptions.meta`), which only middleware sees, never the server. Default: none.
   * `useExponentialQuery(doc, vars, { devtoolsLabel: 'ArticleList' })`
   */
  devtoolsLabel?: string;
}

/** The options of each request: requestOptions, with the devtools label as meta.component. */
function requestOptionsOf(options: ExponentialQueryOptions): Omit<RequestOptions, 'signal'> {
  // meta is read structurally: a client from before RequestOptions.meta simply has none
  const base = options.requestOptions as (Omit<RequestOptions, 'signal'> & { meta?: Record<string, string> }) | undefined;
  const label = options.devtoolsLabel;
  const meta = label ? { ...base?.meta, component: label } : base?.meta;
  return { ...base, ...(meta ? { meta } : {}) };
}

export interface ExponentialQuery<TData> {
  /** The data of the latest answer (kept while the next one loads). */
  data: ShallowRef<TData | undefined>;
  /** The error of the latest request, or undefined. */
  error: ShallowRef<unknown>;
  /** A request is on its way. */
  pending: Ref<boolean>;
  /** The purge tags of the latest answer (ClientResult.cacheTags). */
  cacheTags: ShallowRef<string[]>;
  /** Sends the query again with the current variables (nothing while enabled is false). */
  refresh(): Promise<void>;
  /** Waits for the request on its way (none: resolves at once); for an await in setup() with SSR. */
  ready(): Promise<void>;
}

/**
 * Runs a query, and again whenever the variables (a ref, a reactive object or a getter) change.
 *
 *   const route = useRoute();
 *   const { data, pending, error } = useExponentialQuery<{ node: { name: string } }>(
 *     'query ($alias: String) { node(urlAlias: $alias) { name } }',
 *     () => ({ alias: String(route.params.path ?? '') }),
 *   );
 *
 * Values travel as GraphQL variables, never pasted into the document. Inside a component the request is aborted when
 * the component unmounts; outside one, call it in an effectScope() and stop the scope.
 */
export function useExponentialQuery<TData = unknown, TVariables extends Record<string, unknown> = Record<string, unknown>>(
  document: TypedDocument<TData, TVariables> | string,
  variables?: MaybeRefOrGetter<TVariables | undefined>,
  options: ExponentialQueryOptions = {},
): ExponentialQuery<TData> {
  const client = options.client ?? useExponentialClient();
  const data = shallowRef<TData | undefined>(undefined);
  const error = shallowRef<unknown>(undefined);
  const pending = ref(false);
  const cacheTags = shallowRef<string[]>([]);
  let controller: AbortController | null = null;
  let sequence = 0;
  let current: Promise<void> = Promise.resolve();
  const requestOptions = requestOptionsOf(options);

  const run = (vars: TVariables | undefined): Promise<void> => {
    controller?.abort();
    const own = new AbortController();
    controller = own;
    const id = ++sequence;
    pending.value = true;
    error.value = undefined;
    current = (async () => {
      try {
        const result = await client.execute<TData, TVariables>(document, vars, { ...requestOptions, signal: own.signal });
        if (id === sequence) {
          data.value = result.data;
          cacheTags.value = result.cacheTags;
        }
      } catch (failure) {
        if (id === sequence) {
          error.value = failure;
        }
      } finally {
        if (id === sequence) {
          pending.value = false;
          controller = null;
        }
      }
    })();
    return current;
  };

  // aborts the request on its way and drops its answer
  const stop = (): void => {
    sequence++;
    controller?.abort();
    controller = null;
    pending.value = false;
    current = Promise.resolve();
  };

  const enabled = (): boolean => (options.enabled === undefined ? true : Boolean(toValue(options.enabled)));
  // JSON of the variables: reading every property makes the watcher deep, and the same values are not sent twice
  const key = (): string => `${enabled() ? '1' : '0'}${JSON.stringify(toValue(variables) ?? null)}`;
  watch(key, () => {
    if (enabled()) {
      void run(toValue(variables));
    } else {
      stop();
    }
  }, { immediate: true });

  if (getCurrentInstance() || getCurrentScope()) {
    onScopeDispose(stop);
  }

  return {
    data,
    error,
    pending,
    cacheTags,
    refresh: () => (enabled() ? run(toValue(variables)) : Promise.resolve()),
    ready: () => current,
  };
}
