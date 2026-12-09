# Proposal

## Why

`PadoClient` covers only the 37 endpoints seen in one iOS app capture. The pado.app web client calls the same `https://api.pado.app` backend. One of its public JS bundles (`/_next/static/chunks/4971-b8a1dada3b9b275d.js`) holds the web app's whole API layer: about 70 endpoint paths with their HTTP methods and query parameters. That includes login, booking, payments, slot search, leagues, reviews and analytics, none of which the client exposes today. Adding them makes the library useful for real workflows, not only for reading home-screen feeds.

The bundle is minified JavaScript with no TypeScript types. Response shapes are typed only where the bundle's own code shows them (for example `{ items, total, page, limit }`, `search_result`, `bookings`, equipment `isRent`/`maxAvailable`). Every other new response is a placeholder alias marked TODO, to be refined from a future capture.

## What Changes

- **Account & auth**: `POST /v2/auth/login`, `POST /v2/auth/registration`, `POST /auth/logout`, `GET /v2/auth/me`, an OAuth start URL builder for `/auth/google` and `/auth/apple` (`state=web`), SMS phone verification (`/sms/initiate-verification`, `/sms/check-verification-code`), profile update (`PUT /v2/users`) and rating scale (`PUT /users/rating-scale`).
- **Players**: player search `GET /v2/users/search` and extra filters on `GET /v2/users` (`country`, `city`, `search`).
- **Clubs**: paginated `GET /v2/unified-clubs`, `/unified-clubs/map`, `/unified-clubs/price-grid` and `/unified-clubs/facilities`; the legacy `GET /clubs` and `/clubs/:id` (with `lang`); internal clubs (`/internal-clubs`, `/:id`, `/:id/sports`); and marketing consent (`GET`/`PATCH /internal-clubs/:id/marketing-consent`).
- **Club reviews**: list and create (`/unified-clubs/:compositeId/reviews`), update and delete (`/unified-clubs/reviews/:id`).
- **Court booking**: slot search (`/slots/available`, `/v2/slots/available`), club bookings (`GET /v2/bookings`), `POST /bookings`, `PATCH /bookings/:id/cancel`, `POST /bookings/price-preview`, `POST /bookings/initiate-payment`, and `GET /bookings/equipments`.
- **Tournaments**: `GET /v2/tournament` (filters), `/v2/tournament/:id`, `/v2/communities/:id/tournaments`, `/tournament/:id/stats`, `/tournament/:id/matches`, joining (`POST /tournament/add-player-with-position`) and payment (`POST /tournament/initiate-payment`).
- **Leagues**: Champions League (`/champions-league/:id/{standings,matches,placements}`, `/champions-league/schedule`) and Team League (`/team-league/:id/{squads,standings,encounters,placements}`).
- **Coaches**: `GET /coaches`, extra filters on `/v2/coaches` (club ids, levels, languages, page), `/coaches/:id`, `/coaches/availability`, and `/coaches/:id/service-pricing`.
- **Locations**: `/locations/countries`, `/locations/countries/:id/stats`, `/locations/cities`, `/locations/states`.
- **Analytics**: market analytics (`/analytics/{market-summary,club-occupancy,club-occupancy/weekly,club-occupancy/daily,club-occupancy/comparison,time-of-day,locations,date-range}`) and internal-club analytics (`/analytics/internal-clubs/{locations,date-range,platform-size,snapshot,growth,payments,top-clubs,top-communities}`). These probably need an admin or club-owner role.
- **Query encoding**: support for repeated-key array parameters (`clubIds=1&clubIds=2`), which the web endpoints use. Existing endpoints keep comma-joining arrays.
- No breaking changes. Existing methods, signatures and wire formats stay as they are.

## Capabilities

The specs are additive only. The `baseline-current-state` change is complete but not archived, so `openspec/specs/` is empty. To avoid MODIFIED deltas against unarchived specs, every requirement below goes into a new capability. Where a new capability extends behavior that a baseline capability describes (players, coaches, tournaments, http-transport), that is stated in the requirement.

### New Capabilities
- `account-auth`: email login and registration, logout, the authenticated-user endpoint, the OAuth start URL, SMS phone verification, profile and rating-scale updates.
- `player-search`: player search, and the extra filters on the players list.
- `club-catalog`: paginated unified clubs, the clubs map, price grid and facilities, the legacy clubs list and detail, internal clubs and their sports, and marketing consent.
- `club-reviews`: club review list, create, update and delete.
- `court-booking`: available-slot search (v1 and v2), club booking lists, creating, cancelling and price-previewing bookings, booking payments, and rentable equipment.
- `tournament-play`: tournament search and detail, community tournaments, stats and matches, joining, and tournament payments.
- `league-standings`: Champions League and Team League standings, matches and encounters, squads, placements and schedule.
- `coaching`: the coach directory without club filters, extended coach filters, coach detail, availability and service pricing.
- `geo-locations`: countries, country stats, cities and states.
- `analytics`: market analytics and internal-club analytics dashboards.
- `query-encoding`: repeated-key serialization of array query parameters, alongside the existing comma-joined format.

### Modified Capabilities
None. This follows the additive-only decision.

## Impact

- `src/http.ts`: an array-format option for `buildQuery` and `RequestOptions`.
- `src/PadoClient.ts`: new methods on `auth`, `users`, `clubs`, `bookings`, `tournaments`, `coaches`, `communities`, and new namespaces `sms`, `internalClubs`, `reviews`, `slots`, `championsLeague`, `teamLeague`, `locations`, `analytics`. New private `put`/`patch`/`delete` helpers.
- `src/types/*`: new param and response types, including new files `booking.ts`, `leagues.ts`, `locations.ts` and `analytics.ts`. Most responses are placeholder aliases with TODOs.
- Tests: `test/endpoints.test.ts` (or new per-area test files), `test/types.check.ts`.
- Docs: the API tables in `README.md` and `AGENTS.md`, and the endpoint count.
- Write endpoints (bookings, payments, reviews, profile) change real server state. Tests use mock `fetch` only, and no live calls are made against these endpoints.
