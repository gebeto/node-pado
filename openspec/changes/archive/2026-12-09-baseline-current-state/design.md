# Design

## Context

`PadoClient` (`src/PadoClient.ts`) and its helpers (`src/http.ts`) already implement every behavior in this change's specs. `test/PadoClient.test.ts` is empty, and the capture-based replay harness was deleted together with the capture data. The motivation is in proposal.md (Why). The behavior contract is in the eleven spec deltas.

## Goals / Non-Goals

**Goals:**
- Specs that match today's code exactly, so later changes can write MODIFIED/REMOVED deltas against them.
- Every runtime scenario checked by a test that needs no capture data.
- Type-level scenarios checked by `tsc`.

**Non-Goals:**
- Fixing known gaps (placeholder types, unverified `update-tokens` shape, no socket client, package name mismatch). These are recorded as current behavior.
- Restoring the capture-replay tests. They need a local `.chlz` and stay a separate future change.
- Refactoring `src/` for testability.

## Decisions

- **Capability split by domain, not by file.** There are three cross-cutting capabilities: `client-configuration`, `http-transport` and `session-auth`. The endpoint capabilities follow the user-facing domains: `app-metadata`, `players`, `clubs`, `events`, `communities`, `notifications` and `assistant`. Types get their own capability, `api-typings`. Alternatives: one spec per `PadoClient` namespace, which gives 16 thin specs, or a single "api-endpoints" spec, which is a catch-all. Domain grouping keeps related endpoints together as the API grows. For example, a future bookings-create endpoint fits in `clubs`.
- **Current behavior is the spec, quirks included.** Examples: `communityIds` is encoded differently per endpoint, `rating` is sent with one decimal, and `users.me()` throws synchronously instead of rejecting. These are written down as-is rather than cleaned up. A spec that describes ideal behavior would fail its first verification, and any change in behavior should get its own change.
- **Tests use a recording mock `fetch`.** A small helper creates a `PadoClient` with `fetch` set to a function that records `(url, init)` and returns queued `Response`s. Assertions parse the URL, compare query params as sorted entries, and check headers and JSON bodies. JWTs are built in the test (base64url header + payload + dummy signature) from placeholder claims such as `sub: 42`. Nothing real is committed.
- **Type scenarios go in a `tsc`-checked file.** `test/types.check.ts` uses `@ts-expect-error` and assignment checks for the open unions, club narrowing, raw field names and placeholder types. `bun run typecheck` covers it because `tsconfig.json` includes the `test/` sources. This replaces the old capture-based `types.check.ts` without needing real JSON.
- **Browser-mode scenario.** The `isBrowser` check runs once, at module load. The cookie behavior is tested through `sendCookieHeader` in the default (non-browser) runtime. The `credentials: "include"` branch is tested by setting `globalThis.document` and then importing the client module fresh in its own test file. If Bun's module cache blocks a fresh import, this scenario is checked by code review and the tasks record that.

## Risks / Trade-offs

- [The specs say how things work today, not how they should work. Someone could later treat a quirk as a guarantee.] → Quirks that come from the server, such as the `communityIds` format, are named as such in the specs. Changing them needs an explicit MODIFIED delta.
- [Mock-only tests cannot catch drift in the real API.] → Accepted. Live calls are discouraged (see AGENTS.md). Capture replay is the future fix.
- [Spec text could drift from the code before archive.] → Tasks verify every scenario with a test before archiving, and `openspec validate --strict` runs as the last step.

## Migration Plan

No runtime change. After the tests pass, archive the change so its deltas become `openspec/specs/*`. Rollback means deleting the new test files and the archived specs.
