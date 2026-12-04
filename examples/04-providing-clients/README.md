# 04: Providing clients

**Shows:** `createExponential()`, `provideExponential()` for a subtree, `useExponentialClient()`, the injection key
`EXPONENTIAL_CLIENT`, `QueryClient`, and the error when no client is provided.

```bash
npm run build && npm run examples -- 04
```

The nearest provided client wins: the app's plugin provides one for everything, a component's
`provideExponential(...)` overrides it for its descendants. Typical uses: a section in another siteaccess, a part of
the page that signs in as the visitor (`client.with({ auth: bearerToken(token) })`), a second site.
