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

**node-pado** wraps the Pado backend (`https://api.pado.app`) in one class, `PadoClient`. It covers all **37 endpoints** seen in a Charles Proxy capture of the iOS app (v2.0.6). The request and response types are built from real server responses, not guesses.

- 🧭 **Grouped methods**: `pado.users.getById()`, `pado.communities.getPlayers()`, `pado.tournaments.typed()`, …
- 🧾 **Full types** for every request and response, with autocomplete for known values (sport, format, gender, …). Unknown new values from the server are still accepted.
- 🔄 **Automatic token refresh** on `401`, with a single shared refresh when several requests fail at once, and a callback so you can save the new tokens.
- 🚨 **`PadoApiError`** carrying the status, the parsed error body and the raw `Response`.
- 🔌 **Bring your own `fetch`**: works with Bun, Node 18+, browsers, React Native, mocks and proxies.
- ⏹️ **`AbortSignal`** support on every call.
- 🪝 **`request()`** to call endpoints the client doesn't wrap yet.
- 📦 **No runtime dependencies.**

## 🎬 Demo

```ts
import { PadoClient, PadoApiError } from "node-pado";

const pado = new PadoClient({
  accessToken: process.env.PADO_ACCESS_TOKEN,
  refreshToken: process.env.PADO_REFRESH_TOKEN,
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

Things found while reverse-engineering the API that you would otherwise trip over:

- **Two formats for the same parameter.** `communityIds` is sent as a JSON array of strings (`["171"]`) on `/open-match/typed`, but comma-joined (`171,172`) on `/v3/tournament/typed`. The client takes `number[]` in both places and formats it correctly.
- **`/unified-clubs` is huge.** Without filters it returns about 5 MB of JSON (1,700+ clubs). Always pass `countryIds` / `cityIds`.
- **Two kinds of club.** `type: "internal"` clubs (bookable in Pado) have `clubName`, `rules`, `priceSlots`. `type: "external"` clubs have `name`, `numberCourts`, `bookingUrl`, `source`. Check `club.type` before reading club-specific fields.
- **No login endpoint.** The capture doesn't include a login request, so you have to take the access and refresh tokens from an existing app session. The refresh token is sent as a `refreshToken` **cookie**. Browsers don't let scripts set the `Cookie` header, so in browsers the client uses `credentials: "include"` instead.
- **Refresh response is unconfirmed.** Only a `403` was captured for `POST /auth/update-tokens`. The client reads `accessToken` from the response body and `refreshToken` from the body or the `Set-Cookie` header.
- **Placeholder types.** `Booking`, `OpenMatch`, `Training`, `CommunityRace` and `AssistantConversation` are typed as `Record<string, unknown>`, because the capture only ever returned empty lists for them.
- **Web types needed in your tsconfig.** `Response`, `AbortSignal` and friends come from `"lib": ["DOM"]`, `@types/node` (v18+) or `@types/bun`. Without one of them these show up as unknown.
- **The client presents itself as the iOS app.** It sends `app-version: 2.0.6`, `app-locale: en` and `user-type: ios`, like the app does. All three can be changed in the options.

## 📦 Installation

```bash
git clone http://github.com/gebeto/node-pado
cd node-pado
bun install
```

Use it from another project:

```bash
bun add ../node-pado          # local path
# or: bun add git+https://<your-git-host>/node-pado.git
```

…or just copy `src/` into your app; it has no dependencies.

Make sure the consuming project's `tsconfig.json` includes web types:

```jsonc
{ "compilerOptions": { "lib": ["ESNext", "DOM", "DOM.Iterable"] } }
```

## 🚀 Usage

### Options

```ts
const pado = new PadoClient({ accessToken, refreshToken, /* … */ });
```

| Option | Default | Description |
|---|---|---|
| `accessToken` | — | JWT sent as `Authorization: Bearer …` |
| `refreshToken` | — | JWT sent as the `refreshToken` cookie, used for refresh |
| `baseUrl` | `https://api.pado.app` | API origin |
| `appVersion` | `2.0.6` | `app-version` header |
| `locale` | `en` | `app-locale` header and default `lang` |
| `userType` | `ios` | `user-type` header |
| `headers` | `{}` | Extra headers sent with every request |
| `fetch` | `globalThis.fetch` | Your own fetch implementation |
| `autoRefresh` | `true` | On `401`, refresh tokens once and retry |
| `sendCookieHeader` | `true` outside browsers | Send the refresh token as a `Cookie` header |
| `onTokensRefreshed` | — | `(tokens) => void`, called after a refresh so you can save the new tokens |

### Tokens

```ts
const pado = new PadoClient({
  ...(await loadTokens()),
  onTokensRefreshed: (tokens) => saveTokens(tokens),
});

pado.setTokens({ accessToken: "…" }); // replace at any time
pado.getTokens();                      // { accessToken, refreshToken }
pado.currentUserId;                    // number, from the JWT `sub` claim
pado.tokenPayload;                     // { sub, email, role, iat, exp }
pado.socketUrl();                      // wss://api.pado.app/socket.io/?transport=websocket&token=…
```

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
| `app` | `getSoftUpdate({ lang? })` | `GET /soft-update` | `SoftUpdate` |
| | `getNews({ page?, limit?, countryId?, cityId? })` | `GET /app-news` | `Paginated<AppNews>` |
| | `getConfig(key)` | `GET /app-config/:key` | `AppConfigValue<T>` |
| | `getPublicVisibilityMinCommunitySize()` | `GET /app-config/public-visibility-min-community-size` | `AppConfigValue<number>` |
| | `getCurrencies()` | `GET /settings/currencies` | `Currency[]` |
| `users` | `getById(id)` | `GET /v2/users/:id` | `User` |
| | `me()` | `GET /v2/users/:currentUserId` | `User` |
| | `list({ countryId?, cityId?, page?, limit? })` | `GET /v2/users` | `UserListItem[]` |
| | `registerDevice({ token })` | `POST /users/device` | `void` |
| `coaches` | `list({ countryId?, cityId?, rating?, limit?, sorting? })` | `GET /v2/coaches` | `Coach[]` |
| `clubs` | `list({ countryIds?, cityIds? })` | `GET /unified-clubs` | `Club[]` |
| | `getLocations()` | `GET /v2/unified-clubs/locations` | `ClubLocation[]` |
| `bookings` | `listForUser(userId)` | `GET /bookings/:userId/bookings` | `Booking[]` |
| `tournaments` | `typed({ type, userId?, communityIds? })` | `GET /v3/tournament/typed` | `Tournament[]` |
| `openMatches` | `typed({ type, userId?, communityIds?, limit? })` | `GET /open-match/typed` | `OpenMatch[]` |
| `trainings` | `typed({ type, userId?, page?, limit? })` | `GET /training/typed` | `Paginated<Training>` |
| `camps` | `typed({ type, page?, limit?, countryId?, cityId?, isFeatured? })` | `GET /camps/typed` | `Paginated<Camp>` |
| `communities` | `typed({ type, entityTypes?, countryIds?, cityIds?, limit? })` | `GET /communities/typed` | `Community[]` |
| | `getById(id, { entityType? })` | `GET /v2/communities/:id` | `CommunityDetails` |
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
| `src/types/common.ts` | `Paginated<T>`, `PaginationMeta`, `Currency`, `Location`, `Coordinates`, `WorkingHours`, `RatingObj`, `ApiErrorBody`, `Sport`, `Gender`, `CourtType`, `Deuce`, `Visibility`, … |
| `src/types/users.ts` | `User`, `UserListItem`, `UserSummary`, `JwtPayload` |
| `src/types/clubs.ts` | `Club`, `InternalClub`, `ExternalClub`, `Court`, `PriceSlot`, `ClubRules`, `ClubLocation`, `TournamentClub` |
| `src/types/tournaments.ts` | `Tournament`, `TournamentBase`, `TournamentPlayer`, `PaymentObj`, `Recurrence`, `RecurringTemplate` |
| `src/types/communities.ts` | `Community`, `CommunityDetails`, `CommunityPlayer`, `CommunityAdmin`, `CommunityRules`, `CommunityChat` |
| `src/types/misc.ts` | `Coach`, `Camp`, `AppNews`, `Notification`, `NotificationsPage`, `Wallet`, `SoftUpdate`, `AssistantStatus`, `PushToStartTokenBody`, `PadoTokens`, … |

## 🗂️ Project Structure

```text
.
├── index.ts                  # package entry → src/index.ts
├── src/
│   ├── PadoClient.ts         # the client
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
