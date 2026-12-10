import { expect, test } from "bun:test";
import { TokenSession } from "../src/session.ts";

// The client decides "browser or not" once, when its module is first evaluated.
// Set a global `document`, then import a fresh copy of the module (a query
// suffix gives it a new cache key) so that check sees a browser.
test("browser runtime: no Cookie header, credentials include", async () => {
  const g = globalThis as { document?: unknown };
  const had = "document" in g;
  g.document = {};
  try {
    const mod = (await import(
      `../src/PadoClient.ts?browser=${Date.now()}`
    )) as typeof import("../src/PadoClient.ts");
    const inits: RequestInit[] = [];
    const client = new mod.PadoClient({
      session: new TokenSession({ refreshToken: "R" }),
      fetch: async (_url, init) => {
        inits.push(init);
        return new Response("[]");
      },
    });
    await client.app.getCurrencies();
    const headers = (inits[0]?.headers ?? {}) as Record<string, string>;
    expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain("cookie");
    expect(inits[0]?.credentials).toBe("include");
  } finally {
    if (!had) delete g.document;
  }
});
