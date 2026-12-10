# Design

## Context

Today `PadoClient` keeps the tokens in its own private fields: `accessToken` / `refreshToken` (`src/PadoClient.ts:214-224`). Five places read them: `buildHeaders` (Bearer and Cookie), `send` (the auto-refresh gate), `tokenPayload` / `socketUrl`, `storeTokensFrom` (refresh and login write path) and `clearTokens` (logout). `autoRefresh` and `onTokensRefreshed` are client options. Login and registration go through `startSession`, which stores tokens and fires `onTokensRefreshed`. For motivation, see proposal.md. For the required behavior, see the delta specs.

## Goals / Non-Goals

**Goals:**
- One place that owns token state: the session. The client only reads from it and writes to it.
- An anonymous client is the default and needs no configuration.
- Every token-handling path keeps working: Bearer header, refresh cookie, 401 auto-refresh with a shared in-flight refresh, `update-tokens`, logout, JWT identity, socket URL.

**Non-Goals:**
- Type-level separation of anonymous and authorized clients (no `PadoClient<S>`). Which endpoints need authentication has not been confirmed. An endpoint that needs a token still fails at runtime with the server's 401. `users.me()` keeps its local throw.
- Persistence adapters (localStorage, secure storage). Consumers can write their own `PadoSession`.
- Refresh logic inside the session. The HTTP call stays in the client.

## Decisions

### D1: `PadoSession` is a passive token store and the client does the HTTP

```ts
export interface PadoSession {
  getTokens(): PadoTokens;
  setTokens(tokens: PadoTokens): void;   // partial: undefined keeps current
  clear(): void;
  readonly autoRefresh?: boolean;        // undefined ⇒ true
  onTokensRefreshed?(tokens: PadoTokens): void;
}
```

The refresh request needs the client's `baseUrl`, identity headers, `fetch` and cookie policy, so `auth.updateTokens()` keeps making it. Afterwards it calls `session.setTokens(...)` and then `session.onTokensRefreshed?.(session.getTokens())`.

*Alternative:* let the session do the refresh itself (`session.refresh(client)`). Rejected: it tangles the session with the transport, and a custom session would have to reimplement refresh.

### D2: Naming

The user picked the `PadoSession` family: `PadoSession` (interface), `TokenSession` and `AnonymousSession` (classes), and `session` (client option and property). The `Auth*Provider` names were rejected because they would clash with the existing `client.auth` namespace.

### D3: `TokenSession` holds the options that used to be on the client

`new TokenSession({ accessToken?, refreshToken?, autoRefresh?, onTokensRefreshed? })`. `onTokensRefreshed` is stored as a constructor callback and exposed through the interface method, so `TokenSession` implements it as `onTokensRefreshed(t) { this.opts.onTokensRefreshed?.(t) }`.

`AnonymousSession` has `autoRefresh = false`. Its `getTokens` returns `{}` (a fresh object on every call), and `setTokens` / `clear` do nothing. Because it never holds a refresh token, the auto-refresh gate already excludes it. The explicit `false` is there for anyone reading the code.

`sendCookieHeader` stays a **client** option. It describes the runtime transport, not the session.

Both classes go in a new `src/session.ts`, which uses only web-standard APIs and has no imports apart from types. `PadoTokens` stays in `src/types/misc.ts`.

### D4: Login and registration return tokens and never store them

`startSession` keeps the existing extraction logic: `access_token`, then `accessToken`, then body `refreshToken`, then `Set-Cookie`. It moves into a pure helper, `extractTokens(res, body): PadoTokens`, that both login and refresh use. Login resolves to `AuthSessionResult = AuthSessionResponse & { tokens: PadoTokens }`.

`tokens` is a field the client adds. It is camelCase on purpose, because the API never sends it. This does not conflict with the api-typings raw-field rule, which covers fields from the server. The user chose to build the session by hand (`client.setSession(new TokenSession(res.tokens))`) rather than have it swapped in automatically.

*Alternative:* return `{ body, tokens }`. Rejected: it adds nesting to the common case, `const { user, tokens } = await login()`.

In browsers the refresh cookie is HttpOnly, so `tokens.refreshToken` is `undefined`. The browser still holds the cookie and sends it with `credentials: "include"`. The README already covers this.

### D5: Refresh is tied to the session that started it

`refreshing` changes from `Promise<void> | undefined` to a record holding the session and the promise. A 401 handler captures `const session = this.session` before it calls `refreshTokens(session)`. It joins the in-flight refresh only when that refresh belongs to the same session. Otherwise it starts a new one. `updateTokens` reads the refresh token from that captured session and writes the result back to it. The retry calls `send` again, which builds headers from the session active at that moment.

The private `updateTokensFor(session, call)` takes the session explicitly. Public `auth.updateTokens()` calls it with `this.session`.

### D6: `client.session` is a getter and `setSession` is a method

The session is held in a private field, exposed with a read-only getter `session`, and replaced by `setSession(s)`. A plain public field could be reassigned too, but the method makes the switch explicit and keeps the field `readonly` from the outside. That matches the `readonly` namespace style.

### D7: Test helper

`mockClient(options)` keeps its signature. Callers move from `{ accessToken }` to `{ session: new TokenSession({ accessToken }) }`. A tiny helper, `tokens(access?, refresh?, extra?)`, keeps the test edits short. No other changes to the test helper.

## Risks / Trade-offs

- [Breaking API for anyone already using 0.0.1] → README migration note with before/after snippets. The version stays `0.0.1`, so bumping it is left to the user at release time.
- [The `tokens` field could clash if the server ever adds `tokens` to the login body] → Unlikely. The client-derived value is spread last, so it wins, and the README documents it.
- [A custom `PadoSession` whose `getTokens()` is slow or impure] → The interface is synchronous, and its JSDoc says it is called on every request.
- [Forgetting to switch sessions after login, which leaves the client anonymous] → The README login example shows `setSession`, and the `auth.login` JSDoc points to it.

## Migration Plan

Before:

```ts
const pado = new PadoClient({ accessToken, refreshToken, onTokensRefreshed: save });
```

After:

```ts
const pado = new PadoClient({
  session: new TokenSession({ accessToken, refreshToken, onTokensRefreshed: save }),
});

// public / login flow
const anon = new PadoClient();
const { tokens } = await anon.auth.login({ email, password });
anon.setSession(new TokenSession({ ...tokens, onTokensRefreshed: save }));
```

Calls to `pado.setTokens` / `pado.getTokens` become `pado.session.setTokens` / `pado.session.getTokens`. There is nothing to roll back beyond reverting the commit.
