# pado-api

Typed, dependency-free TypeScript client for the Pado API (`https://api.pado.app`), reverse-engineered from the Charles capture in `pado-test.chlz/` (iOS app 2.0.6). Works anywhere `fetch` exists (Bun, Node 18+, browsers, React Native).

```ts
import { PadoClient, PadoApiError } from "pado-api";

const pado = new PadoClient({
  accessToken: process.env.PADO_ACCESS_TOKEN,
  refreshToken: process.env.PADO_REFRESH_TOKEN,
  onTokensRefreshed: (tokens) => save(tokens), // persist refreshed tokens
});

const me = await pado.users.me();
const upcoming = await pado.tournaments.typed({ type: "home_screen", userId: me.id });
const clubs = await pado.clubs.list({ countryIds: [10], cityIds: [38] });
for (const club of clubs) console.log(club.type === "internal" ? club.clubName : club.name);

try {
  await pado.communities.getById(171);
} catch (e) {
  if (e instanceof PadoApiError) console.error(e.status, e.body);
}

// Endpoint not wrapped yet?
await pado.request("GET", "/some/path", { query: { page: 1 } });
```

Namespaces: `auth`, `app`, `users`, `coaches`, `clubs`, `bookings`, `tournaments`, `openMatches`, `trainings`, `camps`, `communities`, `wallets`, `notifications`, `chats`, `assistant`, `liveActivities`. All types are exported from the package root (`src/types/`).

On a 401 the client calls `POST /auth/update-tokens` once (refresh token sent as cookie) and retries. No login endpoint was captured, so tokens have to come from the app.

```bash
bun test           # replays every captured request through the client
bun run typecheck  # also checks captured JSON responses against the types
```
