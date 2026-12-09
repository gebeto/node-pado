# Design

## Context

- Source of truth is the public pado.app web bundle `4971-b8a1dada3b9b275d.js`, which is minified. It shows each endpoint's path, HTTP method and query-building logic. It has **no response types**. Field names are known only where the web code reads them.
- The web client uses axios with `paramsSerializer: { indexes: null }`. Array params are sent as repeated keys (`clubIds=1&clubIds=2`), but a few call sites pre-join with commas (`communityIds` on `/v2/tournament`, `sports` on `/bookings/equipments`, `sources` on `/analytics/date-range`). Our `buildQuery` currently always comma-joins.
- The web client authenticates with only `Authorization: Bearer`. Our client also sends the iOS identity headers and the `Cookie` refresh token. The backend is shared, so we keep our headers unchanged.
- The `send()` pipeline already handles any `HttpMethod` (`GET|POST|PUT|PATCH|DELETE`), but there are only private `get`/`post` helpers. `setTokens` ignores `undefined`, so it cannot clear tokens.
- The specs are additive only, because `baseline-current-state` is not archived (see proposal.md, "Capabilities").

## Goals / Non-Goals

**Goals:**
- Wrap every endpoint listed in proposal.md, following the existing method conventions: `(required…, params = {}, call?: CallOptions)`, a JSDoc line naming the endpoint, and `readonly` namespaces of arrow functions.
- Put on the wire exactly the query the web app would send for the same inputs, including its array format per endpoint.
- Type the response fields the bundle evidences, and use TODO placeholder aliases for everything else.

**Non-Goals:**
- Client-side post-processing that the web app does: auto-paginating `getUnifiedClubsUpTo`, de-duplicating clubs, filtering cancelled bookings or invisible equipment, normalizing `topClubs`, reshaping `/v2/unified-clubs/locations`. The client returns raw responses.
- Validating inputs. For example, the web app drops a `duration` outside 30–180 on `/slots/available`. We pass it through and let the server reject it.
- Driving the OAuth flow. We only build the start URL, because the redirect and callback are the caller's concern.
- Live calls to write endpoints, and changes to the existing headers or auth refresh.

## Decisions

### 1. Array format is an option on the request, comma by default
Add `arrayFormat?: "comma" | "repeat"` to `RequestOptions`, and a second argument `buildQuery(query, { arrayFormat })`. In `repeat` mode each element becomes its own `params.append(key, el)`, and an empty array emits nothing. `send()` passes the option through.

`private get<T>(path, query, call, opts?)` gains an optional fourth argument for the format. When a single endpoint mixes formats (`tournaments.list`: `format` repeated, `communityIds` comma), the method pre-joins the comma field into a string and requests `repeat`.

- *Alternative*: a per-value marker such as `repeat([1, 2])`. It is more precise, but it adds a public wrapper type and complicates `QueryValue`. Pre-joining covers every mixed case in the bundle.
- *Alternative*: switch the global default to `repeat`. Rejected, because it would silently change the wire format of the existing iOS endpoints.

### 2. Login and registration store tokens with the existing refresh logic
Extract the token-harvest code from `auth.updateTokens` into a private `storeTokensFrom(res, body)`. It returns whether any token was found, and `onTokensRefreshed` fires only in that case. `updateTokens` keeps calling the callback every time, as it does today.

Login and registration go through `send()` with `skipAuth: true`. That omits the Bearer token and disables the 401 auto-refresh, so a wrong password cannot trigger a refresh loop.

The response types `AuthSessionResponse = { accessToken?: string; refreshToken?: string; user?: User } & Record<string, unknown>` are **guesses**, documented as such. The web `login(user, token)` stores a user plus an access token, but the code that unpacks the response lives in another chunk.

### 3. Logout clears tokens through a private reset
`setTokens` keeps its partial-update semantics, which an existing spec covers. A private `clearTokens()` sets both fields to `undefined`. Logout calls it only after a 2xx response. `onTokensRefreshed` is **not** fired on logout. Callers that persist tokens should handle logout themselves; this is documented in the JSDoc.

### 4. Namespace layout
Extend the existing namespaces where the resource matches, and add flat new namespaces otherwise.

| Namespace | Methods |
|---|---|
| `auth` (existing) | add `login`, `register`, `logout`, `me`, `oauthUrl` |
| `sms` (new) | `initiateVerification`, `checkVerificationCode` |
| `users` (existing) | add `search`, `updateProfile`, `updateRatingScale`. `list` gains params |
| `clubs` (existing) | add `listPaged`, `priceGrid`, `map`, `getFacilities`, `listExternal`, `getExternalById` |
| `internalClubs` (new) | `list`, `getById`, `getSports`, `getMarketingConsent`, `setMarketingConsent` |
| `reviews` (new) | `list`, `create`, `update`, `delete` |
| `slots` (new) | `available`, `availableV2` |
| `bookings` (existing) | add `listForClub`, `create`, `cancel`, `pricePreview`, `initiatePayment`, `listEquipment` |
| `tournaments` (existing) | add `list`, `getById`, `getStats`, `getMatches`, `join`, `initiatePayment` |
| `communities` (existing) | add `getTournaments` |
| `championsLeague`, `teamLeague` (new) | per-tournament views, plus `getSchedule` |
| `coaches` (existing) | add `listAll`, `getById`, `getAvailability`, `getServicePricing`. `list` gains params |
| `locations` (new) | `countries`, `countryStats`, `cities`, `states` |
| `analytics`, `internalAnalytics` (new) | market and internal-club dashboards |

`/clubs` and `/clubs/:id` are named `listExternal`/`getExternalById` because the web app calls them only for `ext-` composite ids, and `/internal-clubs/:id` for `int-` ids. The existing `clubs.list` (`/unified-clubs`) is untouched. `listPaged` is the new paginated v2 call.

`internalAnalytics` is a separate top-level namespace, not `analytics.internalClubs`, so all namespaces stay one level deep.

### 5. New private verb helpers
Add `put<T>`, `patch<T>` and `del<T>` next to `get`/`post`. `DELETE` and `cancel` send no body, so no `Content-Type` is set, which matches `buildHeaders`.

### 6. Paging defaults match the web app
- `clubs.listPaged` and `clubs.priceGrid` default to `page=1, limit=12`. The server page size caps at 100, which is documented in JSDoc.
- `users.search` defaults to `page=1, limit=20`.
- `clubs.map` has no defaults.

These follow the existing rule that the client applies the app's defaults.

### 7. Types
New files are `src/types/booking.ts`, `leagues.ts`, `locations.ts` and `analytics.ts`. Auth, SMS and review types go in `users.ts`/`clubs.ts`, and everything is exported through the barrel. The rules:

- Typed from bundle evidence, with exact API field names:
  - `PagedResult<T> = { items: T[]; total: number; page: number; limit: number }`. This is not `Paginated`, because the shapes differ.
  - `UserSearchResponse { search_result: UserSearchItem[] }`
  - `ClubBookingsResponse { bookings: Booking[] }`
  - `Equipment { id: number; isVisible?: boolean; isRent?: boolean; maxAvailable?: number | null }`
  - `EquipmentSelection { equipmentId; quantity }`
  - `PricePreviewBody`
  - `PriceGridItem { compositeId: string } & Record<string, unknown>`
  - `CommunityTournamentStatus`/`TournamentStatus` as `OpenUnion<"created" | "in_progress" | "draw" | "finished">`
  - `RatingScale` as `OpenUnion<"ELO">`
  - `LocationCountry`/`LocationCity` with `id` and `name`, marked as guesses
  - `TopClubsResponse<T> = T[] | { data: T[]; total; page; limit }`
- Everything else gets a placeholder alias `X = Record<string, unknown>` with `/** TODO: shape unknown — seen only in web bundle, no capture. */`. Placeholder *bodies* for writes (`LoginBody`, `CreateBookingBody`, …) are `Record<string, unknown>` intersected with the fields the bundle evidences, so callers can pass extra fields.
- Params interfaces list every key the bundle's query builders read, with exact casing (`is_created_by_me`, `tournament_id` is mapped from `tournamentId`).

### 8. Analytics param cleaning
Add a module-local `clean(params)` in `PadoClient.ts` that drops `""` in addition to what `buildQuery` already drops. It is applied only to analytics methods, matching the web helper `ey`/`r`. It is not applied globally, because elsewhere an empty string might be intentional.

## Risks / Trade-offs

- [Guessed auth response shape] → The token harvest is defensive (string checks, cookie fallback, no callback when nothing is found). JSDoc and AGENTS.md mark the shape as unverified.
- [Mostly placeholder response types] → They are consistent with the existing TODO convention, and capture-replay `satisfies` checks can tighten them later without API breaks. Tightening a type can break callers' code, which is acceptable while the package is pre-1.0.
- [Write endpoints change real data such as bookings, payments and reviews] → Tests use mock fetch only. AGENTS.md keeps the "live calls read-only" rule.
- [Analytics likely require privileged roles] → Methods are thin. A 403 surfaces as `PadoApiError`, and the JSDoc notes the likely role requirement.
- [The web array format may differ from what the iOS app sends for the same endpoint] → The format is per endpoint and follows the only evidence we have. A future capture can flip one method without touching others.
- [The bundle is a moving target; the chunk hash changes on deploy] → The proposal records the chunk name and date, so the source of every endpoint is traceable.

## Migration Plan

This change is purely additive. No existing method signature, default or wire format changes, so no migration is needed. If a problem appears, roll back by reverting the commit.

## Open Questions

- What do login, registration and `/v2/auth/me` really return? Check against a capture of the web login flow.
- What are the accepted values of `available` on `/locations/countries` and `/locations/cities`? The bundle only passes the literal `"available"`.
- Do the bodies of `POST /bookings`, `/bookings/initiate-payment`, `/tournament/add-player-with-position` and `/tournament/initiate-payment` need specific required fields? The bundle builds them in other chunks.
