# AGENTS.md

Guidance for coding agents working in this repo.

## Project overview

- **What**: unofficial, dependency-free, fully typed TypeScript client (`PadoClient`) for the Pado padel/tennis app backend at `https://api.pado.app` (Express server).
- **Origin**: reverse-engineered from a Charles Proxy capture of the Pado **iOS app v2.0.6**. Covers **37 endpoints** from the capture, plus **71** from the web bundle (see below), 108 in total. No official docs exist.
- **Second source**: the pado.app web client's public JS bundle (`/_next/static/chunks/4971-b8a1dada3b9b275d.js`, read 2026-12-09). It lists the web API layer: endpoint paths, methods and query builders, but **no response types**. Endpoints taken only from it have placeholder response types until a capture confirms them.
- **Runtime**: anywhere with `fetch`: Bun, Node 18+, browsers, React Native.
- **Repo**: `github.com/gebeto/node-pado`. The package name in `package.json` is `node-pado`, and the README brands it `node-pado`.
- **Distribution**: TypeScript source is shipped as-is. `package.json` has `"exports": {".": "./index.ts"}` and `"types": "index.ts"`. There is no build step.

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
│   ├── index.ts             # public exports: PadoClient, PadoApiError, helpers, all types
│   ├── PadoClient.ts        # the client (options, tokens, request pipeline, endpoint namespaces)
│   ├── http.ts              # buildQuery, parseBody, PadoApiError, readRefreshTokenCookie, decodeJwt
│   └── types/
│       ├── index.ts         # barrel (`export type * from …`)
│       ├── common.ts        # OpenUnion, Paginated, PagedResult, PaginationMeta, Currency, Location, WorkingHours, RatingObj, ApiErrorBody, enums
│       ├── users.ts         # User, UserListItem, UserSummary, JwtPayload, ListUsersParams, RegisterDeviceBody
│       ├── clubs.ts         # Club = InternalClub | ExternalClub, Court, PriceSlot, ClubRules, ClubLocation, TournamentClub
│       ├── tournaments.ts   # TournamentBase, Tournament, TournamentPlayer, PaymentObj, Recurrence, RecurringTemplate
│       ├── communities.ts   # Community, CommunityDetails, CommunityPlayer, CommunityAdmin, CommunityRules, CommunityChat, CommunityRace
│       ├── misc.ts          # Coach, Camp, AppNews, Notification(s), Wallet, SoftUpdate, Assistant*, PushToStartTokenBody, PadoTokens, placeholders
│       ├── booking.ts       # slots, ClubBookingsResponse, PricePreviewBody, Equipment, payment placeholders (web bundle)
│       ├── leagues.ts       # Champions/Team League placeholders (web bundle)
│       ├── locations.ts     # /locations/* items, CountryStats (web bundle)
│       └── analytics.ts     # AnalyticsParams, AnalyticsData, TopClubsResponse (web bundle)
├── test/
│   ├── helpers.ts           # mockClient (recording mock fetch), json(), q(), fakeJwt(), parseCall()
│   ├── PadoClient.test.ts   # client-configuration, http-transport, session-auth
│   ├── endpoints.test.ts    # every endpoint namespace (iOS capture)
│   ├── web-endpoints.test.ts # endpoints from the web bundle
│   ├── browser.test.ts      # browser mode (fresh module import with a global `document`)
│   └── types.check.ts       # type-level checks, compiled by `bun run typecheck`
├── openspec/                # OpenSpec: specs/ (current behavior) and changes/
├── tsconfig.json            # strict, lib ESNext+DOM+DOM.Iterable, bundler resolution, resolveJsonModule
├── README.md                # user-facing docs
├── AGENTS.md                # this file (CLAUDE.md imports it)
└── pado.ts                  # untracked local scratch script, not part of the library
```

Gitignored: `node_modules`, `*.zip`, `*.chlz`, `.env*`, `dist`, `out`.

## Architecture

### PadoClient (`src/PadoClient.ts`)

- The constructor takes `PadoClientOptions`:

  | Option | Default |
  |---|---|
  | `accessToken` | — |
  | `refreshToken` | — |
  | `baseUrl` | `https://api.pado.app` |
  | `appVersion` | `2.0.6` |
  | `locale` | `en` |
  | `userType` | `ios` |
  | `headers` | — |
  | `fetch` | `FetchLike = (input: string, init: RequestInit) => Promise<Response>` |
  | `autoRefresh` | `true` |
  | `sendCookieHeader` | `true` outside browsers, `false` in browsers |
  | `onTokensRefreshed` | — |

- Endpoints are **namespaced `readonly` object fields made of arrow functions**: `auth, app, users, coaches, clubs, bookings, tournaments, openMatches, trainings, camps, communities, wallets, notifications, chats, assistant, liveActivities`.
- Method signature convention: `(requiredArgs…, params = {}, call?: CallOptions) => Promise<T>`. `CallOptions = { signal?: AbortSignal }` always comes last.
- Request pipeline: private `get`/`post` → public `request<T>(method, path, { query, body, headers, signal, skipAuth })` → private `send()`.
- `send()`:
  - builds the URL with `buildQuery`;
  - on `401` (if `autoRefresh` and there is a refresh token), calls `refreshTokens()` and retries **once**. `refreshTokens()` shares one in-flight promise between concurrent callers;
  - on any other non-OK status, throws `PadoApiError(status, body, response, method, url)`.
- `auth.updateTokens()` sends `skipAuth: true` (no Bearer token), reads `accessToken` from the response body and `refreshToken` from the body or `Set-Cookie`, then stores the tokens and calls `onTokensRefreshed`.
- Helpers:
  - `setTokens`, `getTokens`
  - `tokenPayload` (unverified JWT decode)
  - `currentUserId` (JWT `sub`)
  - `users.me()`
  - `socketUrl()` → `wss://…/socket.io/?transport=websocket&token=…`
- Default headers (these mimic the iOS app):
  - `Accept: application/json`
  - `app-version`, `app-locale`, `user-type`
  - `Authorization: Bearer <access>`
  - `Cookie: refreshToken=<refresh>` outside browsers only. Browsers forbid setting `Cookie`, so the client uses `credentials: "include"` there instead.
  - `Content-Type: application/json` when there is a body or the call is `skipAuth`.

### http.ts

- `buildQuery(query)` drops `undefined`/`null` values and joins arrays with commas.
- `parseBody(res)` returns JSON if the body parses, `undefined` if it is empty, and the raw text otherwise.
- `decodeJwt` uses `atob` + `TextDecoder` and works in any runtime.

### Type conventions

- Enum-like fields use `OpenUnion<"a" | "b">` (= `T | (string & {})`). This keeps autocomplete for known values and still accepts new values from the server. Don't use closed unions for server-provided strings, except discriminators such as `Club.type`.
- **Keep field names exactly as the API sends them.** The API is inconsistent on purpose: `photo_link` vs `photoLink`, `user_status`, `logo_link`, `club_info`. Never camelCase them.
- Nullability and optional `?` come from what the real responses showed. A field that was `null` in every sample is typed by its likely type plus `| null`, not as plain `null`.
- Shapes that were only ever seen as empty arrays are `Record<string, unknown>` aliases with a `/** TODO … */` comment.
- Paginated endpoints return `Paginated<T> = { items: T[]; meta: { page, limit, totalItems, totalPages } }`. Notifications add `unreadCount`.
- Inside `src/`, import with explicit `.ts` extensions (`allowImportingTsExtensions`) and use `import type` for types (`verbatimModuleSyntax`).
- The tsconfig is strict, with `noUncheckedIndexedAccess` and `noImplicitOverride`. Array or index access returns `T | undefined`, so handle it.
- Add a JSDoc line to each method naming its HTTP endpoint, e.g. `/** \`GET /v2/users/:id\` — full user profile. */`.

## API reference

| Namespace | Method | HTTP | Returns |
|---|---|---|---|
| `auth` | `updateTokens()` | `POST /auth/update-tokens` | `UpdateTokensResponse` |
| | `login(body)` | `POST /v2/auth/login` (no Bearer, stores returned tokens) | `AuthSessionResponse` (guess) |
| | `register(body)` | `POST /v2/auth/registration` (same token handling) | `AuthSessionResponse` (guess) |
| | `logout()` | `POST /auth/logout` (clears stored tokens on success) | `void` |
| | `me()` | `GET /v2/auth/me` | `User` |
| | `oauthUrl(provider, { state? })` | URL of `/auth/google` or `/auth/apple` (`state=web`); no request | `string` |
| `sms` | `initiateVerification({ phone? })` | `POST /sms/initiate-verification` | `void` |
| | `checkVerificationCode(code)` | `POST /sms/check-verification-code` | `void` |
| `app` | `getSoftUpdate({lang?})` | `GET /soft-update` | `SoftUpdate` |
| | `getNews({page?,limit?,countryId?,cityId?})` | `GET /app-news` | `Paginated<AppNews>` |
| | `getConfig(key)` | `GET /app-config/:key` | `AppConfigValue<T>` |
| | `getPublicVisibilityMinCommunitySize()` | `GET /app-config/public-visibility-min-community-size` | `AppConfigValue<number>` |
| | `getCurrencies()` | `GET /settings/currencies` | `Currency[]` |
| `users` | `getById(id)` / `me()` | `GET /v2/users/:id` | `User` |
| | `list({ countryId?, cityId?, country?, city?, search?, page?, limit? })` | `GET /v2/users` | `UserListItem[]` |
| | `search(query, { tournamentId?, page?, limit? })` | `GET /v2/users/search` | `UserSearchResponse` |
| | `updateProfile(body)` | `PUT /v2/users` | `User` |
| | `updateRatingScale(scale)` | `PUT /users/rating-scale` | `unknown` |
| | `registerDevice({token})` | `POST /users/device` (FCM token, empty response) | `void` |
| `coaches` | `list({ countryId?, cityId?, rating?, limit?, sorting?, clubIds?, internalClubIds?, levels?, languages?, page? })` | `GET /v2/coaches` | `Coach[]` |
| | `listAll({ country?, city?, rating?, levels?, languages?, page?, limit? })` | `GET /coaches` | `Coach[]` |
| | `getById(id)` | `GET /coaches/:id` | `CoachDetails` |
| | `getAvailability({ from, to, internalClubId?, coachId?, onlyAvailable? })` | `GET /coaches/availability` | `CoachAvailability[]` |
| | `getServicePricing(id)` | `GET /coaches/:id/service-pricing` | `CoachServicePricing[]` |
| `locations` | `countries({ available? })` | `GET /locations/countries` | `LocationCountryItem[]` |
| | `countryStats(countryId)` | `GET /locations/countries/:id/stats` | `CountryStats` |
| | `cities({ countryId, available? })` | `GET /locations/cities` | `LocationCityItem[]` |
| | `states(params?)` | `GET /locations/states` | `LocationStateItem[]` |
| `clubs` | `list({countryIds?,cityIds?})` | `GET /unified-clubs` | `Club[]` |
| | `getLocations()` | `GET /v2/unified-clubs/locations` | `ClubLocation[]` |
| | `listPaged({ countries?, cities?, countryIds?, cityIds?, courtType?, lang?, page?, limit? })` | `GET /v2/unified-clubs` (repeated-key arrays) | `PagedResult<Club>` |
| | `priceGrid({ …same as listPaged })` | `GET /unified-clubs/price-grid` | `PagedResult<PriceGridItem>` |
| | `map({ …same filters, no paging defaults })` | `GET /unified-clubs/map` | `ClubMapItem[]` |
| | `getFacilities()` | `GET /unified-clubs/facilities` | `ClubFacility[]` |
| | `listExternal({ lang? })` | `GET /clubs` | `ExternalClubDetails[]` |
| | `getExternalById(id, { lang? })` | `GET /clubs/:id` | `ExternalClubDetails` |
| `internalClubs` | `list(params)` | `GET /internal-clubs` | `InternalClubDetails[]` |
| | `getById(id)` | `GET /internal-clubs/:id` | `InternalClubDetails` |
| | `getSports(id)` | `GET /internal-clubs/:id/sports` | `InternalClubSport[]` |
| | `getMarketingConsent(id)` | `GET /internal-clubs/:id/marketing-consent` | `MarketingConsent` |
| | `setMarketingConsent(id, granted)` | `PATCH /internal-clubs/:id/marketing-consent` | `void` |
| `reviews` | `list(compositeId, { page?, limit? })` | `GET /unified-clubs/:compositeId/reviews` | `ClubReview[]` |
| | `create(compositeId, body)` | `POST /unified-clubs/:compositeId/reviews` | `ClubReview` |
| | `update(reviewId, body)` | `PUT /unified-clubs/reviews/:id` | `ClubReview` |
| | `delete(reviewId)` | `DELETE /unified-clubs/reviews/:id` | `void` |
| `bookings` | `listForUser(userId)` | `GET /bookings/:userId/bookings` | `Booking[]` |
| | `listForClub({ clubId, from, to })` | `GET /v2/bookings` | `ClubBookingsResponse` (`{ bookings }`) |
| | `create(body)` | `POST /bookings` | `Booking` |
| | `cancel(bookingId)` | `PATCH /bookings/:id/cancel` | `void` |
| | `pricePreview(body)` | `POST /bookings/price-preview` | `PricePreview` |
| | `initiatePayment(body)` | `POST /bookings/initiate-payment` | `PaymentInitiation` |
| | `listEquipment({ internalClubId, courtId?, sports?, startTime?, endTime? })` | `GET /bookings/equipments` | `Equipment[]` |
| `slots` | `available({ clubIds?, date?, duration?, timeFrom?, timeTo?, courtType?, enrollment?, country?, city? })` | `GET /slots/available` | `AvailableSlot[]` |
| | `availableV2({ dateFrom, dateTo, clubIds?, duration?, courtType?, enrollment?, sport?, countryId?, cityId? })` | `GET /v2/slots/available` | `AvailableSlot[]` |
| `tournaments` | `typed({type,userId?,communityIds?})` | `GET /v3/tournament/typed` | `Tournament[]` |
| | `list({ dateFrom?, dateTo?, ratingFrom?, ratingTo?, format?, enrollment?, privacy?, is_created_by_me?, is_show_filled_out?, city?, country?, compositeClubId?, communityIds?, status?, limit? })` | `GET /v2/tournament` | `TournamentListItem[]` |
| | `getById(id)` | `GET /v2/tournament/:id` | `TournamentDetails` |
| | `getStats(id, { gender? })` | `GET /tournament/:id/stats` | `TournamentStats` |
| | `getMatches(id)` | `GET /tournament/:id/matches` | `TournamentMatch[]` |
| | `join(body)` | `POST /tournament/add-player-with-position` | `unknown` |
| | `initiatePayment(body)` | `POST /tournament/initiate-payment` | `PaymentInitiation` |
| `championsLeague` | `getStandings(id)` / `getMatches(id)` / `getPlacements(id)` | `GET /champions-league/:id/{standings,matches,placements}` | `LeagueStanding[]` / `LeagueMatch[]` / `LeaguePlacement[]` |
| | `getSchedule(tournamentIds)` | `GET /champions-league/schedule` (repeated `tournamentIds`) | `LeagueScheduleEntry[]` |
| `teamLeague` | `getSquads(id)` / `getStandings(id)` / `getEncounters(id)` / `getPlacements(id)` | `GET /team-league/:id/{squads,standings,encounters,placements}` | `TeamLeagueSquad[]` / `LeagueStanding[]` / `TeamLeagueEncounter[]` / `LeaguePlacement[]` |
| `openMatches` | `typed({type,userId?,communityIds?,limit?})` | `GET /open-match/typed` | `OpenMatch[]` |
| `trainings` | `typed({type,userId?,page?,limit?})` | `GET /training/typed` | `Paginated<Training>` |
| `camps` | `typed({type,page?,limit?,countryId?,cityId?,isFeatured?})` | `GET /camps/typed` | `Paginated<Camp>` |
| `communities` | `typed({type,entityTypes?,countryIds?,cityIds?,limit?})` | `GET /communities/typed` | `Community[]` |
| | `getById(id,{entityType?})` | `GET /v2/communities/:id` | `CommunityDetails` |
| | `getTournaments(id, { status? })` | `GET /v2/communities/:id/tournaments` | `TournamentListItem[]` |
| | `getRaces(id)` | `GET /communities/:id/races` | `CommunityRace[]` |
| | `getPlayers(id,{page?,limit?,ratingType?})` | `GET /communities/:id/players` | `CommunityPlayer[]` |
| | `getNotificationSettings(id)` | `GET /communities/:id/notifications` | `{ enabled }` |
| `wallets` | `get({userId,communityId?,internalClubId?})` | `GET /wallets` | `Wallet` |
| `notifications` | `list({page?,limit?})` | `GET /notifications` | `NotificationsPage` |
| `chats` | `countUnread({type?})` | `GET /chats/count-unread` | `{ total }` |
| `assistant` | `getStatus` / `getSuggestions` / `listConversations` | `GET /assistant/{status,suggestions,conversations}` | `channel` defaults to `PLAYER_APP` |
| `liveActivities` | `registerPushToStartToken(body)` | `POST /live-activities/push-to-start-token` (iOS Live Activities APNs token) | `void` |
| `analytics` (likely admin / club-owner only) | `marketSummary(params)` | `GET /analytics/market-summary` | `AnalyticsData` |
| | `clubOccupancy(params)` / `clubOccupancyWeekly(params)` / `clubOccupancyDaily(params)` / `clubOccupancyComparison(params)` | `GET /analytics/club-occupancy{,/weekly,/daily,/comparison}` | `AnalyticsData` |
| | `timeOfDay(params)` | `GET /analytics/time-of-day` | `AnalyticsData` |
| | `locations()` | `GET /analytics/locations` | `AnalyticsData` |
| | `dateRange({ sources? })` | `GET /analytics/date-range` (comma-joined `sources`) | `AnalyticsData` |
| `internalAnalytics` (likely admin only) | `locations()` / `dateRange()` | `GET /analytics/internal-clubs/{locations,date-range}` | `AnalyticsData` |
| | `platformSize(params)` / `snapshot(params)` / `growth(params)` / `payments(params)` / `topCommunities(params)` | `GET /analytics/internal-clubs/{platform-size,snapshot,growth,payments,top-communities}` | `AnalyticsData` |
| | `topClubs(params)` | `GET /analytics/internal-clubs/top-clubs` | `TopClubsResponse` (array or `{ data, total, page, limit }`) |

Known `type` values for the `typed()` endpoints:

| Endpoint | `type` values |
|---|---|
| tournaments | `home_screen`, `home_all`, `communities_upcoming`, `communities_past` |
| open matches | `home_screen`, `invited`, `communities_upcoming`, `communities_past` |
| communities | `all`, `my`, `admin`, `trending` (often with `entityTypes=COMMUNITY,INTERNAL_CLUB`) |
| trainings | `home` |
| camps | `all` |

Defaults the client applies, matching the app:

| Method | Default params |
|---|---|
| `getNews` | `page=1, limit=10` |
| `users.search` | `page=1, limit=20` |
| `clubs.listPaged`, `clubs.priceGrid` | `page=1, limit=12` |
| `notifications.list` | `page=1, limit=50` |
| `communities.getPlayers` | `page=1, limit=30` |
| `communities.getById` | `entityType=COMMUNITY` |
| `chats.countUnread` | `type=PERSONAL` |
| `listConversations` | `page=1, limit=10` |

## API quirks and gotchas

- **`communityIds` format differs by endpoint.** `/open-match/typed` takes a JSON array of strings (`communityIds=["171"]`). `/v3/tournament/typed` and `/v2/tournament` take a comma-joined list (`communityIds=171`). On `/v2/tournament`, `format` is sent as repeated keys in the same request. The client takes `number[]` in both places and formats it per endpoint.
- **Array query format differs by source.** iOS endpoints comma-join arrays (`entityTypes=COMMUNITY,INTERNAL_CLUB`), which is the default. Web-bundle endpoints mostly use repeated keys (`clubIds=1&clubIds=2`, axios `indexes: null`); request it with `arrayFormat: "repeat"` on `request()` (or the 4th argument of the private `get`). A few web call sites still comma-join: `communityIds` on `/v2/tournament`, `sports` on `/bookings/equipments`, `sources` on `/analytics/date-range`. When one endpoint mixes both, pre-join the comma field into a string and use `repeat`.
- **Equipment filter.** `GET /bookings/equipments` takes `courtId` *or* `sports` (comma-joined); when `courtId` is given the client drops `sports`, as the web app does. The web app also hides items with `isVisible: false` client-side; the client returns them all.
- **Analytics params.** Analytics methods drop `""`, `null` and `undefined` filter values before sending (the web app does the same). Their filter keys are not shown in the bundle, so params are an open record. Expect `403` without an admin / club-owner role.
- **Coaches `rating`** is sent with one decimal place (`rating=0.0`), via `toFixed(1)`.
- **`/unified-clubs` unfiltered is about 5 MB** (1,700+ clubs). Charles truncated its gzip body. Always pass `countryIds`/`cityIds`.
- **Club union.** `type: "internal"` clubs have `clubName`, `community` (sport), `streetAddress`, `postalCode`, `isFeatured`, `createdBy`, `rules: ClubRules`, `priceSlots`, `receptionWorkingHours`. `type: "external"` clubs have `name`, `address`, `numberCourts`, `source`, `externalId`, `parserName`, `bookingSystem`, `bookingUrl`, `status`. `compositeId` is `int-<id>` or `ext-<id>`.
- **Working hours.** Clubs use lowercase weekday names (`monday`). `PriceSlot.days` uses capitalized names (`Monday`).
- **Tournament shapes.** `Tournament` (from `/typed`) extends `TournamentBase` (embedded in `CommunityDetails.tournaments`). It adds `community`, `currency`, `paymentObj`, `players`, `recurrence`, `recurringTemplate`, `user_status`, `userActionStatus`, `isRegistrationOpen`, and more.
- **Auth.**
  - No login or sign-up request was captured. `auth.login`/`auth.register` (`POST /v2/auth/login`, `/v2/auth/registration`) come from the web bundle; they send no Bearer token, never auto-refresh, and store any tokens found in the body or `Set-Cookie`. Tokens can also come from an existing app session.
  - Both tokens are HS256 JWTs with payload `{ sub: userId, email, role, iat, exp }`. The access token lives about 1 year and the refresh token about 1.6 years.
  - `POST /auth/update-tokens` has an empty body and sends the refresh token in a cookie. The only captured response was `403 {"message":"Non-real user cannot authenticate","error":"Forbidden","statusCode":403}`, so `UpdateTokensResponse` is a **guess**.
- **Error body**: `{ statusCode, message: string | string[], error }`. Responses also carry an `x-min-app-version` header (`1.4.12` at capture time).
- **Websocket.** The app opens `wss://api.pado.app/socket.io/?transport=websocket&token=<accessToken>`. No messages were captured, so there is no socket client yet.
- **Responses seen only as empty lists**: bookings, open matches (all types), training items, community races, assistant conversations. Also `home_all` tournaments and `admin` communities, which are assumed to be `Tournament[]` / `Community[]`.

## Charles capture format (`.chlz`)

A `.chlz` file is a zip. Unzip it into its own directory: captures are gitignored and must never be committed. Each entry `N` has:

- `N-meta.json`:
  - `method`, `host`
  - `request.header.firstLine`, e.g. `GET /v2/users/123 HTTP/1.1`
  - `request.header.headers[]` (`{name, value}`)
  - `response.header.headers[]`
  - `CONNECT` and `/socket.io` entries can be skipped.
- `N-req.json`: request body, if any.
- `N-res.json`: plain response body.
- `N-res-enc.dat`: gzip response body. Charles writes it without the gzip trailer, so decompress with `zlib.gunzipSync(buf, { finishFlush: constants.Z_SYNC_FLUSH })` (Node/Bun) or `zlib.decompressobj(31)` (Python). Large bodies may be truncated. To recover a truncated JSON array, parse its elements one by one with `JSONDecoder.raw_decode`.
- `N-res.dat`: empty or non-JSON body.

To derive types from a capture: group entries by method + path (numeric segments → `:id`, plus the `type` query param), merge the inferred JSON shapes across samples, mark a key optional when it is missing in some samples, and union `null` into a field's type when it is `null` in some samples. Collect the distinct short string values to build `OpenUnion` enums.

## Adding or extending an endpoint

1. Capture the app flow with Charles (SSL proxying on `api.pado.app`). Save it as `.chlz` and unzip it outside version control.
2. Add or extend interfaces in the right `src/types/*.ts` file, following the conventions above. Export them through `src/types/index.ts` (barrel uses `export type *`).
3. Add a method to the matching namespace in `PadoClient.ts`, or create a new `readonly` namespace. Typed params come first, `call?: CallOptions` comes last, and a JSDoc line names the endpoint.
4. Add tests (see below), then run `bun run typecheck && bun test`.
5. Update the API table in `README.md` and in this file.

## Testing

- **Current state**: capture-free unit tests cover every scenario in the OpenSpec specs.
  - `test/helpers.ts`: `mockClient(options, replies | handler)` builds a `PadoClient` whose `fetch` records each call. It answers from a queue of `Response`s, or from a routing handler, which is useful for concurrency. When the queue is empty it answers `200 {}`. `call(n)` returns method, path, sorted `query`, lower-cased `headers` and parsed `body`. `q({...})` builds sorted query entries to compare against. `fakeJwt({...})` builds an unsigned placeholder token.
  - `test/browser.test.ts`: the client detects a browser once, at module load. This test sets `globalThis.document` and imports `src/PadoClient.ts?browser=<ts>` to get a fresh module instance.
  - `test/types.check.ts` is never run. `tsc` compiles it, so every `@ts-expect-error` in it must stay an error.
- **Capture-replay tests** were removed together with the capture data. To rebuild them when a capture is available locally:
  - A loader reads the capture entries (meta + req + res, with gunzip as described above).
  - A `callFor(client, entry)` function maps each captured method + path + query to the typed client call.
  - The client gets a mock `fetch` through the `fetch` option, and the test asserts the HTTP method, path, query (compared sorted), headers (`authorization`, `app-version`, `app-locale`, `user-type`, `accept`, `cookie`), JSON body, and that the parsed result equals the captured response.
  - Extra cases: `401 → refresh → retry` with concurrent calls deduplicated to one refresh, the captured `403` → `PadoApiError`, `currentUserId`/`socketUrl`, and the club union discriminator.
  - Type-level check: a separate local-only check file imported real `*-res.json` files (`resolveJsonModule` is on) and checked each one with `satisfies User`, `satisfies Tournament[]`, etc., so `tsc` fails when the types drift from real data.
- **Tests that don't depend on the capture** (always add these): mock `fetch` and use synthetic, placeholder data. Never commit real responses as fixtures (see Security).

## Security and privacy

- **Never commit** tokens, `.chlz`/`.zip` captures, `.env`, or `pado.ts`. `pado.ts` holds real hard-coded JWTs and is untracked; keep it that way. Captures and responses contain real JWTs, emails, phone numbers and names.
- For live runs, read tokens from `.env` (`PADO_ACCESS_TOKEN`, `PADO_REFRESH_TOKEN`). Bun loads it automatically.
- Use only placeholder data in docs, examples and fixtures: no real names, emails, user IDs or tokens.
- Use live calls sparingly and keep them read-only. This is an unofficial client for an undocumented API. Avoid the unfiltered `/unified-clubs`.

## Known gaps / TODO

- Capture-replay tests are not restored yet. Rebuild them when a capture is available locally. The capture-free unit tests are in place.
- Placeholder types: `Booking`, `OpenMatch`, `Training`, `CommunityRace`, `AssistantConversation`, plus most web-bundle responses (marked `TODO: shape unknown — seen only in web bundle`), e.g. `TournamentDetails`, `ClubReview`, `AvailableSlot`, `PricePreview`, league and analytics types.
- Web-bundle endpoints have no capture-replay coverage. Request bodies for bookings, payments, tournament join and reviews are guesses (built in other web chunks).
- Write endpoints (bookings, payments, reviews, profile, consent) are tested with mock fetch only; never exercise them live.
- Login, registration and `/v2/auth/me` come from the web bundle only. Their request bodies and the `AuthSessionResponse` shape are guesses, and the success shape of `update-tokens` is unverified.
- No socket.io client.
