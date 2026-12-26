# AGENTS.md

Guidance for coding agents working in this repo.

## Project overview

- **What**: unofficial, dependency-free, fully typed TypeScript client (`PadoClient`) for the Pado padel/tennis app backend at `https://api.pado.app` (Express server).
- **Coverage**: **117 endpoints**. No official docs exist. Shapes not seen live are typed after `pado.yaml`, an OpenAPI dump of the server (untracked, repo root; never commit it). Shapes neither seen live nor described there use placeholder types marked `TODO: response shape not confirmed`.
- **Runtime**: anywhere with `fetch`: Bun, Node 18+, browsers, React Native.
- **Repo**: `github.com/gebeto/node-pado`. The package name in `package.json` is `node-pado`, and the README brands it `node-pado`.
- **Distribution**: TypeScript source is shipped as-is. `package.json` has `"exports": {".": "./index.ts"}` and `"types": "index.ts"`. There is no build step.

## Specs: the source of truth for behavior

What the client does (endpoints, params, defaults, query formats, headers, auth, errors, types) is specified in `openspec/specs/<capability>/spec.md`. This file does not repeat it.

- **Before changing an endpoint or client behavior, read its spec.** Change behavior through an OpenSpec change (`/openspec-propose`), not by editing specs or code alone.
- If code and spec disagree, treat it as a bug in one of them and ask which one is right.
- `README.md` is the user-facing API reference and overlaps with the specs on purpose.

| Spec | Covers |
|---|---|
| `client-configuration` | Client options (`session`), identity headers, custom headers, pluggable `fetch`, refresh-token cookie vs. browser `credentials`, namespaced methods and argument order, distribution |
| `http-transport` | Query serialization, JSON bodies, response parsing, `PadoApiError`, `AbortSignal`, `request()` escape hatch |
| `query-encoding` | Comma-joined vs. repeated-key arrays, `arrayFormat` |
| `session-auth` | Sessions (`PadoSession`, `TokenSession`, `AnonymousSession`, `client.session` / `setSession`), token storage, Bearer auth, `auth.updateTokens`, auto-refresh on 401, `tokenPayload` / `currentUserId`, `socketUrl()` |
| `account-auth` | `auth.login` / `register` (return `tokens`, store nothing) / `logout` (clears the session) / `me` / `oauthUrl`, `sms.*`, `users.updateProfile` / `updateRatingScale` |
| `api-typings` | Exported types, raw field names, open unions, pagination, club union, placeholders, nullability, weekday casing, tournament types |
| `app-metadata` | `app.*`: soft update, news, remote config, currencies |
| `players` | `users.getById` / `me` / `list`, `coaches.list` |
| `player-search` | `users.search`, `users.list` text filters |
| `coaching` | `coaches.listAll` / `getById` / `getAvailability` / `getServicePricing`, club-scoped coach filters |
| `geo-locations` | `locations.*` |
| `clubs` | `clubs.list` / `getLocations`, `bookings.listForUser`, `wallets.get` |
| `club-catalog` | `clubs.listPaged` / `priceGrid` / `map` / `getFacilities` / external clubs, `internalClubs.*` |
| `club-reviews` | `reviews.*` |
| `court-booking` | `slots.*`, `bookings.listForClub` / `create` / `cancel` / `pricePreview` / `initiatePayment` / `listEquipment` |
| `events` | `typed()` feeds of `tournaments`, `openMatches`, `trainings`, `camps` and their known `type` values |
| `player-rating` | `questionnaire.*`, `users.getRatingGrades` / `updateRating` |
| `player-stats` | `tournaments.getStreaks` / `getUserStatistic` / `getUserPartners` / `getUserOpponents` |
| `tournament-play` | `tournaments.list` / `getById` / `getStats` / `getMatches` / `join` / `initiatePayment`, `communities.getTournaments` |
| `league-standings` | `championsLeague.*`, `teamLeague.*` |
| `communities` | `communities.typed` / `getById` / `getRaces` / `getPlayers` / `getNotificationSettings` |
| `notifications` | `notifications.list`, `chats.countUnread`, `users.registerDevice` / `unregisterDevice`, `liveActivities.*` |
| `assistant` | `assistant.*` |
| `analytics` | `analytics.*`, `internalAnalytics.*` |

## Tooling: use Bun

Default to Bun instead of Node.js:

- `bun <file>` instead of `node <file>` / `ts-node`
- `bun install` instead of npm/yarn/pnpm install, `bun run <script>` instead of `npm run`
- `bunx <pkg>` instead of `npx`
- `bun test` (`import { test, expect } from "bun:test"`) instead of jest/vitest
- `bun build` instead of webpack/esbuild/vite
- Bun loads `.env` automatically, so don't add dotenv
- Prefer `Bun.file` over `node:fs` readFile/writeFile, and `` Bun.$`cmd` `` over execa
- Bun API docs: `node_modules/bun-types/docs/**.mdx`

**The library code in `src/` must stay runtime-agnostic.** Use only web-standard APIs (`fetch`, `Response`, `Headers`, `URLSearchParams`, `TextDecoder`, `atob`). No `Bun.*` and no `node:*` imports. Bun-specific APIs are fine in tests and scripts only.

### Commands

| Command | Purpose |
|---|---|
| `bun install` | Install dev deps (`@types/bun`, `typescript`) |
| `bun run typecheck` | `tsc --noEmit` (strict) |
| `bun test` | Run tests |
| `bun pado.ts` | Local smoke script (untracked, see Security) |

## Structure

```text
.
├── index.ts                 # package entry: export * from "./src/index.ts"
├── src/
│   ├── index.ts             # public exports: PadoClient, sessions, PadoApiError, helpers, all types
│   ├── PadoClient.ts        # the client (options, active session, request pipeline, endpoint namespaces)
│   ├── session.ts           # PadoSession interface, TokenSession, AnonymousSession
│   ├── http.ts              # buildQuery, parseBody, PadoApiError, readRefreshTokenCookie, decodeJwt
│   └── types/
│       ├── index.ts         # barrel (`export type * from …`)
│       ├── common.ts        # OpenUnion, Paginated, PagedResult, PaginationMeta, Currency, Location, WorkingHours, RatingObj, ApiErrorBody, enums
│       ├── users.ts         # UserProfile, User, UserRecord, AuthSessionResponse, UserListItem, UserSummary, JwtPayload, ListUsersParams, RegisterDeviceBody
│       ├── clubs.ts         # Club = InternalClub | ExternalClub, Court, PriceSlot, ClubRules, ClubLocation, TournamentClub
│       ├── tournaments.ts   # TournamentBase, Tournament, TournamentPlayer, PaymentObj, Recurrence, RecurringTemplate
│       ├── communities.ts   # Community, CommunityDetails, CommunityPlayer, CommunityAdmin, CommunityRules, CommunityChat, CommunityRace
│       ├── misc.ts          # Coach, Camp, AppNews, Notification(s), Wallet, SoftUpdate, Assistant*, PushToStartTokenBody, PadoTokens, placeholders
│       ├── booking.ts       # slots, ClubBookingsResponse, PricePreviewBody, Equipment, payment placeholders
│       ├── leagues.ts       # Champions/Team League placeholders
│       ├── locations.ts     # /locations/* items, CountryStats
│       ├── analytics.ts     # AnalyticsParams, AnalyticsData, TopClubsResponse
│       └── rating.ts        # RatingGradeBand, Questionnaire*, QuestionnaireResult
├── test/
│   ├── helpers.ts           # mockClient (recording mock fetch), json(), q(), fakeJwt(), parseCall()
│   ├── PadoClient.test.ts   # client-configuration, http-transport, session-auth
│   ├── session.test.ts      # TokenSession / AnonymousSession
│   ├── endpoints.test.ts    # core endpoint namespaces
│   ├── extended-endpoints.test.ts # additional endpoints (account, booking, catalog, leagues, analytics, …)
│   ├── browser.test.ts      # browser mode (fresh module import with a global `document`)
│   └── types.check.ts       # type-level checks, compiled by `bun run typecheck`
├── openspec/                # OpenSpec: specs/ (current behavior) and changes/
├── tsconfig.json            # strict, lib ESNext+DOM+DOM.Iterable, bundler resolution, resolveJsonModule
├── README.md                # user-facing docs
├── AGENTS.md                # this file (CLAUDE.md imports it)
└── pado.ts                  # untracked local scratch script, not part of the library
```

Gitignored: `node_modules`, `*.zip`, `*.chlz`, `.env*`, `dist`, `out`. `pado.yaml` (OpenAPI dump of the server) is untracked; keep it that way.

## Code conventions

- Endpoints live in `readonly` namespace fields of `PadoClient`, as arrow functions. Signature: `(requiredArgs…, params = {}, call?: CallOptions)`.
- Requests go through the private `get` / `post` helpers or the public `request()`; don't call `fetch` directly.
- Add a JSDoc line to each method naming its HTTP endpoint, e.g. `/** \`GET /v2/users/:id\` — full user profile. */`.
- Inside `src/`, import with explicit `.ts` extensions (`allowImportingTsExtensions`) and use `import type` for types (`verbatimModuleSyntax`).
- The tsconfig is strict, with `noUncheckedIndexedAccess` and `noImplicitOverride`. Array or index access returns `T | undefined`, so handle it.
- Type rules (raw field names, open unions, nullability, placeholders) are in the `api-typings` spec. The short version: never camelCase API fields, and use `OpenUnion<…>` for server strings.

## API notes

Observations about the live API that the client does not act on:

- Responses carry an `x-min-app-version` header (e.g. `1.4.12`).
- Error bodies look like `{ statusCode, message: string | string[], error }`.
- Tokens are HS256 JWTs with payload `{ sub, email, role, iat, exp }`. Access tokens live about 1 year, refresh tokens about 1.6 years.
- The websocket (`wss://api.pado.app/socket.io/?transport=websocket&token=…`) has an undocumented message format, so there is no socket client.
- `/unified-clubs` without filters is about 5 MB (1,700+ clubs). Always pass `countryIds` / `cityIds`.
- Analytics endpoints answer `403` without an admin or club-owner role.

## Adding or extending an endpoint

1. Look the endpoint up in `pado.yaml` (OpenAPI dump, untracked) and, where possible, confirm the request and response against the live API (read-only, tokens from `.env`; see Security). Live observation wins where the two disagree.
2. Add or extend interfaces in the right `src/types/*.ts` file, following the `api-typings` spec. Export them through `src/types/index.ts` (barrel uses `export type *`).
3. Add a method to the matching namespace in `PadoClient.ts`, or create a new `readonly` namespace, following the code conventions above.
4. Add tests (see below), then run `bun run typecheck && bun test`.
5. Update README.md, and record the behavior in the matching spec through an OpenSpec change.

## Testing

- Unit tests cover every scenario in the OpenSpec specs. Keep it that way: a new spec scenario needs a new test.
  - `test/helpers.ts`: `mockClient(options, replies | handler)` (use `tokens({ accessToken, … }, options?)` for a `TokenSession`) builds a `PadoClient` whose `fetch` records each call. It answers from a queue of `Response`s, or from a routing handler, which is useful for concurrency. When the queue is empty it answers `200 {}`. `call(n)` returns method, path, sorted `query`, lower-cased `headers` and parsed `body`. `q({...})` builds sorted query entries to compare against. `fakeJwt({...})` builds an unsigned placeholder token.
  - `test/browser.test.ts`: the client detects a browser once, at module load. This test sets `globalThis.document` and imports `src/PadoClient.ts?browser=<ts>` to get a fresh module instance.
  - `test/types.check.ts` is never run. `tsc` compiles it, so every `@ts-expect-error` in it must stay an error.
- **Always**: mock `fetch` and use synthetic, placeholder data. Never commit real responses as fixtures (see Security).

## Security and privacy

- **Never commit** recorded API traffic, tokens, `.env`, `pado.yaml`, or `pado.ts`. `pado.ts` holds real hard-coded JWTs and is untracked; keep it that way. Real responses contain real JWTs, emails, phone numbers and names.
- For live runs, read tokens from `.env` (`PADO_ACCESS_TOKEN`, `PADO_REFRESH_TOKEN`). Bun loads it automatically.
- Use only placeholder data in docs, examples and fixtures: no real names, emails, user IDs or tokens.
- Use live calls sparingly and keep them read-only. This is an unofficial client for an undocumented API. Avoid the unfiltered `/unified-clubs`.

## Known gaps / TODO

- Placeholder types (neither seen live nor described in `pado.yaml`): `Booking` (the description's `BookingEntity` has no properties) and the `update-tokens` response. Some other responses outside the OpenAPI alignment are still marked `TODO: response shape not confirmed`, e.g. `TournamentDetails`, `TournamentMatch`, `CoachDetails`, club details and `UserSearchItem`.
- Types taken from `pado.yaml` but not seen live (only empty lists or nothing observed): open matches, trainings, community races, assistant conversations, partners / opponents, rating history, reviews, price preview, payments, league views, analytics, `auth.me`. Deeply nested leaves (single league matches, payment history, assistant cards) are open records.
- Request bodies for bookings, payments, tournament join and reviews follow `pado.yaml` and are exact (no extra keys); they are not confirmed live.
- Where `pado.yaml` contradicts live behavior, the client keeps the live behavior: `openMatches.typed` `communityIds` as a JSON string array, repeated-key coach arrays, optional `chat_id` on `/chats/count-unread`, `TournamentMatch[]` for tournament matches.
- Write endpoints (bookings, payments, reviews, profile, rating, questionnaire submit, consent, device unregistration) are tested with mock fetch only; never exercise them live.
- Login and registration are confirmed: `{ email, password }` → `{ access_token, user }`, refresh token only as an HttpOnly `Set-Cookie`. The client returns both as `tokens` and stores nothing; callers build a `TokenSession` from them. The success shape of `update-tokens` is still unverified (the client reads `access_token`, then `accessToken`).
- No socket.io client.
