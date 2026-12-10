<div align="center">

# 🎾 node-pado

**Unofficial, fully typed TypeScript client for the Pado padel & tennis API**

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1.3-000000?logo=bun&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Tests](https://img.shields.io/badge/tests-123%20passing-success)
![Runtime](https://img.shields.io/badge/runs%20on-Bun%20%7C%20Node%2018%2B%20%7C%20Browser%20%7C%20React%20Native-blue)

[Demo](#-demo) · [Install](#-installation) · [Usage](#-usage) · [API](#-api-reference) · [Gotchas](#-special-gotchas)

</div>

---

## 📖 Description

[Pado](https://pado.app) is an app for padel and tennis players: club discovery and court booking, community leagues, americano / king-of-the-court tournaments, open matches, coaches, camps and more.

**node-pado** wraps the Pado backend (`https://api.pado.app`) in one class, `PadoClient`. It covers **117 endpoints**: profiles, communities, tournaments, clubs, login, bookings, slots, payments, reviews, leagues, coaches, locations, analytics and more. Many response types are built from real server responses; the rest are marked as placeholders until their shape is confirmed.

- 🧭 **Grouped methods**: `pado.users.getById()`, `pado.communities.getPlayers()`, `pado.tournaments.typed()`, …
- 🧾 **Full types** for every request and response, with autocomplete for known values (sport, format, gender, …). Unknown new values from the server are still accepted.
- 🔐 **Pluggable sessions**: an anonymous client for public endpoints (login, registration, app metadata), a `TokenSession` once you have credentials, swappable at any time.
- 🔄 **Automatic token refresh** on `401`, with a single shared refresh when several requests fail at once, and a callback so you can save the new tokens.
- 🚨 **`PadoApiError`** carrying the status, the parsed error body and the raw `Response`.
- 🔌 **Bring your own `fetch`**: works with Bun, Node 18+, browsers, React Native, mocks and proxies.
- ⏹️ **`AbortSignal`** support on every call.
- 🪝 **`request()`** to call endpoints the client doesn't wrap yet.
- 📦 **No runtime dependencies.**

## 🎬 Demo

```ts
import { PadoClient, PadoApiError, TokenSession } from "node-pado";

const pado = new PadoClient({
  session: new TokenSession({
    accessToken: process.env.PADO_ACCESS_TOKEN,
    refreshToken: process.env.PADO_REFRESH_TOKEN,
  }),
});

// 👤 Who am I? (user id is read from the access token)
const me = await pado.users.me();
console.log(`${me.firstName} ${me.lastName}: rating ${me.rating} (${me.ratingObj.grade})`);

// 🏆 Tournaments on my home screen
const tournaments = await pado.tournaments.typed({ type: "home_screen", userId: me.id });
for (const t of tournaments) {
  console.log(`${t.startDate} ${t.timeFrom} · ${t.name} @ ${t.club.name} · ${t.playersCount}/${t.maxParticipants}`);
}

// 🏟️ Clubs in my city: internal and external clubs are a discriminated union
const clubs = await pado.clubs.list({ countryIds: [me.location.country.id], cityIds: [me.location.city!.id] });
for (const club of clubs) {
  if (club.type === "internal") console.log("Bookable in-app:", club.clubName, club.priceSlots.length, "price slots");
  else console.log("External:", club.name, "→", club.bookingUrl);
}

// 🚨 Typed errors
try {
  await pado.communities.getById(999999);
} catch (e) {
  if (e instanceof PadoApiError) console.error(e.status, e.body);
}
```

Example output (shapes are real, values are placeholders):

```text
Jane Doe: rating 3.2 (B+)
2026-12-12 19:00:00 · Friday Americano @ Example Padel Club · 11/16
Bookable in-app: Example Padel Club 4 price slots
External: Another Club → https://booking.example.com/club
404 { statusCode: 404, message: "Community not found", error: "Not Found" }
```

## 🛠️ Technologies Used

| Tech | Why |
|---|---|
| **TypeScript** (`strict`, `noUncheckedIndexedAccess`) | Types for every request and response |
| **Bun** | Runtime, package manager and test runner (`bun test`) |
| **Native `fetch`** | No HTTP library needed, works in any modern runtime |

## ⚠️ Special Gotchas

Things about the API that you would otherwise trip over:

- **Two formats for the same parameter.** `communityIds` is sent as a JSON array of strings (`["171"]`) on `/open-match/typed`, but comma-joined (`171,172`) on `/v3/tournament/typed` and `/v2/tournament`. The client takes `number[]` in both places and formats it correctly.
- **`/unified-clubs` is huge.** Without filters it returns about 5 MB of JSON (1,700+ clubs). Always pass `countryIds` / `cityIds`.
- **Two kinds of club.** `type: "internal"` clubs (bookable in Pado) have `clubName`, `rules`, `priceSlots`. `type: "external"` clubs have `name`, `numberCourts`, `bookingUrl`, `source`. Check `club.type` before reading club-specific fields.
- **Login returns `access_token`.** `auth.login()` / `auth.register()` take `{ email, password }` and resolve to `{ access_token, user }` (snake_case, as the server sends it). The refresh token is not in the body: the server sets it as an HttpOnly `refreshToken` cookie. The client stores nothing: it adds a `tokens` field (`{ accessToken, refreshToken }`, from the body and the `Set-Cookie`) to the result, and you sign the client in with `pado.setSession(new TokenSession(res.tokens))`. Browsers hide HttpOnly cookies from scripts, so in a browser the refresh token stays in the browser's cookie jar (sent via `credentials: "include"`), `tokens.refreshToken` stays empty, and auto-refresh on `401` is skipped. You can also take tokens from an existing app session.
- **Refresh response is unconfirmed.** The success response of `POST /auth/update-tokens` has not been confirmed. The client reads `access_token` (or `accessToken`) from the response body and `refreshToken` from the body or the `Set-Cookie` header.
- **Migrating from 0.0.1: sessions.** Tokens moved from the client into a session. `new PadoClient({ accessToken, refreshToken, autoRefresh, onTokensRefreshed })` becomes `new PadoClient({ session: new TokenSession({ accessToken, refreshToken, autoRefresh, onTokensRefreshed }) })`. `pado.setTokens()` / `pado.getTokens()` become `pado.session.setTokens()` / `pado.session.getTokens()`. `auth.login()` / `auth.register()` no longer store tokens or call `onTokensRefreshed`; build a `TokenSession` from `res.tokens` and pass it to `pado.setSession()`.
- **Migrating from 0.0.1: types.** `AuthSessionResponse` is now `{ access_token: string; user: UserProfile }`; it no longer has `accessToken` / `refreshToken`. `User.firstName`, `lastName` and `phone` are now `string | null`, because a freshly registered account returns them as `null`.
- **Placeholder types.** `Booking`, `OpenMatch`, `Training`, `CommunityRace` and `AssistantConversation` are typed as `Record<string, unknown>`, because only empty lists have been seen for them. Many other responses are placeholders too. Only confirmed fields are typed (e.g. `PagedResult`, `search_result`, `bookings`, equipment `isRent` / `maxAvailable`).
- **Two array formats.** Most endpoints comma-join arrays (`entityTypes=COMMUNITY,INTERNAL_CLUB`), while others need repeated keys (`clubIds=1&clubIds=2`). The client picks the right one per endpoint. For `request()`, pass `arrayFormat: "repeat"` when you need it.
- **Analytics need a privileged role.** `analytics.*` and `internalAnalytics.*` are admin / club-owner dashboards; expect `403` otherwise.
- **Web types needed in your tsconfig.** `Response`, `AbortSignal` and friends come from `"lib": ["DOM"]`, `@types/node` (v18+) or `@types/bun`. Without one of them these show up as unknown.
- **Client identification headers.** By default the client sends `app-version: 2.0.6`, `app-locale: en` and `user-type: ios`. All three can be changed in the options.

## 📦 Installation

```bash
bun install http://github.com/gebeto/node-pado
```

Make sure the consuming project's `tsconfig.json` includes web types:

```jsonc
{ "compilerOptions": { "lib": ["ESNext", "DOM", "DOM.Iterable"] } }
```

## 🚀 Usage

### Options

```ts
const pado = new PadoClient({ session, /* … */ });
```

| Option | Default | Description |
|---|---|---|
| `session` | `new AnonymousSession()` | Where tokens come from (see [Sessions](#sessions)) |
| `baseUrl` | `https://api.pado.app` | API origin |
| `appVersion` | `2.0.6` | `app-version` header |
| `locale` | `en` | `app-locale` header and default `lang` |
| `userType` | `ios` | `user-type` header |
| `headers` | `{}` | Extra headers sent with every request |
| `fetch` | `globalThis.fetch` | Your own fetch implementation |
| `sendCookieHeader` | `true` outside browsers | Send the refresh token as a `Cookie` header |

### Sessions

A session holds the tokens. The client reads them for every request and writes refreshed tokens back into it.

- `AnonymousSession` (the default): no tokens. Requests carry no `Authorization` header and no refresh cookie, and a `401` is never refreshed. Use it for public endpoints such as login and registration.
- `TokenSession`: a signed-in user. Options:

| Option | Default | Description |
|---|---|---|
| `accessToken` | — | JWT sent as `Authorization: Bearer …` |
| `refreshToken` | — | JWT sent as the `refreshToken` cookie, used for refresh |
| `autoRefresh` | `true` | On `401`, refresh tokens once and retry |
| `onTokensRefreshed` | — | `(tokens) => void`, called after a refresh so you can save the new tokens |

```ts
import { AnonymousSession, PadoClient, TokenSession } from "node-pado";

// Public endpoints first: no session needed
const pado = new PadoClient();
const res = await pado.auth.login({ email: "user@example.com", password: "secret" });

// Sign the client in with the returned tokens
pado.setSession(
  new TokenSession({ ...res.tokens, onTokensRefreshed: (tokens) => saveTokens(tokens) }),
);

// Or start signed in when you already have credentials
const authed = new PadoClient({
  session: new TokenSession({ ...(await loadTokens()), onTokensRefreshed: saveTokens }),
});

pado.session.setTokens({ accessToken: "…" }); // replace at any time
pado.session.getTokens();                      // { accessToken, refreshToken }
pado.currentUserId;                            // number, from the JWT `sub` claim
pado.tokenPayload;                             // { sub, email, role, iat, exp }
pado.socketUrl();                              // wss://api.pado.app/socket.io/?transport=websocket&token=…
pado.setSession(new AnonymousSession());       // sign the client out locally
```

Any object with `getTokens()`, `setTokens(tokens)` and `clear()` (plus optional `autoRefresh` and `onTokensRefreshed(tokens)`) works as a `PadoSession`, so you can back it with your own storage. `getTokens()` runs on every request, so keep it cheap.

### Cancelling requests

Every method accepts a final `{ signal }` argument:

```ts
const ctrl = new AbortController();
const page = pado.notifications.list({ page: 1, limit: 50 }, { signal: ctrl.signal });
ctrl.abort();
```

### Endpoints the client doesn't wrap

```ts
const data = await pado.request<MyType>("GET", "/some/endpoint", { query: { page: 1, ids: [1, 2] } });
await pado.request("POST", "/some/action", { body: { foo: "bar" } });
```

Arrays in `query` are joined with commas, and `undefined` / `null` values are left out.

## 📚 API Reference

| Namespace | Method | Endpoint | Returns |
|---|---|---|---|
| `auth` | `updateTokens()` | `POST /auth/update-tokens` | `UpdateTokensResponse` |
| | `login(body)` | `POST /v2/auth/login` (no Bearer, stores nothing) | `AuthSessionResult` (`{ access_token, user, tokens }`) |
| | `register(body)` | `POST /v2/auth/registration` (same token handling) | `AuthSessionResult` |
| | `logout()` | `POST /auth/logout` (calls `session.clear()` on success) | `void` |
| | `me()` | `GET /v2/auth/me` | `User` |
| | `oauthUrl(provider, { state? })` | URL of `/auth/google` or `/auth/apple` (`state=web`); no request | `string` |
| `sms` | `initiateVerification({ phone? })` | `POST /sms/initiate-verification` | `void` |
| | `checkVerificationCode(code)` | `POST /sms/check-verification-code` | `SmsVerificationResult` (`{ message, phoneNumber }`) |
| `app` | `getSoftUpdate({ lang? })` | `GET /soft-update` | `SoftUpdate` |
| | `getNews({ page?, limit?, countryId?, cityId? })` | `GET /app-news` | `Paginated<AppNews>` |
| | `getConfig(key)` | `GET /app-config/:key` | `AppConfigValue<T>` |
| | `getPublicVisibilityMinCommunitySize()` | `GET /app-config/public-visibility-min-community-size` | `AppConfigValue<number>` |
| | `getCurrencies()` | `GET /settings/currencies` | `Currency[]` |
| `users` | `getById(id)` | `GET /v2/users/:id` | `User` |
| | `me()` | `GET /v2/users/:currentUserId` | `User` |
| | `list({ countryId?, cityId?, country?, city?, search?, page?, limit? })` | `GET /v2/users` | `UserListItem[]` |
| | `search(query, { tournamentId?, page?, limit? })` | `GET /v2/users/search` | `UserSearchResponse` |
| | `updateProfile(body)` | `PUT /v2/users` | `UserProfile` |
| | `updateRatingScale(scale)` | `PUT /users/rating-scale` | `RatingScaleResponse` (`{ ratingScale }`) |
| | `getRatingGrades()` | `GET /users/rating-grades` | `RatingGradeBand[]` |
| | `updateRating(userId, rating)` | `PUT /users/rating` | `UserRecord` (flat row: `country` / `city` instead of `location`) |
| | `registerDevice({ token })` | `POST /users/device` | `void` |
| | `unregisterDevice({ token })` | `DELETE /users/device` (JSON body) | `void` |
| `questionnaire` | `get({ lang? })` | `GET /questionnaire` (`lang` defaults to the client locale, then `en`) | `Questionnaire` |
| | `submit(answers)` | `POST /questionnaire/submit` (`{ answers: [{ questionId, optionId }] }`) | `QuestionnaireResult` (`{ totalScore, elo, alternativeRating, grade }`) |
| `coaches` | `list({ countryId?, cityId?, rating?, limit?, sorting?, clubIds?, internalClubIds?, levels?, languages?, page? })` | `GET /v2/coaches` | `Coach[]` |
| | `listAll({ country?, city?, rating?, levels?, languages?, page?, limit? })` | `GET /coaches` | `Coach[]` |
| | `getById(id)` | `GET /coaches/:id` | `CoachDetails` |
| | `getAvailability({ from, to, internalClubId?, coachId?, onlyAvailable? })` | `GET /coaches/availability` | `CoachAvailability[]` |
| | `getServicePricing(id)` | `GET /coaches/:id/service-pricing` | `CoachServicePricing[]` |
| `locations` | `countries({ available? })` | `GET /locations/countries` | `LocationCountryItem[]` |
| | `countryStats(countryId)` | `GET /locations/countries/:id/stats` | `CountryStats` |
| | `cities({ countryId, available? })` | `GET /locations/cities` | `LocationCityItem[]` |
| | `states(params?)` | `GET /locations/states` | `LocationStateItem[]` |
| `clubs` | `list({ countryIds?, cityIds? })` | `GET /unified-clubs` | `Club[]` |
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
| `tournaments` | `typed({ type, userId?, communityIds? })` | `GET /v3/tournament/typed` | `Tournament[]` |
| | `list({ dateFrom?, dateTo?, ratingFrom?, ratingTo?, format?, enrollment?, privacy?, is_created_by_me?, is_show_filled_out?, city?, country?, compositeClubId?, communityIds?, status?, limit? })` | `GET /v2/tournament` | `TournamentListItem[]` |
| | `getById(id)` | `GET /v2/tournament/:id` | `TournamentDetails` |
| | `getStats(id, { gender? })` | `GET /tournament/:id/stats` | `TournamentStats` |
| | `getMatches(id)` | `GET /tournament/:id/matches` | `TournamentMatch[]` |
| | `getStreaks(userUuid)` | `GET /v2/tournament/streaks` (by profile `uuid`) | `TournamentStreaks` |
| | `getUserStatistic(userId, { lastMatches? })` | `GET /v2/tournament/user/:id/tournament-statistic` (`lastMatches=10` by default) | `UserTournamentStatistic` |
| | `getUserPartners(userId)` | `GET /tournament/user/:id/partners` | `TournamentPartner[]` |
| | `getUserOpponents(userId)` | `GET /tournament/user/:id/opponents` | `TournamentOpponent[]` |
| | `join(body)` | `POST /tournament/add-player-with-position` | `unknown` |
| | `initiatePayment(body)` | `POST /tournament/initiate-payment` | `PaymentInitiation` |
| `championsLeague` | `getStandings(id)` / `getMatches(id)` / `getPlacements(id)` | `GET /champions-league/:id/{standings,matches,placements}` | `LeagueStanding[]` / `LeagueMatch[]` / `LeaguePlacement[]` |
| | `getSchedule(tournamentIds)` | `GET /champions-league/schedule` (repeated `tournamentIds`) | `LeagueScheduleEntry[]` |
| `teamLeague` | `getSquads(id)` / `getStandings(id)` / `getEncounters(id)` / `getPlacements(id)` | `GET /team-league/:id/{squads,standings,encounters,placements}` | `TeamLeagueSquad[]` / `LeagueStanding[]` / `TeamLeagueEncounter[]` / `LeaguePlacement[]` |
| `openMatches` | `typed({ type, userId?, communityIds?, limit? })` | `GET /open-match/typed` | `OpenMatch[]` |
| `trainings` | `typed({ type, userId?, page?, limit? })` | `GET /training/typed` | `Paginated<Training>` |
| `camps` | `typed({ type, page?, limit?, countryId?, cityId?, isFeatured? })` | `GET /camps/typed` | `Paginated<Camp>` |
| `communities` | `typed({ type, entityTypes?, countryIds?, cityIds?, limit? })` | `GET /communities/typed` | `Community[]` |
| | `getById(id, { entityType? })` | `GET /v2/communities/:id` | `CommunityDetails` |
| | `getTournaments(id, { status? })` | `GET /v2/communities/:id/tournaments` | `TournamentListItem[]` |
| | `getRaces(id)` | `GET /communities/:id/races` | `CommunityRace[]` |
| | `getPlayers(id, { page?, limit?, ratingType? })` | `GET /communities/:id/players` | `CommunityPlayer[]` |
| | `getNotificationSettings(id)` | `GET /communities/:id/notifications` | `CommunityNotificationSettings` |
| `wallets` | `get({ userId, communityId?, internalClubId? })` | `GET /wallets` | `Wallet` |
| `notifications` | `list({ page?, limit? })` | `GET /notifications` | `NotificationsPage` |
| `chats` | `countUnread({ type? })` | `GET /chats/count-unread` | `UnreadCount` |
| `assistant` | `getStatus({ channel? })` | `GET /assistant/status` | `AssistantStatus` |
| | `getSuggestions({ channel? })` | `GET /assistant/suggestions` | `{ items: AssistantSuggestion[] }` |
| | `listConversations({ channel?, page?, limit? })` | `GET /assistant/conversations` | `Paginated<AssistantConversation>` |
| `liveActivities` | `registerPushToStartToken(body)` | `POST /live-activities/push-to-start-token` | `void` |
| | `unregisterPushToStartToken({ deviceId, attributesType })` | `DELETE /live-activities/push-to-start-token` (JSON body) | `void` |
| `analytics` (likely admin / club-owner only) | `marketSummary(params)` | `GET /analytics/market-summary` | `AnalyticsData` |
| | `clubOccupancy(params)` / `clubOccupancyWeekly(params)` / `clubOccupancyDaily(params)` / `clubOccupancyComparison(params)` | `GET /analytics/club-occupancy{,/weekly,/daily,/comparison}` | `AnalyticsData` |
| | `timeOfDay(params)` | `GET /analytics/time-of-day` | `AnalyticsData` |
| | `locations()` | `GET /analytics/locations` | `AnalyticsData` |
| | `dateRange({ sources? })` | `GET /analytics/date-range` (comma-joined `sources`) | `AnalyticsData` |
| `internalAnalytics` (likely admin only) | `locations()` / `dateRange()` | `GET /analytics/internal-clubs/{locations,date-range}` | `AnalyticsData` |
| | `platformSize(params)` / `snapshot(params)` / `growth(params)` / `payments(params)` / `topCommunities(params)` | `GET /analytics/internal-clubs/{platform-size,snapshot,growth,payments,top-communities}` | `AnalyticsData` |
| | `topClubs(params)` | `GET /analytics/internal-clubs/top-clubs` | `TopClubsResponse` (array or `{ data, total, page, limit }`) |

Known `type` values for the `typed()` endpoints:

| Endpoint | `type` |
|---|---|
| `tournaments.typed` | `home_screen`, `home_all`, `communities_upcoming`, `communities_past` |
| `openMatches.typed` | `home_screen`, `invited`, `communities_upcoming`, `communities_past` |
| `communities.typed` | `all`, `my`, `admin`, `trending` |
| `trainings.typed` | `home` |
| `camps.typed` | `all` |

### Types

All types are exported from the package root:

```ts
import type { User, Tournament, Club, InternalClub, Community, Paginated } from "node-pado";
```

| File | Main types |
|---|---|
| `src/types/common.ts` | `Paginated<T>`, `PagedResult<T>`, `PaginationMeta`, `Currency`, `Location`, `Coordinates`, `WorkingHours`, `RatingObj`, `RatingGrade`, `ApiErrorBody`, `Sport`, `Gender`, `CourtType`, `Deuce`, `Visibility`, … |
| `src/types/users.ts` | `User`, `UserProfile`, `UserRecord`, `AuthSessionResponse`, `AuthSessionResult`, `UserListItem`, `UserSummary`, `JwtPayload` |
| `src/types/clubs.ts` | `Club`, `InternalClub`, `ExternalClub`, `Court`, `PriceSlot`, `ClubRules`, `ClubLocation`, `TournamentClub`, `ClubFacilityType` |
| `src/types/tournaments.ts` | `Tournament`, `TournamentBase`, `TournamentPlayer`, `PaymentObj`, `Recurrence`, `RecurringTemplate`, `TournamentRatingType`, `TournamentRatingGroup` |
| `src/types/communities.ts` | `Community`, `CommunityDetails`, `CommunityPlayer`, `CommunityAdmin`, `CommunityRules`, `CommunityChat` |
| `src/types/misc.ts` | `Coach`, `CoachLevel`, `CoachFormat`, `Camp`, `AppNews`, `Notification`, `NotificationsPage`, `Wallet`, `SoftUpdate`, `AssistantStatus`, `PushToStartTokenBody`, `PadoTokens`, … |
| `src/types/booking.ts` | `AvailableSlotsParams`, `ClubBookingsResponse`, `PricePreviewBody`, `EquipmentSelection`, `Equipment`, … |
| `src/types/leagues.ts` | `LeagueStanding`, `LeagueMatch`, `LeaguePlacement`, `TeamLeagueSquad`, `TeamLeagueEncounter` |
| `src/types/locations.ts` | `LocationCountryItem`, `LocationCityItem`, `CountryStats`, `CitiesParams` |
| `src/types/analytics.ts` | `AnalyticsParams`, `AnalyticsData`, `TopClubsResponse` |
| `src/types/rating.ts` | `RatingGradeBand`, `Questionnaire`, `QuestionnaireAnswer`, `QuestionnaireResult`, … |

## 🗂️ Project Structure

```text
.
├── index.ts                  # package entry → src/index.ts
├── src/
│   ├── PadoClient.ts         # the client
│   ├── session.ts            # PadoSession, TokenSession, AnonymousSession
│   ├── http.ts               # query builder, PadoApiError, JWT/cookie helpers
│   ├── index.ts              # public exports
│   └── types/                # all request/response types
├── test/
│   ├── helpers.ts            # mock fetch, placeholder JWTs, request parsing
│   ├── *.test.ts             # tests
│   └── types.check.ts        # type-level checks (run by tsc)
└── openspec/                 # OpenSpec specs and changes
```

## 🧪 Testing

```bash
bun test            # unit tests (mock fetch, no network)
bun run typecheck   # tsc --noEmit, including test/types.check.ts
```

- **`bun test`** runs every `PadoClient` method against a mock `fetch` that records each request. The tests check the HTTP method, path, query string, headers and JSON body. They also cover response parsing, `PadoApiError`, the `401 → refresh → retry` flow (including one shared refresh for concurrent calls), token helpers, and browser-mode cookie handling. All data is synthetic placeholder data, and no network calls are made.
- **`bun run typecheck`** also compiles `test/types.check.ts`. That file uses `@ts-expect-error` and type assertions to pin down the public types: raw field names such as `user_status`, open enum unions, the internal/external `Club` union, the pagination envelope, and the placeholder types. If a type is loosened or renamed, the typecheck fails.

## ⚖️ Disclaimer

This is an **unofficial** project and is not affiliated with or endorsed by Pado. The API is undocumented and may change without notice. Use it only with your own account.
