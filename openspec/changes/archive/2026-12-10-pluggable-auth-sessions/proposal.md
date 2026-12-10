# Proposal

## Why

`PadoClient` takes `accessToken` / `refreshToken` directly and keeps them as hidden client state. That makes "no session" an implicit case, not a clear choice. It also means `auth.login()` / `auth.register()` quietly change the client they run on. Consumers want two kinds of client: an anonymous one for public endpoints (login, registration, OAuth URLs, app metadata), and an authorized one built only when credentials exist. They want to switch between the two explicitly.

## What Changes

- Add a `PadoSession` interface. It is the object a client reads its tokens from, writes refreshed tokens to, and clears on logout.
- Add two implementations:
  - `TokenSession`: holds an access and a refresh token. Options: `accessToken`, `refreshToken`, `autoRefresh` (default `true`), `onTokensRefreshed`. It also exposes `getTokens()` / `setTokens()` / `clear()`.
  - `AnonymousSession`: holds no tokens and ignores writes. Requests made with it carry no `Authorization` header and no refresh cookie, and it never auto-refreshes.
- `PadoClient` takes `session?: PadoSession` and uses `new AnonymousSession()` when none is given. It exposes the current session as `client.session` and lets you swap it with `client.setSession(session)`.
- **BREAKING**: remove `accessToken`, `refreshToken`, `autoRefresh` and `onTokensRefreshed` from `PadoClientOptions`, and `setTokens()` / `getTokens()` from `PadoClient`. They now live on `TokenSession`. `baseUrl`, the identity headers, `headers`, `fetch` and `sendCookieHeader` stay on the client.
- **BREAKING**: `auth.login()` / `auth.register()` no longer store tokens anywhere and no longer call `onTokensRefreshed`. They resolve to the response body plus a client-derived `tokens: PadoTokens` field. That field holds the access token from the body and the refresh token from the body or the `Set-Cookie`. The consumer then builds the session: `client.setSession(new TokenSession(res.tokens))`.
- `auth.updateTokens()` and auto-refresh on 401 read and write the active session. `onTokensRefreshed` is called on the session.
- `auth.logout()` calls `session.clear()` after a successful response. It does not replace the session.
- `tokenPayload`, `currentUserId` and `socketUrl()` stay on the client and read the active session's access token.

## Capabilities

### New Capabilities

None. Sessions are part of `session-auth`.

### Modified Capabilities

- `session-auth`: token storage moves from the client into a pluggable `PadoSession`. Adds `TokenSession`, `AnonymousSession`, the default anonymous session and `setSession`. Bearer auth, refresh, auto-refresh, identity and the socket URL now read from or write to the active session.
- `account-auth`: login and registration return the tokens instead of storing them. Logout clears the active session.
- `client-configuration`: the refresh-token cookie comes from the active session. The package entry point also exports `TokenSession` and `AnonymousSession`.

## Impact

- Code: `src/PadoClient.ts` (options, constructor, token fields, `buildHeaders`, `send`, `refreshTokens`, `startSession`, `auth.*`). New `src/session.ts`. `src/index.ts` exports. `src/types/users.ts` (`AuthSessionResult`).
- Tests: `test/helpers.ts` (`mockClient` options), `test/PadoClient.test.ts`, `test/extended-endpoints.test.ts`, `test/endpoints.test.ts`, `test/browser.test.ts`, `test/types.check.ts`. Every `mockClient({ accessToken, … })` call becomes `mockClient({ session: new TokenSession({ … }) })`.
- Docs: README (options table, Tokens section, login example, migration note) and AGENTS.md (structure, known gaps).
- Consumers: breaking for anyone passing tokens to the constructor or relying on login to store tokens. The package is `0.0.1`, so there is no deprecation shim.
