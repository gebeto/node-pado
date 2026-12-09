# Tasks

No `src/` changes. Each test asserts a scenario from this change's specs, using a mock `fetch` and placeholder data only.

## 1. Test harness

- [x] 1.1 Add helpers in `test/helpers.ts`. They create a `PadoClient` with a recording mock `fetch` that queues `Response`s, build an unsigned placeholder JWT (`{ sub: 42, email: "user@example.com", role, iat, exp }`), and parse a recorded call into method, path, sorted query entries, headers and JSON body. Verify with one smoke test in `test/PadoClient.test.ts` that passes under `bun test`.

## 2. Cross-cutting behavior

- [x] 2.1 Test every `client-configuration` scenario: base URL with and without a trailing slash, default and overridden identity headers, client-wide and per-request headers, injected fetch, the `Cookie` header and `sendCookieHeader: false`, and the package entry exports. Verify with `bun test`.
- [x] 2.2 Check the browser `credentials: "include"` scenario. Add `test/browser.test.ts`, which sets `globalThis.document` before a fresh dynamic import of the client. If Bun's module cache stops the fresh import, record in this task that the check was done by code review instead. Verify with `bun test`, or the written note.
- [x] 2.3 Test every `http-transport` scenario: query serialization, JSON body and `Content-Type`, JSON/empty/text response parsing, the `PadoApiError` fields and message with string and array messages, signal forwarding, and the `request()` escape hatch. Verify with `bun test`.
- [x] 2.4 Test every `session-auth` scenario: partial `setTokens`, Bearer header present and absent, `updateTokens` with tokens in the body, refresh token from a `Set-Cookie`, a 403 leaving tokens unchanged, 401 then refresh then retry, concurrent 401s doing a single refresh, a second 401 not refreshing again, `autoRefresh: false` and a missing refresh token, refresh failure propagating, `currentUserId` for a valid and a malformed JWT, and `socketUrl()`. Verify with `bun test`.

## 3. Endpoint behavior

- [x] 3.1 Test the `app-metadata` scenarios (soft update default lang, news defaults and filters, config key encoding, currencies) and verify with `bun test`.
- [x] 3.2 Test the `players` scenarios (`getById`, `me()` resolved and throwing synchronously with no request sent, `list` with no defaults, coaches `rating=0.0` and no rating) and verify with `bun test`.
- [x] 3.3 Test the `clubs` scenarios (comma-joined `cityIds`, locations, bookings path, wallet query) and verify with `bun test`.
- [x] 3.4 Test the `events` scenarios (tournament comma `communityIds`, open-match JSON-array `communityIds` and its absence, trainings with no defaults, camps default `type=all` and `isFeatured`) and verify with `bun test`.
- [x] 3.5 Test the `communities` scenarios (typed `entityTypes` joining, `getById` default and override `entityType`, races path, players defaults and `ratingType`, notification settings path) and verify with `bun test`.
- [x] 3.6 Test the `notifications` scenarios (inbox defaults, `countUnread` default type, `registerDevice` POST body, Live Activity token POST body) and verify with `bun test`.
- [x] 3.7 Test the `assistant` scenarios (default channel on all three endpoints, suggestions path, conversations `page=1&limit=10`) and verify with `bun test`.

## 4. Type model

- [x] 4.1 Add `test/types.check.ts` covering the `api-typings` scenarios. It checks that a `users.getById` result is typed `User`, that `user_status` exists and `userStatus` does not (`@ts-expect-error`), that an unknown `type` string compiles, that the pagination envelope has `meta.totalPages`, that narrowing on `club.type === "internal"` allows `clubName` and rejects `bookingUrl`, and that arbitrary objects are assignable to `OpenMatch`. Verify with `bun run typecheck`.

## 5. Docs and integration

- [x] 5.1 Update the Testing section of `AGENTS.md` and the Testing/Contributing sections of `README.md`. Describe the new capture-free tests and `test/types.check.ts`, and remove the references to `test/capture.ts`. Verify that no stale references remain with `grep -n "capture.ts" README.md AGENTS.md`.
- [x] 5.2 Run `bun run typecheck && bun test` and `openspec validate baseline-current-state --strict`. Verify both pass and that `git status` shows no changes under `src/`.

## Workflow follow-up

- Archive the change with `openspec archive baseline-current-state`. This promotes the eleven capability specs to `openspec/specs/`.
- Run `openspec list --specs` and confirm that all eleven capabilities appear with their Purpose filled in, with no `TBD` text.
