import { describe, expect, test } from "bun:test";
import { AnonymousSession, TokenSession } from "../index.ts";

describe("TokenSession", () => {
  test("partial update keeps the other token", () => {
    const s = new TokenSession({ accessToken: "A1", refreshToken: "R1" });
    s.setTokens({ accessToken: "A2" });
    expect(s.getTokens()).toEqual({ accessToken: "A2", refreshToken: "R1" });
  });

  test("clear removes both tokens", () => {
    const s = new TokenSession({ accessToken: "A1", refreshToken: "R1" });
    s.clear();
    const t = s.getTokens();
    expect(t.accessToken).toBeUndefined();
    expect(t.refreshToken).toBeUndefined();
  });

  test("autoRefresh defaults to true and can be disabled", () => {
    expect(new TokenSession().autoRefresh).toBe(true);
    expect(new TokenSession({ autoRefresh: false }).autoRefresh).toBe(false);
  });

  test("onTokensRefreshed forwards to the constructor callback", () => {
    const seen: unknown[] = [];
    const s = new TokenSession({ onTokensRefreshed: (t) => seen.push(t) });
    s.onTokensRefreshed({ accessToken: "A" });
    expect(seen).toEqual([{ accessToken: "A" }]);
  });
});

describe("AnonymousSession", () => {
  test("writes are ignored", () => {
    const s = new AnonymousSession();
    s.setTokens({ accessToken: "A", refreshToken: "R" });
    expect(s.getTokens()).toEqual({});
    s.clear();
    expect(s.getTokens()).toEqual({});
  });

  test("never auto-refreshes", () => {
    expect(new AnonymousSession().autoRefresh).toBe(false);
  });
});
