import { describe, expect, test } from "bun:test";
import { fakeJwt, json, mockClient, q, tokens } from "./helpers.ts";

// ---------------------------------------------------------------------------
// app-metadata
// ---------------------------------------------------------------------------

describe("app-metadata", () => {
  test("soft update defaults lang to the client locale (en)", async () => {
    const { client, call } = mockClient();
    await client.app.getSoftUpdate();
    expect(call().path).toBe("/soft-update");
    expect(call().query).toEqual(q({ lang: "en" }));

    const uk = mockClient({ locale: "uk" });
    await uk.client.app.getSoftUpdate();
    expect(uk.call().query).toEqual(q({ lang: "uk" }));
  });

  test("news default pagination", async () => {
    const { client, call } = mockClient();
    await client.app.getNews();
    expect(call().path).toBe("/app-news");
    expect(call().query).toEqual(q({ page: 1, limit: 10 }));
  });

  test("news location filter", async () => {
    const { client, call } = mockClient();
    await client.app.getNews({ countryId: 1, page: 2 });
    expect(call().query).toEqual(q({ page: 2, limit: 10, countryId: 1 }));
  });

  test("config key is URL-encoded", async () => {
    const { client, call } = mockClient();
    await client.app.getConfig("a b");
    expect(call().url.pathname).toBe("/app-config/a%20b");
  });

  test("public visibility min community size", async () => {
    const { client, call } = mockClient({}, [json({ value: 5 })]);
    expect(await client.app.getPublicVisibilityMinCommunitySize()).toEqual({ value: 5 });
    expect(call().path).toBe("/app-config/public-visibility-min-community-size");
  });

  test("currencies", async () => {
    const currencies = [{ id: 1, name: "EUR", displayName: "Euro" }];
    const { client, call } = mockClient({}, [json(currencies)]);
    expect(await client.app.getCurrencies()).toEqual(currencies);
    expect(call().path).toBe("/settings/currencies");
    expect(call().url.search).toBe("");
  });
});

// ---------------------------------------------------------------------------
// players
// ---------------------------------------------------------------------------

describe("players", () => {
  test("getById", async () => {
    const { client, call } = mockClient();
    await client.users.getById(123);
    expect(call().method).toBe("GET");
    expect(call().path).toBe("/v2/users/123");
  });

  test("me() resolves the current user from the token", async () => {
    const { client, call } = mockClient(tokens({ accessToken: fakeJwt({ sub: 42 }) }));
    await client.users.me();
    expect(call().path).toBe("/v2/users/42");
  });

  test("me() throws synchronously without a token and sends nothing", () => {
    const { client, calls } = mockClient();
    expect(() => client.users.me()).toThrow();
    expect(calls).toHaveLength(0);
  });

  test("list sends only the given params", async () => {
    const { client, call } = mockClient();
    await client.users.list({ cityId: 5, limit: 20 });
    expect(call().path).toBe("/v2/users");
    expect(call().query).toEqual(q({ cityId: 5, limit: 20 }));

    await client.users.list();
    expect(call().url.search).toBe("");
  });

  test("coaches rating is sent with one decimal", async () => {
    const { client, call } = mockClient();
    await client.coaches.list({ rating: 0, sorting: "rating" });
    expect(call().path).toBe("/v2/coaches");
    expect(call().query).toEqual(q({ rating: "0.0", sorting: "rating" }));
  });

  test("coaches without rating", async () => {
    const { client, call } = mockClient();
    await client.coaches.list({});
    expect(call().query.map(([k]) => k)).not.toContain("rating");
  });
});

// ---------------------------------------------------------------------------
// clubs
// ---------------------------------------------------------------------------

describe("clubs", () => {
  test("list joins cityIds with commas", async () => {
    const { client, call } = mockClient();
    await client.clubs.list({ cityIds: [1, 2] });
    expect(call().path).toBe("/unified-clubs");
    expect(call().query).toEqual(q({ cityIds: "1,2" }));
  });

  test("list sends only countryIds and cityIds", async () => {
    const { client, call } = mockClient();
    // extra keys are ignored by design
    await client.clubs.list({ countryIds: [3], extra: 1 } as never);
    expect(call().query).toEqual(q({ countryIds: "3" }));
  });

  test("list by country name and court type", async () => {
    const { client, call } = mockClient();
    await client.clubs.list({ countries: ["Poland"], courtType: "indoor" });
    expect(call().url.search).toBe("?countries=Poland&courtType=indoor");
  });

  test("locations", async () => {
    const { client, call } = mockClient();
    await client.clubs.getLocations();
    expect(call().path).toBe("/v2/unified-clubs/locations");
    expect(call().url.search).toBe("");
  });

  test("bookings for a user", async () => {
    const { client, call } = mockClient();
    await client.bookings.listForUser(7);
    expect(call().path).toBe("/bookings/7/bookings");
  });

  test("wallet in a community", async () => {
    const { client, call } = mockClient();
    await client.wallets.get({ userId: 7, communityId: 171 });
    expect(call().path).toBe("/wallets");
    expect(call().query).toEqual(q({ userId: 7, communityId: 171 }));
  });
});

// ---------------------------------------------------------------------------
// events
// ---------------------------------------------------------------------------

describe("events", () => {
  test("tournaments: communityIds comma-joined", async () => {
    const { client, call } = mockClient();
    await client.tournaments.typed({
      type: "communities_upcoming",
      communityIds: [171, 172],
    });
    expect(call().path).toBe("/v3/tournament/typed");
    expect(call().query).toEqual(
      q({ type: "communities_upcoming", communityIds: "171,172" }),
    );
  });

  test("tournaments: userId", async () => {
    const { client, call } = mockClient();
    await client.tournaments.typed({ type: "home_screen", userId: 7 });
    expect(call().query).toEqual(q({ type: "home_screen", userId: 7 }));
  });

  test("tournaments: filtered home feed", async () => {
    const { client, call } = mockClient();
    await client.tournaments.typed({
      type: "home_all",
      cityId: 2,
      format: ["americano", "mexicano"],
      limit: 5,
    });
    expect(call().url.search).toBe(
      "?type=home_all&cityId=2&format=americano&format=mexicano&limit=5",
    );
    expect(call().query).toEqual([
      ["cityId", "2"],
      ["format", "americano"],
      ["format", "mexicano"],
      ["limit", "5"],
      ["type", "home_all"],
    ]);
  });

  test("open matches: communityIds as a JSON array of strings", async () => {
    const { client, call } = mockClient();
    await client.openMatches.typed({
      type: "communities_upcoming",
      communityIds: [171],
    });
    expect(call().path).toBe("/open-match/typed");
    expect(call().query).toEqual(
      q({ type: "communities_upcoming", communityIds: '["171"]' }),
    );
  });

  test("open matches: no communityIds", async () => {
    const { client, call } = mockClient();
    await client.openMatches.typed({ type: "home_screen" });
    expect(call().query).toEqual(q({ type: "home_screen" }));
  });

  test("open matches at two clubs", async () => {
    const { client, call } = mockClient();
    await client.openMatches.typed({
      type: "home_screen",
      compositeClubId: ["int-1", "ext-2"],
      dateFrom: "2026-01-10",
    });
    expect(call().query).toEqual([
      ["compositeClubId", "int-1"],
      ["compositeClubId", "ext-2"],
      ["dateFrom", "2026-01-10"],
      ["type", "home_screen"],
    ]);
  });

  test("trainings: no defaults", async () => {
    const { client, call } = mockClient();
    await client.trainings.typed({ type: "home", userId: 7 });
    expect(call().path).toBe("/training/typed");
    expect(call().query).toEqual(q({ type: "home", userId: 7 }));
  });

  test("trainings of a coach in two languages", async () => {
    const { client, call } = mockClient();
    await client.trainings.typed({ type: "home", userId: 7, coachId: 8, languages: ["en", "uk"] });
    expect(call().query).toEqual([
      ["coachId", "8"],
      ["languages", "en"],
      ["languages", "uk"],
      ["type", "home"],
      ["userId", "7"],
    ]);
  });

  test("camps: default type=all", async () => {
    const { client, call } = mockClient();
    await client.camps.typed();
    expect(call().path).toBe("/camps/typed");
    expect(call().query).toEqual(q({ type: "all" }));
  });

  test("camps: isFeatured", async () => {
    const { client, call } = mockClient();
    await client.camps.typed({ type: "all", isFeatured: true });
    expect(call().query).toEqual(q({ type: "all", isFeatured: true }));
  });

  test("camps of a coach", async () => {
    const { client, call } = mockClient();
    await client.camps.typed({ type: "all", coachId: 8, compositeClubIds: ["int-1"] });
    expect(call().query).toEqual(q({ coachId: 8, compositeClubIds: "int-1", type: "all" }));
  });
});

// ---------------------------------------------------------------------------
// communities
// ---------------------------------------------------------------------------

describe("communities", () => {
  test("typed joins entityTypes", async () => {
    const { client, call } = mockClient();
    await client.communities.typed({
      type: "my",
      entityTypes: ["COMMUNITY", "INTERNAL_CLUB"],
    });
    expect(call().path).toBe("/communities/typed");
    expect(call().query).toEqual(
      q({ type: "my", entityTypes: "COMMUNITY,INTERNAL_CLUB" }),
    );
  });

  test("featured communities by country name", async () => {
    const { client, call } = mockClient();
    await client.communities.typed({ type: "all", countries: ["Poland", "Ukraine"], isFeatured: true });
    expect(call().query).toEqual(
      q({ type: "all", countries: "Poland,Ukraine", isFeatured: true }),
    );
  });

  test("getById defaults entityType to COMMUNITY", async () => {
    const { client, call } = mockClient();
    await client.communities.getById(171);
    expect(call().path).toBe("/v2/communities/171");
    expect(call().query).toEqual(q({ entityType: "COMMUNITY" }));
  });

  test("getById with INTERNAL_CLUB", async () => {
    const { client, call } = mockClient();
    await client.communities.getById(5, { entityType: "INTERNAL_CLUB" });
    expect(call().query).toEqual(q({ entityType: "INTERNAL_CLUB" }));
  });

  test("races", async () => {
    const { client, call } = mockClient();
    await client.communities.getRaces(171);
    expect(call().path).toBe("/communities/171/races");
    expect(call().url.search).toBe("");
  });

  test("races of an internal club entity", async () => {
    const { client, call } = mockClient();
    await client.communities.getRaces(5, { entityType: "INTERNAL_CLUB" });
    expect(call().url.search).toBe("?entityType=INTERNAL_CLUB");
  });

  test("players default pagination", async () => {
    const { client, call } = mockClient();
    await client.communities.getPlayers(171);
    expect(call().path).toBe("/communities/171/players");
    expect(call().query).toEqual(q({ page: 1, limit: 30 }));
  });

  test("players race ranking", async () => {
    const { client, call } = mockClient();
    await client.communities.getPlayers(171, { ratingType: "race" });
    expect(call().query).toEqual(q({ page: 1, limit: 30, ratingType: "race" }));
  });

  test("search players of a race", async () => {
    const { client, call } = mockClient();
    await client.communities.getPlayers(171, { query: "anna", raceId: 3 });
    expect(call().query).toEqual(q({ limit: 30, page: 1, query: "anna", raceId: 3 }));
  });

  test("notification settings", async () => {
    const { client, call } = mockClient({}, [json({ enabled: true })]);
    expect(await client.communities.getNotificationSettings(171)).toEqual({ enabled: true });
    expect(call().path).toBe("/communities/171/notifications");
  });

  test("notification setting for an internal club entity", async () => {
    const { client, call } = mockClient();
    await client.communities.getNotificationSettings(5, { entityType: "INTERNAL_CLUB" });
    expect(call().url.search).toBe("?entityType=INTERNAL_CLUB");
  });
});

// ---------------------------------------------------------------------------
// notifications
// ---------------------------------------------------------------------------

describe("notifications", () => {
  test("inbox default page", async () => {
    const { client, call } = mockClient();
    await client.notifications.list();
    expect(call().path).toBe("/notifications");
    expect(call().query).toEqual(q({ page: 1, limit: 50 }));
  });

  test("inbox overrides", async () => {
    const { client, call } = mockClient();
    await client.notifications.list({ page: 3 });
    expect(call().query).toEqual(q({ page: 3, limit: 50 }));
  });

  test("search a club's notifications", async () => {
    const { client, call } = mockClient();
    await client.notifications.list({ internalClubId: 5, search: "court" });
    expect(call().query).toEqual(q({ internalClubId: 5, limit: 50, page: 1, search: "court" }));
  });

  test("unread chat count defaults to PERSONAL", async () => {
    const { client, call } = mockClient();
    await client.chats.countUnread();
    expect(call().path).toBe("/chats/count-unread");
    expect(call().query).toEqual(q({ type: "PERSONAL" }));
  });

  test("unread count for one chat", async () => {
    const { client, call } = mockClient({}, [json({ total: 4, chat_total: 1 })]);
    expect(await client.chats.countUnread({ chat_id: 12 })).toEqual({ total: 4, chat_total: 1 });
    expect(call().query).toEqual(q({ chat_id: 12, type: "PERSONAL" }));
  });

  test("register FCM device token", async () => {
    const { client, call } = mockClient({}, [new Response(null, { status: 201 })]);
    await client.users.registerDevice({ token: "fcm-token" });
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/users/device");
    expect(call().body).toEqual({ token: "fcm-token" });
  });

  test("register Live Activity push-to-start token", async () => {
    const body = {
      token: "ab12",
      deviceId: "dev",
      attributesType: "PadoMatchAttributes",
      bundleEnv: "production",
      frequentPushesEnabled: true,
    };
    const { client, call } = mockClient({}, [new Response(null, { status: 201 })]);
    await client.liveActivities.registerPushToStartToken(body);
    expect(call().method).toBe("POST");
    expect(call().path).toBe("/live-activities/push-to-start-token");
    expect(call().body).toEqual(body);
    expect(call().headers["content-type"]).toBe("application/json");
  });
});

// ---------------------------------------------------------------------------
// assistant
// ---------------------------------------------------------------------------

describe("assistant", () => {
  test("status uses the default channel", async () => {
    const status = {
      enabled: true,
      reason: null,
      messagesLeftToday: 10,
      voiceSecondsLeftToday: 60,
    };
    const { client, call } = mockClient({}, [json(status)]);
    expect(await client.assistant.getStatus()).toEqual(status);
    expect(call().path).toBe("/assistant/status");
    expect(call().query).toEqual(q({ channel: "PLAYER_APP" }));
  });

  test("channel can be overridden", async () => {
    const { client, call } = mockClient();
    await client.assistant.getStatus({ channel: "OTHER" });
    expect(call().query).toEqual(q({ channel: "OTHER" }));
  });

  test("status for a club in the CRM", async () => {
    const { client, call } = mockClient();
    await client.assistant.getStatus({ channel: "CRM", internalClubId: 26 });
    expect(call().url.search).toBe("?channel=CRM&internalClubId=26");
  });

  test("suggestions", async () => {
    const { client, call } = mockClient();
    await client.assistant.getSuggestions();
    expect(call().path).toBe("/assistant/suggestions");
    expect(call().query).toEqual(q({ channel: "PLAYER_APP" }));
  });

  test("conversations default page", async () => {
    const { client, call } = mockClient();
    await client.assistant.listConversations();
    expect(call().path).toBe("/assistant/conversations");
    expect(call().query).toEqual(q({ channel: "PLAYER_APP", page: 1, limit: 10 }));
  });

  test("club conversations", async () => {
    const { client, call } = mockClient();
    await client.assistant.listConversations({ channel: "CRM", internalClubId: 26 });
    expect(call().query).toContainEqual(["internalClubId", "26"]);
  });
});
