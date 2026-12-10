# Tasks

All test data is synthetic: placeholder tokens such as `A`, `R` and `fakeJwt()`, and `user@example.com`.

## 1. Session types and classes

- [x] 1.1 Create `src/session.ts` with the `PadoSession` interface (`getTokens`, `setTokens`, `clear`, optional `autoRefresh`, optional `onTokensRefreshed`), `TokenSession` (constructor `{ accessToken?, refrereshToken?, autoRefresh?, onTokensRefreshed? }`, partial `setTokens`, `clear`, `autoRefresh` default `true`) and `AnonymousSession` (`getTokens` returns `{}`, `setTokens` and `clear` do nothing, `autoRefresh = false`). Use only web-standard APIs and type-only imports with `.ts` extensions. Export `TokenSession`, `AnonymousSession` and `type PadoSession` from `src/index.ts`. Verify with `bun run typecheck`.
- [x] 1.2 Add `test/session.test.ts` covering the session-auth scenarios "Partial update", "Clear" (`TokenSession`) and "Writes ignored" (`AnonymousSession`), plus `autoRefresh` defaults. Verify with `bun test test/session.test.ts`.

## 2. Client wiring (session-auth, client-configuration)

- [x] 2.1 In `src/PadoClient.ts`, remove `extends PadoTokens`, `autoRefresh` and `onTokensRefreshed` from `PadoClientOptions`, and add `session?: PadoSession`. Replace the private `accessToken` / `refreshToken` fields with a private `_session` (default `new AnonymousSession()`), a `get session()` getter and `setSession(session)`. Remove `setTokens` / `getTokens` / `clearTokens` from the client. Make `tokenPayload`, `currentUserId`, `socketUrl()`, `buildHeaders` (Bearer and Cookie) read `this.session.getTokens()`. Update the class JSDoc example. Verify with `bun run typecheck` (only test errors may remain).
- [x] 2.2 Rework refresh as in design D5: pull out a pure `extractTokens(res, body): PadoTokens`. Add a private `updateTokensFor(session, call?)` that sends `POST /auth/update-tokens` with that session's refresh cookie, calls `session.setTokens(...)`, then calls `session.onTokensRefreshed?.(session.getTokens())`. Key the shared in-flight refresh by session. Gate auto-refresh on `session.autoRefresh !== false` and a held refresh token. Make `auth.updateTokens()` delegate with `this.session`. Verify with `bun run typecheck`.
- [x] 2.3 Update `test/helpers.ts` (add a `tokens(...)` helper or similar that returns `{ session: new TokenSession(...) }`). Migrate every `mockClient({ accessToken/refreshToken/autoRefresh/onTokensRefreshed })` call in `test/PadoClient.test.ts`, `test/endpoints.test.ts` and `test/extended-endpoints.test.ts`. Assertions on `client.getTokens()` become `client.session.getTokens()` or checks on the session instance. Update `test/browser.test.ts` to pass `session: new TokenSession({ refreshToken: "R" })`. Verify with `bun test` (all existing scenarios pass).
- [x] 2.4 Add tests for the new session-auth and client-configuration scenarios: "Custom session object", "Anonymous request", "Anonymous 401", "No options" (default session), "Anonymous to authorized", "Authorized to anonymous", "Switch during refresh" (routing handler with a deferred refresh reply), "Anonymous identity", "Anonymous socket URL" and "No refresh token" (no Cookie header). Verify with `bun test`.
- [x] 2.5 In `test/types.check.ts`, add `@ts-expect-error` for `new PadoClient({ accessToken: "A" })` ("Token options removed"). Add checks that a plain object literal satisfies `PadoSession` and that `client.session` is not assignable. Verify with `bun run typecheck`.

## 3. Login, registration and logout (account-auth)

- [x] 3.1 Add `AuthSessionResult = AuthSessionResponse & { tokens: PadoTokens }` to `src/types/users.ts` (type-only import of `PadoTokens`). Make `startSession` return `{ ...body, tokens: extractTokens(res, body) }` without touching the session or calling any callback. Make `auth.login` / `auth.register` resolve to `AuthSessionResult`. Make `auth.logout` call `this.session.clear()` on success. Update their JSDoc to point to `client.setSession(new TokenSession(res.tokens))`. Verify with `bun run typecheck`.
- [x] 3.2 Rewrite the login/registration/logout tests in `test/extended-endpoints.test.ts` for the account-auth scenarios: "Login result" (includes `tokens`), "Login on anonymous client", "Server token format", "Tokens in body", "Snake-case token wins", "Refresh token in cookie", "No tokens in response", "Active session untouched", "Session built from result", "Failed login", "Successful logout" (same session object, cleared) and "Failed logout". In `test/types.check.ts`, check that `AuthSessionResult["tokens"]` is `PadoTokens` and that `access_token` is still raw. Verify with `bun run typecheck && bun test`.

## 4. Documentation

- [x] 4.1 Update `README.md`: the quick-start example (`new PadoClient({ session: new TokenSession({...}) })`), and the options table (drop `accessToken` / `refreshToken` / `autoRefresh` / `onTokensRefreshed`, add `session`). Replace the "Tokens" section with a "Sessions" section covering `TokenSession` options, `AnonymousSession`, `client.session` / `setSession`, and the anonymous login → `setSession` flow. Update the `auth` rows of the API table (login returns `AuthSessionResult`, no longer stores tokens; logout clears the session). Add a 0.0.1 migration note with before/after snippets. Use placeholder data only. Verify by reading the rendered sections and checking with `grep -n "setTokens\|accessToken," README.md` that no stale client-level usage remains.
- [x] 4.2 Update `AGENTS.md`: add `session.ts` to the structure tree, adjust the `session-auth` / `account-auth` rows of the spec table ("sessions (`TokenSession`, `AnonymousSession`, `setSession`)"), and update the Known gaps line about login storing tokens. Verify with `grep -n "session.ts" AGENTS.md`.

## 5. Integration

- [x] 5.1 Run `bun run typecheck && bun test` and `openspec validate pluggable-auth-sessions --strict`. All must pass. Confirm with `grep -rn "node:\|Bun\." src/` that `src/` has no `node:*` / `Bun.*` usage, and confirm with `git status` that `.env` and `pado.ts` are not staged.

## Workflow follow-up

- Archive the change (`/openspec-archive-change`) after review so the main `session-auth`, `account-auth` and `client-configuration` specs are synced.
- Separately, the `session-auth` spec's Purpose ("No login flow exists…") is stale. Edit it directly in `openspec/specs/session-auth/spec.md` when archiving.
