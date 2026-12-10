// Additional endpoints. Mock fetch and placeholder data only.
import { describe, expect, test } from "bun:test";
import { AnonymousSession, PadoApiError, TokenSession } from "../index.ts";
import { fakeJwt, json, mockClient, q, tokens } from "./helpers.ts";

const empty = (status = 201) => new Response(null, { status });

// ---------------------------------------------------------------------------
// account-auth
// ---------------------------------------------------------------------------

describe("account-auth", () => {
  test("login posts JSON without Authorization", async () => {
    const { client, call } = mockClient(tokens({ accessToken: fakeJwt() }));
    const body = { email: "user@example.com", password: "secret" };
    await client.auth.login(body);
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/v2/auth/login");
    expect(call().body).toEqual(body);
    expect(call().headers.authorization).toBeUndefined();
  });

  test("registration posts JSON without Authorization", async () => {
    const { client, call } = mockClient(tokens({ accessToken: fakeJwt() }));
    const body = { email: "user@example.com", password: "secret", firstName: "Test" };
    await client.auth.register(body);
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/v2/auth/registration");
    expect(call().body).toEqual(body);
    expect(call().headers.authorization).toBeUndefined();
  });

  const creds = { email: "user@example.com", password: "secret" };

  test("tokens in body are returned, not stored", async () => {
    const { client } = mockClient({}, [json({ accessToken: "A", refreshToken: "R" })]);
    const res = await client.auth.login(creds);
    expect(res.tokens).toEqual({ accessToken: "A", refreshToken: "R" });
    expect(client.session.getTokens()).toEqual({});
  });

  test("server token format: access_token in body, refresh token in HttpOnly cookie", async () => {
    const { client } = mockClient({}, [
      json(
        { access_token: "A", user: { id: 1 } },
        {
          headers: {
            "set-cookie": "refreshToken=R; Path=/; HttpOnly; Secure; SameSite=Strict",
          },
        },
      ),
    ]);
    const res = await client.auth.login(creds);
    expect(res.tokens).toEqual({ accessToken: "A", refreshToken: "R" });
  });

  test("snake-case access token wins over camelCase", async () => {
    const { client } = mockClient({}, [json({ access_token: "A1", accessToken: "A2" })]);
    const res = await client.auth.login(creds);
    expect(res.tokens.accessToken).toBe("A1");
  });

  test("login resolves to the body as sent plus tokens", async () => {
    const { client } = mockClient({}, [json({ access_token: "A", user: { id: 1 } })]);
    const res = await client.auth.login(creds);
    expect(res).toEqual({
      access_token: "A",
      user: { id: 1 },
      tokens: { accessToken: "A", refreshToken: undefined },
    } as never);
  });

  test("refresh token from Set-Cookie", async () => {
    const { client } = mockClient({}, [
      json({ accessToken: "A" }, { headers: { "set-cookie": "refreshToken=R; Path=/" } }),
    ]);
    const res = await client.auth.register(creds);
    expect(res.tokens.refreshToken).toBe("R");
  });

  test("no tokens in response yields empty tokens", async () => {
    const { client } = mockClient({}, [json({})]);
    const res = await client.auth.login(creds);
    expect(res.tokens.accessToken).toBeUndefined();
    expect(res.tokens.refreshToken).toBeUndefined();
  });

  test("login on an anonymous client keeps it anonymous", async () => {
    const { client } = mockClient({}, [json({ access_token: "A", user: { id: 1 } })]);
    const before = client.session;
    await client.auth.login(creds);
    expect(client.session).toBe(before);
    expect(client.session).toBeInstanceOf(AnonymousSession);
    expect(client.session.getTokens()).toEqual({});
  });

  test("login leaves the active session untouched", async () => {
    let called = 0;
    const { client } = mockClient(
      tokens({ accessToken: "A0", refreshToken: "R0", onTokensRefreshed: () => called++ }),
      [json({ access_token: "A" })],
    );
    await client.auth.login(creds);
    expect(client.session.getTokens()).toEqual({ accessToken: "A0", refreshToken: "R0" });
    expect(called).toBe(0);
  });

  test("session built from the login result signs the client in", async () => {
    const { client, call } = mockClient({}, [
      json({ access_token: "A" }, { headers: { "set-cookie": "refreshToken=R; Path=/; HttpOnly" } }),
    ]);
    const res = await client.auth.login(creds);
    client.setSession(new TokenSession(res.tokens));
    await client.app.getCurrencies();
    expect(call().headers.authorization).toBe("Bearer A");
    expect(call().headers.cookie).toBe("refreshToken=R");
  });

  test("failed login throws without refresh", async () => {
    const { client, calls } = mockClient(
      tokens({ accessToken: "old", refreshToken: "oldR" }),
      [json({ statusCode: 401, message: "Unauthorized" }, { status: 401 })],
    );
    const err = await client.auth.login(creds).catch((e) => e);
    expect(err).toBeInstanceOf(PadoApiError);
    expect((err as PadoApiError).status).toBe(401);
    expect(calls).toHaveLength(1);
    expect(client.session.getTokens()).toEqual({ accessToken: "old", refreshToken: "oldR" });
  });

  test("logout sends Bearer and clears the same session", async () => {
    const access = fakeJwt();
    const { client, call } = mockClient(tokens({ accessToken: access, refreshToken: "R" }), [empty()]);
    const session = client.session;
    await client.auth.logout();
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/auth/logout");
    expect(call().headers.authorization).toBe(`Bearer ${access}`);
    expect(client.session).toBe(session);
    expect(client.session.getTokens()).toEqual({ accessToken: undefined, refreshToken: undefined });
  });

  test("failed logout keeps tokens", async () => {
    const { client } = mockClient(tokens({ accessToken: "A", refreshToken: "R" }), [
      json({ statusCode: 500, message: "boom" }, { status: 500 }),
    ]);
    await expect(client.auth.logout()).rejects.toBeInstanceOf(PadoApiError);
    expect(client.session.getTokens()).toEqual({ accessToken: "A", refreshToken: "R" });
  });

  test("auth.me", async () => {
    const access = fakeJwt();
    const { client, call } = mockClient(tokens({ accessToken: access }));
    await client.auth.me();
    expect(call().method).toBe("GET");
    expect(call().path).toBe("/v2/auth/me");
    expect(call().headers.authorization).toBe(`Bearer ${access}`);
  });

  test("oauthUrl builds the start URL without a request", () => {
    const { client, calls } = mockClient();
    expect(client.auth.oauthUrl("google")).toBe("https://api.pado.app/auth/google?state=web");
    expect(client.auth.oauthUrl("apple", { state: "app" })).toBe(
      "https://api.pado.app/auth/apple?state=app",
    );
    expect(calls).toHaveLength(0);

    const stage = mockClient({ baseUrl: "https://api-stage.pado.app/" });
    expect(stage.client.auth.oauthUrl("apple")).toBe(
      "https://api-stage.pado.app/auth/apple?state=web",
    );
  });

  test("sms initiate with trimmed phone or empty body", async () => {
    const { client, call } = mockClient();
    await client.sms.initiateVerification({ phone: " +100000000 " });
    expect(call().path).toBe("/sms/initiate-verification");
    expect(call().body).toEqual({ phone: "+100000000" });
    await client.sms.initiateVerification();
    expect(call().body).toEqual({});
    await client.sms.initiateVerification({ phone: "   " });
    expect(call().body).toEqual({});
  });

  test("sms check code", async () => {
    const { client, call } = mockClient();
    await client.sms.checkVerificationCode("1234");
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/sms/check-verification-code");
    expect(call().body).toEqual({ code: "1234" });
  });

  test("sms check resolves to the verified phone result", async () => {
    const { client } = mockClient({}, [
      json({ message: "ok", phoneNumber: "+100000000" }, { status: 201 }),
    ]);
    const res = await client.sms.checkVerificationCode("1234");
    expect(res).toEqual({ message: "ok", phoneNumber: "+100000000" });
  });

  test("onboarding profile update sends location, rating and phone", async () => {
    const { client, call } = mockClient();
    const body = { countryId: 1, cityId: 2, rating: 1000, phone: "+100000000" };
    await client.users.updateProfile(body);
    expect(call().method).toBe("PUT");
    expect(call().path).toBe("/v2/users");
    expect(call().body).toEqual(body);
  });

  test("rating scale resolves to the saved scale", async () => {
    const { client } = mockClient({}, [json({ ratingScale: "ELO" })]);
    expect(await client.users.updateRatingScale("ELO")).toEqual({ ratingScale: "ELO" });
  });

  test("profile update", async () => {
    const { client, call } = mockClient();
    await client.users.updateProfile({ firstName: "Test" });
    expect(call().method).toBe("PUT");
    expect(call().path).toBe("/v2/users");
    expect(call().body).toEqual({ firstName: "Test" });
  });

  test("rating scale", async () => {
    const { client, call } = mockClient();
    await client.users.updateRatingScale("ELO");
    expect(call().method).toBe("PUT");
    expect(call().path).toBe("/users/rating-scale");
    expect(call().body).toEqual({ ratingScale: "ELO" });
  });
});

// ---------------------------------------------------------------------------
// player-search
// ---------------------------------------------------------------------------

describe("player-search", () => {
  test("search defaults", async () => {
    const { client, call } = mockClient({}, [json({ search_result: [{ id: 1 }] })]);
    expect(await client.users.search("anna")).toEqual({ search_result: [{ id: 1 }] });
    expect(call().path).toBe("/v2/users/search");
    expect(call().query).toEqual(q({ query: "anna", page: 1, limit: 20 }));
  });

  test("search scoped to a tournament", async () => {
    const { client, call } = mockClient();
    await client.users.search("anna", { tournamentId: 9 });
    expect(call().query).toContainEqual(["tournament_id", "9"]);
  });

  test("list text filters", async () => {
    const { client, call } = mockClient();
    await client.users.list({ search: "anna", city: "Lviv" });
    expect(call().query).toEqual(q({ city: "Lviv", search: "anna" }));
  });

  test("list ignores empty search", async () => {
    const { client, call } = mockClient();
    await client.users.list({ search: "" });
    expect(call().path).toBe("/v2/users");
    expect(call().url.search).toBe("");
  });
});

// ---------------------------------------------------------------------------
// club-catalog
// ---------------------------------------------------------------------------

describe("club-catalog", () => {
  test("listPaged defaults", async () => {
    const page = { items: [], total: 0, page: 1, limit: 12 };
    const { client, call } = mockClient({}, [json(page)]);
    expect(await client.clubs.listPaged()).toEqual(page);
    expect(call().path).toBe("/v2/unified-clubs");
    expect(call().query).toEqual(q({ page: 1, limit: 12 }));
  });

  test("listPaged repeats city ids", async () => {
    const { client, call } = mockClient();
    await client.clubs.listPaged({ cityIds: [3, 4], limit: 100 });
    expect(call().url.search).toContain("cityIds=3&cityIds=4");
    expect(call().query).toContainEqual(["limit", "100"]);
  });

  test("listPaged drops empty filter arrays", async () => {
    const { client, call } = mockClient();
    await client.clubs.listPaged({ countryIds: [] });
    expect(call().url.searchParams.has("countryIds")).toBe(false);
  });

  test("priceGrid shares params and defaults", async () => {
    const { client, call } = mockClient();
    await client.clubs.priceGrid({ page: 2, countries: ["Poland"] });
    expect(call().path).toBe("/unified-clubs/price-grid");
    expect(call().query).toEqual(q({ page: 2, limit: 12, countries: "Poland" }));
  });

  test("map has no paging defaults", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.clubs.map({ countryIds: [1] });
    expect(call().path).toBe("/unified-clubs/map");
    expect(call().url.search).toBe("?countryIds=1");
  });

  test("facilities", async () => {
    const { client, call } = mockClient();
    await client.clubs.getFacilities();
    expect(call().path).toBe("/unified-clubs/facilities");
    expect(call().url.search).toBe("");
  });

  test("external club list and detail", async () => {
    const { client, calls } = mockClient();
    await client.clubs.getExternalById(10, { lang: "uk" });
    await client.clubs.listExternal();
    expect(calls[0]?.url).toBe("https://api.pado.app/clubs/10?lang=uk");
    expect(calls[1]?.url).toBe("https://api.pado.app/clubs");
  });

  test("internal clubs", async () => {
    const { client, calls } = mockClient();
    await client.internalClubs.getSports(5);
    await client.internalClubs.getById(5);
    await client.internalClubs.list();
    expect(calls.map((c) => c.url)).toEqual([
      "https://api.pado.app/internal-clubs/5/sports",
      "https://api.pado.app/internal-clubs/5",
      "https://api.pado.app/internal-clubs",
    ]);
  });

  test("marketing consent get and set", async () => {
    const { client, call } = mockClient({}, [json({ granted: false }), empty(200)]);
    expect(await client.internalClubs.getMarketingConsent(5)).toEqual({ granted: false });
    expect(call().path).toBe("/internal-clubs/5/marketing-consent");
    expect(await client.internalClubs.setMarketingConsent(5, true)).toBeUndefined();
    expect(call().method).toBe("PATCH");
    expect(call().path).toBe("/internal-clubs/5/marketing-consent");
    expect(call().body).toEqual({ granted: true });
  });
});

// ---------------------------------------------------------------------------
// club-reviews
// ---------------------------------------------------------------------------

describe("club-reviews", () => {
  test("list", async () => {
    const { client, calls } = mockClient();
    await client.reviews.list("int-12", { page: 1 });
    expect(calls[0]?.url).toBe("https://api.pado.app/unified-clubs/int-12/reviews?page=1");
  });

  test("create", async () => {
    const { client, call } = mockClient();
    await client.reviews.create("ext-3", { rating: 5, text: "Nice" });
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/unified-clubs/ext-3/reviews");
    expect(call().body).toEqual({ rating: 5, text: "Nice" });
  });

  test("update", async () => {
    const { client, call } = mockClient();
    await client.reviews.update(77, { rating: 4 });
    expect(call().method).toBe("PUT");
    expect(call().path).toBe("/unified-clubs/reviews/77");
    expect(call().body).toEqual({ rating: 4 });
  });

  test("delete", async () => {
    const { client, call } = mockClient({}, [empty(200)]);
    expect(await client.reviews.delete(77)).toBeUndefined();
    expect(call().method).toBe("DELETE");
    expect(call().path).toBe("/unified-clubs/reviews/77");
    expect(call().init.body).toBeUndefined();
  });

  test("composite id is URL-encoded", async () => {
    const { client, call } = mockClient();
    await client.reviews.list("a/b");
    expect(call().url.pathname).toBe("/unified-clubs/a%2Fb/reviews");
  });
});

// ---------------------------------------------------------------------------
// court-booking
// ---------------------------------------------------------------------------

describe("court-booking", () => {
  test("slots v1 with repeated club ids", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.slots.available({ clubIds: [1, 2], date: "2026-01-10", duration: 90 });
    expect(call().path).toBe("/slots/available");
    expect(call().url.search).toBe("?clubIds=1&clubIds=2&date=2026-01-10&duration=90");
  });

  test("slots v2 city-wide", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.slots.availableV2({
      dateFrom: "2026-01-10",
      dateTo: "2026-01-11",
      countryId: 1,
      cityId: 2,
    });
    expect(call().path).toBe("/v2/slots/available");
    expect(call().query).toEqual(
      q({ cityId: 2, countryId: 1, dateFrom: "2026-01-10", dateTo: "2026-01-11" }),
    );
  });

  test("club bookings", async () => {
    const res = { bookings: [{ id: 1 }] };
    const { client, call } = mockClient({}, [json(res)]);
    const params = { clubId: 5, from: "2026-01-10T00:00:00Z", to: "2026-01-11T00:00:00Z" };
    expect(await client.bookings.listForClub(params)).toEqual(res);
    expect(call().path).toBe("/v2/bookings");
    expect(call().query).toEqual(q(params));
  });

  test("create booking", async () => {
    const { client, call } = mockClient();
    const body = { courtId: 1, startTime: "2026-01-10T10:00:00Z", endTime: "2026-01-10T11:30:00Z" };
    await client.bookings.create(body);
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/bookings");
    expect(call().body).toEqual(body);
  });

  test("cancel booking", async () => {
    const { client, call } = mockClient({}, [empty(200)]);
    expect(await client.bookings.cancel(33)).toBeUndefined();
    expect(call().method).toBe("PATCH");
    expect(call().path).toBe("/bookings/33/cancel");
    expect(call().init.body).toBeUndefined();
  });

  test("price preview with equipment", async () => {
    const { client, call } = mockClient();
    const body = {
      courtId: 1,
      startTime: "s",
      endTime: "e",
      equipments: [{ equipmentId: 2, quantity: 1 }],
    };
    await client.bookings.pricePreview(body);
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/bookings/price-preview");
    expect(call().body).toEqual(body);
  });

  test("initiate payment", async () => {
    const { client, call } = mockClient();
    await client.bookings.initiatePayment({ bookingId: 33 });
    expect(call().path).toBe("/bookings/initiate-payment");
    expect(call().body).toEqual({ bookingId: 33 });
  });

  test("equipment: court takes precedence", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.bookings.listEquipment({ internalClubId: 5, courtId: 9, sports: ["padel"] });
    expect(call().path).toBe("/bookings/equipments");
    expect(call().query).toEqual(q({ courtId: 9, internalClubId: 5 }));
  });

  test("equipment: sports comma-joined", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.bookings.listEquipment({ internalClubId: 5, sports: ["padel", "tennis"] });
    expect(call().url.search).toBe("?internalClubId=5&sports=padel%2Ctennis");
  });

  test("equipment: hidden items returned", async () => {
    const items = [
      { id: 1, name: "Racket", isVisible: true },
      { id: 2, name: "Balls", isVisible: false },
    ];
    const { client } = mockClient({}, [json(items)]);
    const res = await client.bookings.listEquipment({ internalClubId: 5 });
    expect(res).toEqual(items);
  });
});

// ---------------------------------------------------------------------------
// tournament-play
// ---------------------------------------------------------------------------

describe("tournament-play", () => {
  test("search with flags", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.tournaments.list({
      privacy: "all",
      is_show_filled_out: true,
      dateFrom: "2026-01-10",
      status: "created,in_progress,draw",
      limit: 12,
    });
    expect(call().path).toBe("/v2/tournament");
    expect(call().query).toEqual(
      q({
        privacy: "all",
        is_show_filled_out: true,
        dateFrom: "2026-01-10",
        status: "created,in_progress,draw",
        limit: 12,
      }),
    );
  });

  test("search without filters", async () => {
    const { client, calls } = mockClient({}, [json([])]);
    await client.tournaments.list();
    expect(calls[0]?.url).toBe("https://api.pado.app/v2/tournament");
  });

  test("comma communities and repeated formats", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.tournaments.list({ communityIds: [171, 172], format: ["americano", "mexicano"] });
    expect(call().url.search).toContain("communityIds=171%2C172");
    expect(call().url.search).toContain("format=americano&format=mexicano");
  });

  test("detail", async () => {
    const { client, call } = mockClient();
    await client.tournaments.getById(500);
    expect(call().path).toBe("/v2/tournament/500");
  });

  test("community tournaments", async () => {
    const { client, calls } = mockClient({}, [json([]), json([])]);
    await client.communities.getTournaments(171, { status: "finished" });
    await client.communities.getTournaments(171);
    expect(calls[0]?.url).toBe("https://api.pado.app/v2/communities/171/tournaments?status=finished");
    expect(calls[1]?.url).toBe("https://api.pado.app/v2/communities/171/tournaments");
  });

  test("stats and matches", async () => {
    const { client, calls } = mockClient({}, [json({}), json([])]);
    await client.tournaments.getStats(500, { gender: "female" });
    await client.tournaments.getMatches(500);
    expect(calls[0]?.url).toBe("https://api.pado.app/tournament/500/stats?gender=female");
    expect(calls[1]?.url).toBe("https://api.pado.app/tournament/500/matches");
  });

  test("join", async () => {
    const { client, call } = mockClient();
    await client.tournaments.join({ tournamentId: 500, position: 1 });
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/tournament/add-player-with-position");
    expect(call().body).toEqual({ tournamentId: 500, position: 1 });
  });

  test("initiate payment", async () => {
    const { client, call } = mockClient();
    await client.tournaments.initiatePayment({ tournamentId: 500 });
    expect(call().path).toBe("/tournament/initiate-payment");
    expect(call().body).toEqual({ tournamentId: 500 });
  });
});

// ---------------------------------------------------------------------------
// league-standings
// ---------------------------------------------------------------------------

describe("league-standings", () => {
  test("champions league views", async () => {
    const { client, calls } = mockClient();
    await client.championsLeague.getStandings(500);
    await client.championsLeague.getMatches(500);
    await client.championsLeague.getPlacements(500);
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual([
      "/champions-league/500/standings",
      "/champions-league/500/matches",
      "/champions-league/500/placements",
    ]);
  });

  test("champions league schedule", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.championsLeague.getSchedule([500, 501]);
    expect(call().path).toBe("/champions-league/schedule");
    expect(call().url.search).toBe("?tournamentIds=500&tournamentIds=501");
  });

  test("team league views", async () => {
    const { client, calls } = mockClient();
    await client.teamLeague.getSquads(600);
    await client.teamLeague.getStandings(600);
    await client.teamLeague.getEncounters(600);
    await client.teamLeague.getPlacements(600);
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual([
      "/team-league/600/squads",
      "/team-league/600/standings",
      "/team-league/600/encounters",
      "/team-league/600/placements",
    ]);
  });
});

// ---------------------------------------------------------------------------
// coaching
// ---------------------------------------------------------------------------

describe("coaching", () => {
  test("unscoped directory", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.coaches.listAll({ city: "Lviv", languages: ["en", "uk"], rating: 4.5 });
    expect(call().path).toBe("/coaches");
    expect(call().url.search).toBe("?city=Lviv&languages=en&languages=uk&rating=4.5");
  });

  test("club-scoped filters keep one-decimal rating", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.coaches.list({ internalClubIds: [5, 6], rating: 0 });
    expect(call().path).toBe("/v2/coaches");
    expect(call().url.search).toContain("internalClubIds=5&internalClubIds=6");
    expect(call().query).toContainEqual(["rating", "0.0"]);
  });

  test("detail, availability, pricing", async () => {
    const { client, calls } = mockClient();
    await client.coaches.getById(8);
    await client.coaches.getAvailability({
      from: "2026-01-10",
      to: "2026-01-11",
      coachId: 8,
      onlyAvailable: true,
    });
    await client.coaches.getServicePricing(8);
    expect(new URL(calls[0]!.url).pathname).toBe("/coaches/8");
    const avail = new URL(calls[1]!.url);
    expect(avail.pathname).toBe("/coaches/availability");
    expect([...avail.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b))).toEqual(
      q({ coachId: 8, from: "2026-01-10", onlyAvailable: true, to: "2026-01-11" }),
    );
    expect(new URL(calls[2]!.url).pathname).toBe("/coaches/8/service-pricing");
  });
});

// ---------------------------------------------------------------------------
// geo-locations
// ---------------------------------------------------------------------------

describe("geo-locations", () => {
  test("countries", async () => {
    const { client, calls } = mockClient({}, [json([]), json([])]);
    await client.locations.countries({ available: "available" });
    await client.locations.countries();
    expect(calls[0]?.url).toBe("https://api.pado.app/locations/countries?available=available");
    expect(calls[1]?.url).toBe("https://api.pado.app/locations/countries");
  });

  test("country stats", async () => {
    const { client, call } = mockClient();
    await client.locations.countryStats(1);
    expect(call().path).toBe("/locations/countries/1/stats");
  });

  test("cities", async () => {
    const { client, call } = mockClient({}, [json([])]);
    await client.locations.cities({ countryId: 1 });
    expect(call().path).toBe("/locations/cities");
    expect(call().url.search).toBe("?countryId=1");
  });

  test("states", async () => {
    const { client, calls } = mockClient({}, [json([])]);
    await client.locations.states();
    expect(calls[0]?.url).toBe("https://api.pado.app/locations/states");
  });
});

// ---------------------------------------------------------------------------
// analytics
// ---------------------------------------------------------------------------

describe("analytics", () => {
  test("blank filters are dropped", async () => {
    const { client, call } = mockClient();
    await client.analytics.marketSummary({ country: "", city: "Lviv", x: null });
    expect(call().path).toBe("/analytics/market-summary");
    expect(call().url.search).toBe("?city=Lviv");
  });

  test("market endpoint paths", async () => {
    const { client, calls } = mockClient();
    await client.analytics.clubOccupancyWeekly();
    await client.analytics.clubOccupancy({ a: 1 });
    await client.analytics.clubOccupancyComparison({ a: 1 });
    await client.analytics.timeOfDay({ a: 1 });
    await client.analytics.locations();
    expect(calls[0]?.url).toBe("https://api.pado.app/analytics/club-occupancy/weekly");
    expect(calls.slice(1).map((c) => new URL(c.url).pathname)).toEqual([
      "/analytics/club-occupancy",
      "/analytics/club-occupancy/comparison",
      "/analytics/time-of-day",
      "/analytics/locations",
    ]);
  });

  test("daily occupancy", async () => {
    const { client, call } = mockClient();
    await client.analytics.clubOccupancyDaily({ dateFrom: "2026-01-01", dateTo: "2026-01-31" });
    expect(call().path).toBe("/analytics/club-occupancy/daily");
    expect(call().query).toEqual(q({ dateFrom: "2026-01-01", dateTo: "2026-01-31" }));
  });

  test("date range sources comma-joined", async () => {
    const { client, call } = mockClient();
    await client.analytics.dateRange({ sources: ["playtomic", "pado"] });
    expect(call().path).toBe("/analytics/date-range");
    expect(call().url.search).toBe("?sources=playtomic%2Cpado");
  });

  test("internal endpoint paths", async () => {
    const { client, calls } = mockClient();
    await client.internalAnalytics.locations();
    await client.internalAnalytics.dateRange();
    await client.internalAnalytics.platformSize();
    await client.internalAnalytics.snapshot();
    await client.internalAnalytics.growth();
    await client.internalAnalytics.payments();
    await client.internalAnalytics.topCommunities();
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual(
      ["locations", "date-range", "platform-size", "snapshot", "growth", "payments", "top-communities"].map(
        (p) => `/analytics/internal-clubs/${p}`,
      ),
    );
  });

  test("top clubs page, raw array passes through", async () => {
    const { client, call } = mockClient({}, [json([{ id: 1 }])]);
    expect(await client.internalAnalytics.topClubs({ page: 2, limit: 10 })).toEqual([{ id: 1 }]);
    expect(call().path).toBe("/analytics/internal-clubs/top-clubs");
    expect(call().query).toEqual(q({ page: 2, limit: 10 }));
  });
});

// ---------------------------------------------------------------------------
// player-rating
// ---------------------------------------------------------------------------

describe("player-rating", () => {
  test("questionnaire defaults lang to en", async () => {
    const { client, call } = mockClient();
    await client.questionnaire.get();
    expect(call().method).toBe("GET");
    expect(call().path).toBe("/questionnaire");
    expect(call().query).toEqual(q({ lang: "en" }));
  });

  test("questionnaire uses the client locale", async () => {
    const { client, call } = mockClient({ locale: "uk" });
    await client.questionnaire.get();
    expect(call().query).toEqual(q({ lang: "uk" }));
  });

  test("questionnaire with explicit lang", async () => {
    const { client, call } = mockClient();
    await client.questionnaire.get({ lang: "uk" });
    expect(call().query).toEqual(q({ lang: "uk" }));
  });

  test("submit answers", async () => {
    const result = { totalScore: 9, elo: 1300, alternativeRating: 2400, grade: "C-" };
    const { client, call } = mockClient({}, [json(result, { status: 201 })]);
    const res = await client.questionnaire.submit([{ questionId: 1, optionId: 3 }]);
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/questionnaire/submit");
    expect(call().body).toEqual({ answers: [{ questionId: 1, optionId: 3 }] });
    expect(res).toEqual(result);
  });

  test("fetch grade bands", async () => {
    const { client, call } = mockClient();
    await client.users.getRatingGrades();
    expect(call().method).toBe("GET");
    expect(call().path).toBe("/users/rating-grades");
    expect(call().query).toEqual([]);
  });

  test("save questionnaire result", async () => {
    const { client, call } = mockClient();
    await client.users.updateRating(7, 1300);
    expect(call().method).toBe("PUT");
    expect(call().path).toBe("/users/rating");
    expect(call().body).toEqual({ rating: 1300, userId: 7 });
  });
});

// ---------------------------------------------------------------------------
// player-stats
// ---------------------------------------------------------------------------

describe("player-stats", () => {
  const uuid = "00000000-0000-0000-0000-000000000000";

  test("streaks by UUID", async () => {
    const { client, call } = mockClient();
    await client.tournaments.getStreaks(uuid);
    expect(call().method).toBe("GET");
    expect(call().path).toBe("/v2/tournament/streaks");
    expect(call().query).toEqual(q({ userUuid: uuid }));
  });

  test("statistic defaults to the last 10 matches", async () => {
    const { client, call } = mockClient();
    await client.tournaments.getUserStatistic(7);
    expect(call().path).toBe("/v2/tournament/user/7/tournament-statistic");
    expect(call().query).toEqual(q({ lastMatches: 10 }));
  });

  test("statistic with a custom match window", async () => {
    const { client, call } = mockClient();
    await client.tournaments.getUserStatistic(7, { lastMatches: 20 });
    expect(call().query).toEqual(q({ lastMatches: 20 }));
  });

  test("partners", async () => {
    const { client, call } = mockClient({}, [json([])]);
    expect(await client.tournaments.getUserPartners(7)).toEqual([]);
    expect(call().path).toBe("/tournament/user/7/partners");
    expect(call().query).toEqual([]);
  });

  test("opponents", async () => {
    const { client, call } = mockClient({}, [json([])]);
    expect(await client.tournaments.getUserOpponents(7)).toEqual([]);
    expect(call().path).toBe("/tournament/user/7/opponents");
    expect(call().query).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// notifications: unregistration
// ---------------------------------------------------------------------------

describe("device unregistration", () => {
  test("unregister FCM token", async () => {
    const { client, call } = mockClient({}, [empty(200)]);
    expect(await client.users.unregisterDevice({ token: "fcm-token" })).toBeUndefined();
    expect(call().method).toBe("DELETE");
    expect(call().path).toBe("/users/device");
    expect(call().body).toEqual({ token: "fcm-token" });
    expect(call().headers["content-type"]).toBe("application/json");
  });

  test("unregister push-to-start token", async () => {
    const { client, call } = mockClient({}, [empty(204)]);
    const body = { deviceId: "dev", attributesType: "PadoMatchAttributes" };
    expect(await client.liveActivities.unregisterPushToStartToken(body)).toBeUndefined();
    expect(call().method).toBe("DELETE");
    expect(call().path).toBe("/live-activities/push-to-start-token");
    expect(call().body).toEqual(body);
  });
});
