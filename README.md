<div align="center">

# 🎾 node-pado

**Unofficial, fully typed TypeScript client for the Pado padel & tennis API**

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1.3-000000?logo=bun&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Tests](https://img.shields.io/badge/tests-234%20passing-success)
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

- **Two formats for the same parameter.** `communityIds` is sent as a JSON array of strings (`["171"]`) on `/open-match/typed`, but comma-joined (`171,172`) on `/v3/tournament/typed` and `/v2/tournament`, while club ids (`compositeClubId`) and formats use repeated keys. The client takes plain arrays everywhere and formats each one correctly.
- **`/unified-clubs` is huge.** Without filters it returns about 5 MB of JSON (1,700+ clubs). Always pass `countryIds` / `cityIds`.
- **Two kinds of club.** `type: "internal"` clubs (bookable in Pado) have `clubName`, `rules`, `priceSlots`. `type: "external"` clubs have `name`, `numberCourts`, `bookingUrl`, `source`. Check `club.type` before reading club-specific fields.
- **Login returns `access_token`.** `auth.login()` / `auth.register()` take `{ email, password }` and resolve to `{ access_token, user }` (snake_case, as the server sends it). The refresh token is not in the body: the server sets it as an HttpOnly `refreshToken` cookie. The client stores nothing: it adds a `tokens` field (`{ accessToken, refreshToken }`, from the body and the `Set-Cookie`) to the result, and you sign the client in with `pado.setSession(new TokenSession(res.tokens))`. Browsers hide HttpOnly cookies from scripts, so in a browser the refresh token stays in the browser's cookie jar (sent via `credentials: "include"`), `tokens.refreshToken` stays empty, and auto-refresh on `401` is skipped. You can also take tokens from an existing app session.
- **Refresh response is unconfirmed.** The success response of `POST /auth/update-tokens` has not been confirmed. The client reads `access_token` (or `accessToken`) from the response body and `refreshToken` from the body or the `Set-Cookie` header.
- **Migrating from 0.0.1: sessions.** Tokens moved from the client into a session. `new PadoClient({ accessToken, refreshToken, autoRefresh, onTokensRefreshed })` becomes `new PadoClient({ session: new TokenSession({ accessToken, refreshToken, autoRefresh, onTokensRefreshed }) })`. `pado.setTokens()` / `pado.getTokens()` become `pado.session.setTokens()` / `pado.session.getTokens()`. `auth.login()` / `auth.register()` no longer store tokens or call `onTokensRefreshed`; build a `TokenSession` from `res.tokens` and pass it to `pado.setSession()`.
- **Migrating from 0.0.1: types.** `AuthSessionResponse` is now `{ access_token: string; user: UserProfile }`; it no longer has `accessToken` / `refreshToken`. `User.firstName`, `lastName` and `phone` are now `string | null`, because a freshly registered account returns them as `null`.
- **Types from the server's OpenAPI description.** Shapes never seen live (open matches, trainings, races, reviews, price previews, payments, leagues, analytics, …) are typed after the server's OpenAPI description. `Booking` and the `update-tokens` response stay placeholders, because the description doesn't define them either. Deeply nested leaves such as single league matches are open records.
- **Migrating to 0.1: `CallOptions` moved to the third argument.** These methods gained a `params` argument before `call`, so `{ signal }` passed second must now go third (pass `{}` as `params`):
  - `bookings.cancel(id, { cancelThisAndFollowing?, refundStatus? }, call?)`
  - `tournaments.getUserPartners(id, { filter? }, call?)` and `tournaments.getUserOpponents(id, { filter? }, call?)`
  - `championsLeague.getStandings(id, { phase? }, call?)` and `championsLeague.getMatches(id, { include?, stages? }, call?)`
  - `teamLeague.getEncounters(id, { include?, stages? }, call?)`
  - `communities.getRaces(id, { entityType? }, call?)` and `communities.getNotificationSettings(id, { entityType? }, call?)`
  - `users.updateProfile(body, { userId? }, call?)`
- **Migrating to 0.1: breaking types.** `reviews.list` resolves to a page object, not an array, and review bodies are `{ text, ratings }`. `internalClubs.getSports` resolves to `{ sports }`. Request bodies of `bookings.create`, `bookings.pricePreview`, `bookings.initiatePayment`, `tournaments.join` and `tournaments.initiatePayment` are exact. `InitiatePaymentBody` was split into `BookingPaymentBody` and `TournamentPaymentBody`. `trainings.typed` requires `userId`, `communities.getTournaments` requires `status`, `locations.states` requires `countryId`, and `bookings.listEquipment` requires `startTime` / `endTime` (`internalClubId` is optional). Champions League matches, Team League standings and encounters resolve to objects, not arrays. `PlayerLevel` is now the profile level (`AMATEUR` / `PRO`); camp levels are `CampPlayerLevel`.
- **Two array formats.** Most endpoints comma-join arrays (`entityTypes=COMMUNITY,INTERNAL_CLUB`), while others need repeated keys (`clubIds=1&clubIds=2`). The client picks the right one per endpoint. For `request()`, pass `arrayFormat: "repeat"` when you need it.
- **Analytics need a privileged role.** `analytics.*` and `internalAnalytics.*` are admin / club-owner dashboards; expect `403` otherwise. Each method takes its own params type (`MarketSummaryParams`, `ClubOccupancyParams`, `ClubOccupancyWeeksParams`, `TimeOfDayParams`, `InternalAnalyticsParams`, `GrowthParams`, `TopEntitiesParams`). The server requires `from` / `to` on most of them, though the types leave them optional. Empty-string, `null` and `undefined` values are dropped.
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

### Profile updates

```ts
await pado.users.updateProfile({ firstName: "Jane", countryId: 1, cityId: 2 });
// Admins can update another user: sends PUT /v2/users?user_id=9
await pado.users.updateProfile({ playerLevel: "PRO" }, { userId: 9 });
```

### Bookings and payments

Request bodies are typed after the server's DTOs: required fields are required, and unknown keys are a type error. Use `request()` for fields the types don't list.

```ts
const preview = await pado.bookings.pricePreview({ courtId: 1, startTime, endTime, passId: 4 });
console.log(preview.total, preview.chargeTotal, preview.pass?.minutes);

const { payment_type, data } = await pado.bookings.initiatePayment({ courtId: 1, startTime, endTime });
if (data.paymentUrl) openInBrowser(data.paymentUrl); // payment_type: "monobank", "stripe", "wallet", …

// Cancel one booking (sends ?cancelThisAndFollowing=false, no body)
await pado.bookings.cancel(33);
// Cancel the rest of a recurring series and refund to the wallet
await pado.bookings.cancel(33, { cancelThisAndFollowing: true, refundStatus: "REFUND_WALLET" });
```

### Club reviews

A review scores five criteria. The overall `rating` the server returns is their average.

```ts
const page = await pado.reviews.list("int-12", { page: 1 });
console.log(page.averageRating, page.averageRatings.courts, page.myReview?.text);

await pado.reviews.create("int-12", {
  text: "Great courts",
  ratings: { courts: 5, staff: 4, lockerRooms: 4, value: 4, access: 5 },
});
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
| | `me()` | `GET /v2/auth/me` | `MeResponse` (profile plus `rolesObj`, `platformPermissions`, …) |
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
| | `search(query, { tournamentId?, communityId?, type?, id?, gender?, page?, limit? })` | `GET /v2/users/search` (`tournament_id`, `community_id`) | `UserSearchResponse` (`{ search_result, suggested_users? }`) |
| | `updateProfile(body, { userId? })` | `PUT /v2/users` (`?user_id=` only when given; admins only for another user) | `UserProfile` |
| | `updateRatingScale(scale)` | `PUT /users/rating-scale` | `RatingScaleResponse` (`{ ratingScale }`) |
| | `getRatingGrades()` | `GET /users/rating-grades` | `RatingGradeBand[]` |
| | `updateRating(userId, rating)` | `PUT /users/rating` | `UserRecord` (flat row: `country` / `city` instead of `location`) |
| | `registerDevice({ token })` | `POST /users/device` | `void` |
| | `unregisterDevice({ token })` | `DELETE /users/device` (JSON body) | `void` |
| `questionnaire` | `get({ lang?, block? })` | `GET /questionnaire` (`lang` defaults to the client locale, then `en`; `block` is 1-based) | `Questionnaire` |
| | `submit(answers)` | `POST /questionnaire/submit` (`{ answers: [{ questionId, optionId }] }`) | `QuestionnaireResult` (`{ totalScore, elo, alternativeRating, grade }`) |
| `coaches` | `list({ countryId?, cityId?, country?, city?, rating?, limit?, sorting?, availableFrom?, availableTo?, clubIds?, internalClubIds?, levels?, languages?, page? })` | `GET /v2/coaches` | `Coach[]` |
| | `listAll({ country?, city?, countryId?, cityId?, rating?, sorting?, availableFrom?, availableTo?, clubIds?, internalClubIds?, levels?, languages?, page?, limit? })` | `GET /coaches` | `Coach[]` |
| | `getById(id)` | `GET /coaches/:id` | `CoachDetails` |
| | `getAvailability({ from, to, internalClubId?, coachId?, courtId?, onlyAvailable? })` | `GET /coaches/availability` | `CoachAvailability[]` (`{ coachId, coachName, isAvailable, canBookWithWarning, availabilityMeta, … }`) |
| | `getServicePricing(id)` | `GET /coaches/:id/service-pricing` | `CoachServicePricing[]` |
| `locations` | `countries({ available? })` | `GET /locations/countries` | `LocationCountryItem[]` |
| | `countryStats(countryId)` | `GET /locations/countries/:id/stats` | `CountryStats` (counts, `topPlayers`, `cities`) |
| | `cities({ countryId, stateId?, available? })` | `GET /locations/cities` | `LocationCityItem[]` |
| | `states({ countryId })` | `GET /locations/states` | `LocationStateItem[]` (`{ id, name }`) |
| `clubs` | `list({ countryIds?, cityIds?, countries?, cities?, courtType?, lang? })` | `GET /unified-clubs` (comma-joined arrays) | `Club[]` |
| | `getLocations()` | `GET /v2/unified-clubs/locations` | `ClubLocation[]` |
| | `listPaged({ countries?, cities?, countryIds?, cityIds?, courtType?, lang?, page?, limit? })` | `GET /v2/unified-clubs` (repeated-key arrays) | `PagedResult<Club>` |
| | `priceGrid({ …same as listPaged })` | `GET /unified-clubs/price-grid` | `PagedResult<PriceGridItem>` |
| | `map({ …same filters, no paging defaults })` | `GET /unified-clubs/map` | `ClubMapItem[]` |
| | `getFacilities()` | `GET /unified-clubs/facilities` | `ClubFacility[]` |
| | `listExternal({ lang?, countries?, cities?, countryIds?, cityIds? })` | `GET /clubs` (repeated-key arrays) | `ExternalClubDetails[]` |
| | `getExternalById(id, { lang? })` | `GET /clubs/:id` | `ExternalClubDetails` |
| `internalClubs` | `list({ countries?, cities?, countryIds?, cityIds?, courtType? })` | `GET /internal-clubs` (repeated-key arrays) | `InternalClubDetails[]` |
| | `getById(id)` | `GET /internal-clubs/:id` | `InternalClubDetails` |
| | `getSports(id)` | `GET /internal-clubs/:id/sports` | `InternalClubSports` (`{ sports: Sport[] }`) |
| | `getMarketingConsent(id)` | `GET /internal-clubs/:id/marketing-consent` | `MarketingConsent` (`{ granted, shouldAsk }`) |
| | `setMarketingConsent(id, granted)` | `PATCH /internal-clubs/:id/marketing-consent` | `void` |
| `reviews` | `list(compositeId, { page?, limit? })` | `GET /unified-clubs/:compositeId/reviews` | `ClubReviewsPage` (`{ items, averageRating, reviewsCount, averageRatings, myReview?, meta }`) |
| | `create(compositeId, { text, ratings })` | `POST /unified-clubs/:compositeId/reviews` | `ClubReview` |
| | `update(reviewId, { text, ratings })` | `PUT /unified-clubs/reviews/:id` | `ClubReview` |
| | `delete(reviewId)` | `DELETE /unified-clubs/reviews/:id` | `void` |
| `bookings` | `listForUser(userId)` | `GET /bookings/:userId/bookings` | `Booking[]` |
| | `listForClub({ clubId, from, to, page?, limit?, status?, coachId? })` | `GET /v2/bookings` | `ClubBookingsResponse` (`{ bookings, courtOccupancySummary }`; full bookings for club staff, public view otherwise) |
| | `create({ courtId, startTime, endTime, totalAmount, … })` | `POST /bookings` | `Booking` |
| | `cancel(bookingId, { cancelThisAndFollowing?, refundStatus? })` | `PATCH /bookings/:id/cancel?cancelThisAndFollowing=false` (`{ refundStatus }` body only when given) | `void` |
| | `pricePreview({ courtId?, startTime?, endTime?, playerIds?, coachId?, coachServicePricingId?, isSplitPayment?, passId?, equipments? })` | `POST /bookings/price-preview` | `PricePreview` (`total`, `chargeTotal`, `equipments`, `pass`, …) |
| | `initiatePayment({ courtId, startTime, endTime, … })` | `POST /bookings/initiate-payment` | `PaymentInitiation` (`{ payment_type, data }`) |
| | `listEquipment({ startTime, endTime, internalClubId?, courtId?, sports? })` | `GET /bookings/equipments` | `Equipment[]` |
| `slots` | `available({ clubIds?, date?, duration?, timeFrom?, timeTo?, courtType?, enrollment?, country?, city?, countryId?, cityId?, numberOfCourts?, sport? })` | `GET /slots/available` | `AvailableSlot[]` |
| | `availableV2({ dateFrom, dateTo, clubIds?, duration?, courtType?, enrollment?, sport?, countryId?, cityId?, country?, city?, numberOfCourts? })` | `GET /v2/slots/available` | `AvailableSlotV2[]` |
| `tournaments` | `typed({ type, userId?, communityIds?, dateFrom?, dateTo?, ratingFrom?, ratingTo?, alternativeRatingFrom?, alternativeRatingTo?, format?, enrollment?, countryId?, cityId?, compositeClubId?, entityType?, source?, isFeatured?, includeNotYetVisible?, limit? })` | `GET /v3/tournament/typed` (`communityIds` comma-joined, `format` / `compositeClubId` repeated) | `Tournament[]` |
| | `list({ dateFrom?, dateTo?, ratingFrom?, ratingTo?, alternativeRatingFrom?, alternativeRatingTo?, format?, enrollment?, privacy?, is_created_by_me?, is_show_filled_out?, city?, country?, cityId?, countryId?, compositeClubId?, communityIds?, status?, isFeatured?, limit? })` | `GET /v2/tournament` (`compositeClubId`: string or array) | `TournamentListItem[]` |
| | `getById(id)` | `GET /v2/tournament/:id` | `TournamentDetails` |
| | `getStats(id, { gender? })` | `GET /tournament/:id/stats` | `TournamentStats` (`{ tournamentName, enrollmentType, gender, participants }`) |
| | `getMatches(id)` | `GET /tournament/:id/matches` | `TournamentMatch[]` |
| | `getStreaks(userUuid)` | `GET /v2/tournament/streaks` (by profile `uuid`) | `TournamentStreaks` |
| | `getUserStatistic(userId, { lastMatches? })` | `GET /v2/tournament/user/:id/tournament-statistic` (`lastMatches=10` by default) | `UserTournamentStatistic` |
| | `getUserPartners(userId, { filter? })` | `GET /tournament/user/:id/partners` (`filter`: `won` / `lost` / `draw`) | `TournamentPartner[]` (`{ userId, firstName, lastName, photoLink, rating, alternativeRating, matchesCount, isDeleted }`) |
| | `getUserOpponents(userId, { filter? })` | `GET /tournament/user/:id/opponents` | `TournamentOpponent[]` (same shape) |
| | `join({ tournamentId, player1Id, role, player2Id?, pairId?, squadId?, position?, payment_intent_id?, needsInvoice?, invoiceCompany?, … })` | `POST /tournament/add-player-with-position` | `unknown` |
| | `initiatePayment({ tournamentId, paymentPlayerIds, redirectUrl, source?, isWalletPayment?, pairId? })` | `POST /tournament/initiate-payment` | `PaymentInitiation` (`{ payment_type, data }`) |
| `championsLeague` | `getStandings(id, { phase? })` | `GET /champions-league/:id/standings` | `LeagueStanding[]` (one per group) |
| | `getMatches(id, { include?, stages? })` | `GET /champions-league/:id/matches` (comma-joined arrays) | `ChampionsLeagueMatches` (`{ isPhasedTournament, groupStage?, brackets, phases? }`) |
| | `getPlacements(id)` | `GET /champions-league/:id/placements` | `LeaguePlacement[]` |
| | `getSchedule(tournamentIds)` | `GET /champions-league/schedule` (repeated `tournamentIds`) | `LeagueScheduleEntry[]` |
| `teamLeague` | `getSquads(id)` / `getStandings(id)` / `getPlacements(id)` | `GET /team-league/:id/{squads,standings,placements}` | `TeamLeagueSquad[]` / `TeamLeagueStandings` / `TeamLeaguePlacement[]` |
| | `getEncounters(id, { include?, stages? })` | `GET /team-league/:id/encounters` (comma-joined arrays) | `TeamLeagueEncounters` (`{ groupStage?, brackets }`) |
| `openMatches` | `typed({ type, userId?, communityIds?, limit?, dateFrom?, dateTo?, city?, country?, cityId?, countryId?, compositeClubId? })` | `GET /open-match/typed` (`compositeClubId` repeated) | `OpenMatch[]` |
| `trainings` | `typed({ type, userId, page?, limit?, dateFrom?, dateTo?, coachId?, communityId?, cityId?, countryId?, compositeClubId?, entityType?, format?, level?, languages?, onlyAvailable?, isFeatured? })` | `GET /training/typed` (`compositeClubId` / `languages` repeated) | `Paginated<Training>` |
| `camps` | `typed({ type, page?, limit?, countryId?, cityId?, isFeatured?, communityId?, coachId?, dateFrom?, dateTo?, search?, compositeClubIds? })` | `GET /camps/typed` (`compositeClubIds` repeated) | `Paginated<Camp>` |
| `communities` | `typed({ type, userId?, entityTypes?, countries?, cities?, countryIds?, cityIds?, limit?, isFeatured? })` | `GET /communities/typed` (comma-joined arrays) | `Community[]` |
| | `getById(id, { entityType? })` | `GET /v2/communities/:id` | `CommunityDetails` |
| | `getTournaments(id, { status })` | `GET /v2/communities/:id/tournaments` (`status` required: `active`, `finished`, `all`, `upcoming`, `past`) | `TournamentListItem[]` |
| | `getRaces(id, { entityType? })` | `GET /communities/:id/races` | `CommunityRace[]` (`{ id, communityId, internalClubId, name, startDate, endDate, status }`) |
| | `getPlayers(id, { page?, limit?, ratingType?, query?, entityType?, gender?, raceId?, sortName?, sort? })` | `GET /communities/:id/players` (`page=1&limit=30` by default) | `CommunityPlayer[]` |
| | `getNotificationSettings(id, { entityType? })` | `GET /communities/:id/notifications` | `CommunityNotificationSettings` |
| `wallets` | `get({ userId, communityId?, internalClubId? })` | `GET /wallets` | `Wallet` (`balance`, `currency`, …) |
| `notifications` | `list({ page?, limit?, internalClubId?, sortOrder?, search? })` | `GET /notifications` (`page=1&limit=50` by default) | `NotificationsPage` |
| `chats` | `countUnread({ type?, chat_id? })` | `GET /chats/count-unread` (`type=PERSONAL` by default) | `UnreadCount` (`{ total, chat_total? }`) |
| `assistant` | `getStatus({ channel?, internalClubId? })` | `GET /assistant/status` (`channel=PLAYER_APP` by default; `CRM` needs `internalClubId`) | `AssistantStatus` |
| | `getSuggestions({ channel? })` | `GET /assistant/suggestions` | `{ items: AssistantSuggestion[] }` |
| | `listConversations({ channel?, internalClubId?, page?, limit? })` | `GET /assistant/conversations` | `Paginated<AssistantConversation>` |
| `liveActivities` | `registerPushToStartToken(body)` | `POST /live-activities/push-to-start-token` | `void` |
| | `unregisterPushToStartToken({ deviceId, attributesType })` | `DELETE /live-activities/push-to-start-token` (JSON body) | `void` |
| `analytics` (admin / club-owner only) | `marketSummary(MarketSummaryParams)` | `GET /analytics/market-summary` | `MarketSummary` |
| | `clubOccupancy(ClubOccupancyParams)` / `clubOccupancyDaily(ClubOccupancyParams)` | `GET /analytics/club-occupancy{,/daily}` | `ClubOccupancy` / `ClubOccupancyDaily` (`{ data, total, page, limit }`) |
| | `clubOccupancyWeekly(ClubOccupancyWeeksParams)` / `clubOccupancyComparison(ClubOccupancyWeeksParams)` | `GET /analytics/club-occupancy/{weekly,comparison}` | `ClubOccupancyWeekly` (`{ Monday: 50, … }`) / `AnalyticsData` |
| | `timeOfDay(TimeOfDayParams)` | `GET /analytics/time-of-day` | `TimeOfDayOccupancy` |
| | `locations()` | `GET /analytics/locations` | `AnalyticsLocation[]` |
| | `dateRange({ sources? })` | `GET /analytics/date-range` (comma-joined `sources`) | `AnalyticsDateRange` (`{ minDate, maxDate }`) |
| `internalAnalytics` (admin only) | `locations()` / `dateRange()` | `GET /analytics/internal-clubs/{locations,date-range}` | `AnalyticsLocation[]` / `AnalyticsDateRange` |
| | `platformSize(InternalAnalyticsParams)` / `snapshot(InternalAnalyticsParams)` / `payments(InternalAnalyticsParams)` | `GET /analytics/internal-clubs/{platform-size,snapshot,payments}` | `PlatformSize` / `SnapshotKpi[]` / `PaymentsAnalytics` |
| | `growth(GrowthParams)` | `GET /analytics/internal-clubs/growth` | `GrowthSeries[]` |
| | `topClubs(TopEntitiesParams)` / `topCommunities(TopEntitiesParams)` | `GET /analytics/internal-clubs/{top-clubs,top-communities}` | `TopClubsResponse` (array or `{ data, total, page, limit }`) / `TopCommunities` |

Known `type` values for the `typed()` endpoints:

| Endpoint | `type` |
|---|---|
| `tournaments.typed` | `home_screen`, `home_all`, `communities_upcoming`, `communities_past` |
| `openMatches.typed` | `home_screen`, `invited`, `communities_upcoming`, `communities_past` |
| `communities.typed` | `all`, `my`, `admin`, `trending`, `profile` |
| `trainings.typed` | `home` (`userId` is required) |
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
| `src/types/booking.ts` | `AvailableSlot`, `AvailableSlotV2`, `ClubBookingsResponse`, `ClubBooking`, `CreateBookingBody`, `PricePreviewBody`, `PricePreview`, `BookingPaymentBody`, `PaymentInitiation`, `Equipment`, … |
| `src/types/leagues.ts` | `LeagueStanding`, `ChampionsLeagueMatches`, `LeaguePlacement`, `LeagueScheduleEntry`, `TeamLeagueSquad`, `TeamLeagueStandings`, `TeamLeagueEncounters`, `TeamLeaguePlacement` |
| `src/types/locations.ts` | `LocationCountryItem`, `LocationCityItem`, `CountryStats`, `CitiesParams` |
| `src/types/analytics.ts` | Per-endpoint params (`MarketSummaryParams`, …) and responses (`MarketSummary`, `ClubOccupancy`, …), `TopClubsResponse`, `AnalyticsParams` (loose, legacy) |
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
