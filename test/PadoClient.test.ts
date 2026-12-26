import { afterEach, describe, expect, test } from "bun:test";
import * as pkg from "../index.ts";
import {
  AnonymousSession,
  PadoApiError,
  TokenSession,
  type PadoSession,
  type PadoTokens,
} from "../index.ts";
import { fakeJwt, json, mockClient, parseCall, q, tokens } from "./helpers.ts";

describe("harness", () => {
  test("records calls and answers from the queue", async () => {
    const { client, call } = mockClient({}, []);
    await client.app.getCurrencies();
    expect(call().method).toBe("GET");
    expect(call().path).toBe("/settings/currencies");
  });
});

// ---------------------------------------------------------------------------
// client-configuration
// ---------------------------------------------------------------------------

describe("client-configuration", () => {
  test("default base URL", async () => {
    const { client, calls } = mockClient();
    await client.app.getCurrencies();
    expect(calls[0]?.url).toBe("https://api.pado.app/settings/currencies");
  });

  test("custom base URL with trailing slashes", async () => {
    const { client, calls } = mockClient({ baseUrl: "https://example.test//" });
    expect(client.baseUrl).toBe("https://example.test");
    await client.app.getCurrencies();
    expect(calls[0]?.url).toBe("https://example.test/settings/currencies");
  });

  test("default identity headers", async () => {
    const { client, call } = mockClient();
    await client.app.getCurrencies();
    const h = call().headers;
    expect(h["accept"]).toBe("application/json");
    expect(h["app-version"]).toBe("2.0.6");
    expect(h["app-locale"]).toBe("en");
    expect(h["user-type"]).toBe("ios");
  });

  test("overridden identity headers", async () => {
    const { client, call } = mockClient({
      appVersion: "9.9.9",
      locale: "uk",
      userType: "android",
    });
    await client.app.getCurrencies();
    const h = call().headers;
    expect(h["app-version"]).toBe("9.9.9");
    expect(h["app-locale"]).toBe("uk");
    expect(h["user-type"]).toBe("android");
  });

  test("client-wide extra header", async () => {
    const { client, call } = mockClient({ headers: { "x-test": "1" } });
    await client.app.getCurrencies();
    await client.chats.countUnread();
    expect(call(0).headers["x-test"]).toBe("1");
    expect(call(1).headers["x-test"]).toBe("1");
  });

  test("client-wide header overrides identity default", async () => {
    const { client, call } = mockClient({
      headers: { "app-version": "1.0.0" },
    });
    await client.app.getCurrencies();
    expect(call().headers["app-version"]).toBe("1.0.0");
  });

  test("per-request header wins", async () => {
    const { client, call } = mockClient({ headers: { "x-test": "client" } });
    await client.request("GET", "/x", {
      headers: { "x-test": "request", "app-version": "3.0.0" },
    });
    expect(call().headers["x-test"]).toBe("request");
    expect(call().headers["app-version"]).toBe("3.0.0");
    // ...and only for that request
    await client.request("GET", "/y");
    expect(call().headers["x-test"]).toBe("client");
  });

  test("detached namespace method keeps working", async () => {
    const { client, call } = mockClient({ baseUrl: "https://example.test" });
    const { getById } = client.users;
    await getById(1);
    expect(call().method).toBe("GET");
    expect(call().url.href).toBe("https://example.test/v2/users/1");
  });

  test("call options after defaulted params", async () => {
    const { client, call } = mockClient();
    const controller = new AbortController();
    await client.app.getNews(undefined, { signal: controller.signal });
    expect(call().query).toEqual(q({ limit: 10, page: 1 }));
    expect(call().init.signal).toBe(controller.signal);
  });

  describe("pluggable fetch", () => {
    const original = globalThis.fetch;
    afterEach(() => {
      globalThis.fetch = original;
    });

    test("injected fetch is used, global fetch is not", async () => {
      let globalCalled = false;
      globalThis.fetch = (async () => {
        globalCalled = true;
        return json({});
      }) as unknown as typeof fetch;
      const { client, calls } = mockClient();
      await client.app.getCurrencies();
      expect(calls).toHaveLength(1);
      expect(globalCalled).toBe(false);
    });

    test("global fetch is looked up per request, not at construction", async () => {
      const client = new pkg.PadoClient();
      const urls: string[] = [];
      globalThis.fetch = (async (input: string) => {
        urls.push(input);
        return json([]);
      }) as unknown as typeof fetch;
      await client.app.getCurrencies();
      expect(urls).toEqual(["https://api.pado.app/settings/currencies"]);
    });
  });

  test("non-browser runtime sends the refresh token cookie", async () => {
    const { client, call } = mockClient(tokens({ refreshToken: "R" }));
    await client.app.getCurrencies();
    expect(call().headers["cookie"]).toBe("refreshToken=R");
    expect(call().init.credentials).toBeUndefined();
  });

  test("sendCookieHeader: false opts out", async () => {
    const { client, call } = mockClient(
      tokens({ refreshToken: "R" }, { sendCookieHeader: false }),
    );
    await client.app.getCurrencies();
    expect(call().headers["cookie"]).toBeUndefined();
  });

  test("package entry point exports runtime values", () => {
    expect(typeof pkg.PadoClient).toBe("function");
    expect(typeof pkg.PadoApiError).toBe("function");
    expect(typeof pkg.buildQuery).toBe("function");
    expect(typeof pkg.decodeJwt).toBe("function");
    expect(typeof pkg.TokenSession).toBe("function");
    expect(typeof pkg.AnonymousSession).toBe("function");
  });

  test("library source has no runtime-specific imports", async () => {
    const glob = new Bun.Glob("src/**/*.ts");
    let files = 0;
    for await (const path of glob.scan(".")) {
      files++;
      const src = await Bun.file(path).text();
      expect(src, path).not.toMatch(/from\s+["']node:/);
      expect(src, path).not.toMatch(/\bBun\./);
    }
    expect(files).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// http-transport
// ---------------------------------------------------------------------------

describe("http-transport", () => {
  test("nullish query values are dropped", async () => {
    const { client, call } = mockClient();
    await client.request("GET", "/x", {
      query: { a: 1, b: undefined, c: null },
    });
    expect(call().url.search).toBe("?a=1");
  });

  test("array query values are joined with commas", async () => {
    const { client, call } = mockClient();
    await client.request("GET", "/x", {
      query: { entityTypes: ["COMMUNITY", "INTERNAL_CLUB"] },
    });
    expect(call().query).toEqual([["entityTypes", "COMMUNITY,INTERNAL_CLUB"]]);
  });

  test("repeat format sends one pair per array element", async () => {
    const { client, call } = mockClient();
    await client.request("GET", "/x", {
      query: { clubIds: [1, 2] },
      arrayFormat: "repeat",
    });
    expect(call().url.search).toBe("?clubIds=1&clubIds=2");
    await client.request("GET", "/x", {
      query: { clubIds: [7] },
      arrayFormat: "repeat",
    });
    expect(call().url.search).toBe("?clubIds=7");
  });

  test("repeat format omits empty arrays", async () => {
    const { client, call } = mockClient();
    await client.request("GET", "/x", {
      query: { clubIds: [], page: 1, gone: undefined },
      arrayFormat: "repeat",
    });
    expect(call().url.search).toBe("?page=1");
  });

  test("comma stays the default format", () => {
    expect(
      pkg.buildQuery({ entityTypes: ["COMMUNITY", "INTERNAL_CLUB"] }),
    ).toBe("?entityTypes=COMMUNITY%2CINTERNAL_CLUB");
    expect(pkg.buildQuery({ ids: [1, 2] }, { arrayFormat: "comma" })).toBe(
      "?ids=1%2C2",
    );
  });

  test("request() escape hatch honors arrayFormat", async () => {
    const { client, calls } = mockClient();
    await client.request("GET", "/x", {
      query: { ids: [1, 2] },
      arrayFormat: "repeat",
    });
    expect(calls[0]?.url).toBe("https://api.pado.app/x?ids=1&ids=2");
  });

  test("empty query adds no '?'", async () => {
    const { client, calls } = mockClient();
    await client.request("GET", "/x", { query: { a: undefined } });
    expect(calls[0]?.url).toBe("https://api.pado.app/x");
    expect(pkg.buildQuery({})).toBe("");
    expect(pkg.buildQuery(undefined)).toBe("");
  });

  test("POST with JSON body", async () => {
    const { client, call } = mockClient({}, [
      new Response(null, { status: 201 }),
    ]);
    await client.users.registerDevice({ token: "t" });
    expect(call().method).toBe("POST");
    expect(call().init.body).toBe('{"token":"t"}');
    expect(call().headers["content-type"]).toBe("application/json");
  });

  test("GET has no body and no Content-Type", async () => {
    const { client, call } = mockClient();
    await client.app.getCurrencies();
    expect(call().init.body).toBeUndefined();
    expect(call().headers["content-type"]).toBeUndefined();
  });

  test("JSON response is parsed", async () => {
    const { client } = mockClient({}, [json({ total: 3 })]);
    expect(await client.chats.countUnread()).toEqual({ total: 3 });
  });

  test("empty response resolves to undefined", async () => {
    const { client } = mockClient({}, [new Response(null, { status: 201 })]);
    expect(await client.users.registerDevice({ token: "t" })).toBeUndefined();
  });

  test("non-JSON response resolves to text", async () => {
    const { client } = mockClient({}, [new Response("OK", { status: 200 })]);
    expect(await client.request<string>("GET", "/x")).toBe("OK");
  });

  test("server error with message becomes PadoApiError", async () => {
    const body = {
      statusCode: 403,
      message: "Non-real user cannot authenticate",
      error: "Forbidden",
    };
    const { client } = mockClient({}, [json(body, { status: 403 })]);
    const err = await client.app.getCurrencies().then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(PadoApiError);
    const e = err as PadoApiError;
    expect(e.name).toBe("PadoApiError");
    expect(e.status).toBe(403);
    expect(e.body).toEqual(body);
    expect(e.response).toBeInstanceOf(Response);
    expect(e.method).toBe("GET");
    expect(e.url).toBe("https://api.pado.app/settings/currencies");
    expect(e.message).toContain("GET");
    expect(e.message).toContain("https://api.pado.app/settings/currencies");
    expect(e.message).toContain("403");
    expect(e.message).toContain("Non-real user cannot authenticate");
  });

  test("message array is joined with ', '", async () => {
    const { client } = mockClient({}, [
      json(
        {
          statusCode: 400,
          message: ["a must be set", "b must be a number"],
          error: "Bad Request",
        },
        { status: 400 },
      ),
    ]);
    await expect(client.app.getCurrencies()).rejects.toThrow(
      "a must be set, b must be a number",
    );
  });

  test("status text is used when the body has no message", async () => {
    const { client } = mockClient({}, [
      new Response("", { status: 500, statusText: "Internal Server Error" }),
    ]);
    await expect(client.app.getCurrencies()).rejects.toThrow(
      "Internal Server Error",
    );
  });

  test("abort signal is forwarded", async () => {
    const { client, call } = mockClient();
    const controller = new AbortController();
    await client.communities.getRaces(1, {}, { signal: controller.signal });
    expect(call().init.signal).toBe(controller.signal);
    await client.communities.getPlayers(1, {}, { signal: controller.signal });
    expect(call().init.signal).toBe(controller.signal);
  });

  test("request() escape hatch uses the standard pipeline", async () => {
    const access = fakeJwt();
    const { client, call } = mockClient(tokens({ accessToken: access }), [
      json({ ok: true }),
    ]);
    const res = await client.request("GET", "/some/path", { query: { x: 1 } });
    expect(res).toEqual({ ok: true });
    expect(call().url.href).toBe("https://api.pado.app/some/path?x=1");
    expect(call().headers["authorization"]).toBe(`Bearer ${access}`);
    expect(call().headers["app-version"]).toBe("2.0.6");
  });
});

// ---------------------------------------------------------------------------
// session-auth
// ---------------------------------------------------------------------------

const REFRESH_PATH = "/auth/update-tokens";

describe("session-auth", () => {
  test("setTokens updates only the given tokens", () => {
    const { client } = mockClient(tokens({ accessToken: "A1", refreshToken: "R1" }));
    client.session.setTokens({ accessToken: "A2" });
    expect(client.session.getTokens()).toEqual({
      accessToken: "A2",
      refreshToken: "R1",
    });
  });

  test("Bearer header when a token is held", async () => {
    const { client, call } = mockClient(tokens({ accessToken: "A" }));
    await client.app.getCurrencies();
    expect(call().headers["authorization"]).toBe("Bearer A");
  });

  test("no Authorization header without a token", async () => {
    const { client, call } = mockClient();
    await client.app.getCurrencies();
    expect(call().headers["authorization"]).toBeUndefined();
  });

  test("updateTokens with tokens in the body", async () => {
    const seen: unknown[] = [];
    const { client, call } = mockClient(
      tokens({
        accessToken: "A1",
        refreshToken: "R1",
        onTokensRefreshed: (t) => seen.push(t),
      }),
      [json({ accessToken: "A2", refreshToken: "R2" })],
    );
    const body = await client.auth.updateTokens();
    const c = call();
    expect(c.method).toBe("POST");
    expect(c.path).toBe(REFRESH_PATH);
    expect(c.init.body).toBeUndefined();
    expect(c.headers["content-type"]).toBe("application/json");
    expect(c.headers["authorization"]).toBeUndefined();
    expect(c.headers["cookie"]).toBe("refreshToken=R1");
    expect(body).toEqual({ accessToken: "A2", refreshToken: "R2" });
    expect(client.session.getTokens()).toEqual({
      accessToken: "A2",
      refreshToken: "R2",
    });
    expect(seen).toEqual([{ accessToken: "A2", refreshToken: "R2" }]);
  });

  test("updateTokens reads the refresh token from Set-Cookie", async () => {
    const { client } = mockClient(tokens({ accessToken: "A1", refreshToken: "R1" }), [
      json(
        { accessToken: "A2" },
        { headers: { "set-cookie": "refreshToken=R2; Path=/; HttpOnly" } },
      ),
    ]);
    await client.auth.updateTokens();
    expect(client.session.getTokens()).toEqual({
      accessToken: "A2",
      refreshToken: "R2",
    });
  });

  test("updateTokens reads a snake-case access token", async () => {
    const seen: unknown[] = [];
    const { client } = mockClient(
      tokens({ accessToken: "A1", refreshToken: "R1", onTokensRefreshed: (t) => seen.push(t) }),
      [
        json(
          { access_token: "A2" },
          { headers: { "set-cookie": "refreshToken=R2; Path=/; HttpOnly" } },
        ),
      ],
    );
    await client.auth.updateTokens();
    expect(client.session.getTokens()).toEqual({ accessToken: "A2", refreshToken: "R2" });
    expect(seen).toEqual([{ accessToken: "A2", refreshToken: "R2" }]);
  });

  test("updateTokens prefers access_token over accessToken", async () => {
    const { client } = mockClient(tokens({ accessToken: "A0", refreshToken: "R1" }), [
      json({ access_token: "A1", accessToken: "A2" }),
    ]);
    await client.auth.updateTokens();
    expect(client.session.getTokens().accessToken).toBe("A1");
  });

  test("rejected refresh leaves tokens unchanged", async () => {
    let fired = false;
    const { client } = mockClient(
      tokens({
        accessToken: "A1",
        refreshToken: "R1",
        onTokensRefreshed: () => (fired = true),
      }),
      [
        json(
          { statusCode: 403, message: "Forbidden", error: "Forbidden" },
          { status: 403 },
        ),
      ],
    );
    await expect(client.auth.updateTokens()).rejects.toBeInstanceOf(
      PadoApiError,
    );
    expect(client.session.getTokens()).toEqual({
      accessToken: "A1",
      refreshToken: "R1",
    });
    expect(fired).toBe(false);
  });

  /** Server that accepts only `Bearer A2` and refreshes to A2/R2. */
  const refreshingServer = (c: ReturnType<typeof parseCall>) => {
    if (c.path === REFRESH_PATH)
      return json({ accessToken: "A2", refreshToken: "R2" });
    if (c.headers["authorization"] === "Bearer A2") return json({ total: 1 });
    return json({ statusCode: 401, message: "Unauthorized" }, { status: 401 });
  };

  test("401 → refresh → retry with the new token", async () => {
    const { client, calls } = mockClient(
      tokens({ accessToken: "A1", refreshToken: "R1" }),
      refreshingServer,
    );
    expect(await client.chats.countUnread()).toEqual({ total: 1 });
    const parsed = calls.map(parseCall);
    expect(parsed.map((c) => c.path)).toEqual([
      "/chats/count-unread",
      REFRESH_PATH,
      "/chats/count-unread",
    ]);
    expect(parsed[2]?.headers["authorization"]).toBe("Bearer A2");
  });

  test("concurrent 401s share one refresh", async () => {
    const { client, calls } = mockClient(
      tokens({ accessToken: "A1", refreshToken: "R1" }),
      refreshingServer,
    );
    const [a, b] = await Promise.all([
      client.chats.countUnread(),
      client.app.getCurrencies(),
    ]);
    expect(a).toEqual({ total: 1 });
    expect(b as unknown).toEqual({ total: 1 });
    const parsed = calls.map(parseCall);
    expect(parsed.filter((c) => c.path === REFRESH_PATH)).toHaveLength(1);
    expect(
      parsed.filter((c) => c.headers["authorization"] === "Bearer A2"),
    ).toHaveLength(2);
  });

  test("retry that is still 401 rejects without a second refresh", async () => {
    const { client, calls } = mockClient(
      tokens({ accessToken: "A1", refreshToken: "R1" }),
      (c) =>
        c.path === REFRESH_PATH
          ? json({ accessToken: "A2" })
          : json({ statusCode: 401, message: "Unauthorized" }, { status: 401 }),
    );
    const err = await client.chats.countUnread().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PadoApiError);
    expect((err as PadoApiError).status).toBe(401);
    expect(
      calls.map(parseCall).filter((c) => c.path === REFRESH_PATH),
    ).toHaveLength(1);
    expect(calls).toHaveLength(3);
  });

  test("autoRefresh: false does not refresh", async () => {
    const { client, calls } = mockClient(
      tokens({ accessToken: "A1", refreshToken: "R1", autoRefresh: false }),
      refreshingServer,
    );
    const err = await client.chats.countUnread().catch((e: unknown) => e);
    expect((err as PadoApiError).status).toBe(401);
    expect(calls).toHaveLength(1);
  });

  test("no refresh token does not refresh", async () => {
    const { client, calls } = mockClient(
      tokens({ accessToken: "A1" }),
      refreshingServer,
    );
    const err = await client.chats.countUnread().catch((e: unknown) => e);
    expect((err as PadoApiError).status).toBe(401);
    expect(calls).toHaveLength(1);
  });

  test("refresh failure propagates to the original call", async () => {
    const { client } = mockClient(
      tokens({ accessToken: "A1", refreshToken: "R1" }),
      (c) =>
        c.path === REFRESH_PATH
          ? json(
              { statusCode: 403, message: "Non-real user cannot authenticate" },
              { status: 403 },
            )
          : json({ statusCode: 401, message: "Unauthorized" }, { status: 401 }),
    );
    const err = await client.chats.countUnread().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PadoApiError);
    expect((err as PadoApiError).status).toBe(403);
    expect((err as PadoApiError).url).toBe(
      `https://api.pado.app${REFRESH_PATH}`,
    );
  });

  test("currentUserId from a valid token", () => {
    const { client } = mockClient(tokens({ accessToken: fakeJwt({ sub: 42 }) }));
    expect(client.currentUserId).toBe(42);
    expect(client.tokenPayload?.email).toBe("user@example.com");
  });

  test("malformed token yields undefined", () => {
    const { client } = mockClient(tokens({ accessToken: "not-a-jwt" }));
    expect(client.tokenPayload).toBeUndefined();
    expect(client.currentUserId).toBeUndefined();
    expect(mockClient().client.currentUserId).toBeUndefined();
  });

  test("socketUrl", () => {
    expect(mockClient(tokens({ accessToken: "A" })).client.socketUrl()).toBe(
      "wss://api.pado.app/socket.io/?transport=websocket&token=A",
    );
    expect(
      mockClient({ baseUrl: "http://localhost:3000" }).client.socketUrl(),
    ).toBe("ws://localhost:3000/socket.io/?transport=websocket");
  });

  test("anonymous socket URL has no token", () => {
    expect(mockClient().client.socketUrl()).toBe(
      "wss://api.pado.app/socket.io/?transport=websocket",
    );
  });
});

// ---------------------------------------------------------------------------
// session-auth: pluggable sessions
// ---------------------------------------------------------------------------

const unauthorized = () =>
  json({ statusCode: 401, message: "Unauthorized" }, { status: 401 });

describe("sessions", () => {
  test("a plain object works as a session", async () => {
    const session: PadoSession = {
      getTokens: () => ({ accessToken: "A" }),
      setTokens: () => {},
      clear: () => {},
    };
    const { client, call } = mockClient({ session });
    await client.app.getCurrencies();
    expect(call().headers["authorization"]).toBe("Bearer A");
  });

  test("no options means an anonymous session", async () => {
    const { client, call } = mockClient();
    expect(client.session).toBeInstanceOf(AnonymousSession);
    await client.app.getCurrencies();
    expect(call().headers["authorization"]).toBeUndefined();
    expect(call().headers["cookie"]).toBeUndefined();
  });

  test("anonymous request carries no Authorization or Cookie", async () => {
    const { client, call } = mockClient({ session: new AnonymousSession() });
    await client.app.getCurrencies();
    expect(call().headers["authorization"]).toBeUndefined();
    expect(call().headers["cookie"]).toBeUndefined();
  });

  test("anonymous 401 rejects without refreshing", async () => {
    const { client, calls } = mockClient({}, [unauthorized()]);
    const err = await client.chats.countUnread().catch((e: unknown) => e);
    expect((err as PadoApiError).status).toBe(401);
    expect(calls).toHaveLength(1);
  });

  test("anonymous identity is undefined", () => {
    const { client } = mockClient();
    expect(client.tokenPayload).toBeUndefined();
    expect(client.currentUserId).toBeUndefined();
  });

  test("anonymous → authorized via setSession", async () => {
    const { client, call } = mockClient();
    client.setSession(new TokenSession({ accessToken: "A" }));
    await client.app.getCurrencies();
    expect(call().headers["authorization"]).toBe("Bearer A");
  });

  test("authorized → anonymous via setSession", async () => {
    const { client, call } = mockClient(tokens({ accessToken: "A", refreshToken: "R" }));
    client.setSession(new AnonymousSession());
    await client.app.getCurrencies();
    expect(call().headers["authorization"]).toBeUndefined();
    expect(call().headers["cookie"]).toBeUndefined();
  });

  test("switching during a refresh stores tokens in the original session", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let refreshStarted!: () => void;
    const started = new Promise<void>((r) => (refreshStarted = r));
    const s1 = new TokenSession({ accessToken: "A1", refreshToken: "R1" });
    const s2 = new TokenSession({ accessToken: "B1", refreshToken: "S1" });
    const { client } = mockClient({ session: s1 }, async (c) => {
      if (c.path === REFRESH_PATH) {
        refreshStarted();
        await gate;
        return json({ accessToken: "A2" });
      }
      if (c.headers["authorization"] === "Bearer A1") return unauthorized();
      return json({ ok: true });
    });
    const pending = client.chats.countUnread();
    await started;
    client.setSession(s2);
    release();
    await pending;
    expect(s1.getTokens()).toEqual({ accessToken: "A2", refreshToken: "R1" });
    expect(s2.getTokens()).toEqual({ accessToken: "B1", refreshToken: "S1" });
  });

  test("updateTokens fires the session's onTokensRefreshed", async () => {
    const seen: PadoTokens[] = [];
    const { client } = mockClient(
      tokens({ refreshToken: "R1", onTokensRefreshed: (t) => seen.push(t) }),
      [json({ accessToken: "A2" })],
    );
    await client.auth.updateTokens();
    expect(seen).toEqual([{ accessToken: "A2", refreshToken: "R1" }]);
  });
});
