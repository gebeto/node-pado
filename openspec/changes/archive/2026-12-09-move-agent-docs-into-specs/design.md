# Design

## Context

See proposal.md for the motivation. AGENTS.md has about 300 lines. Comparing it with the 22 specs in `openspec/specs/` showed that nearly every behavior fact is already in a spec: default params, query formats, `communityIds` per endpoint, coach `rating` formatting, the equipment `courtId`/`sports` rule, analytics param cleaning, auth and refresh, error bodies, the websocket URL, `typed()` values, the club union, and pagination. The few gaps are listed in the proposal and covered by the delta specs.

CLAUDE.md only contains `@AGENTS.md`, so editing AGENTS.md changes what Claude Code loads too.

## Goals / Non-Goals

**Goals:**
- Each behavior fact lives in exactly one place: a spec.
- AGENTS.md answers "how do I work in this repo", not "what does the client do".

**Non-Goals:**
- Rewriting or reorganizing existing specs.
- Changing README.md. It is the user-facing reference and is expected to overlap with specs.
- Turning tooling, testing or security practice into specs.

## Decisions

**1. Sort AGENTS.md content into three bins.**

| Bin | Sections | Action |
|---|---|---|
| Client behavior | Architecture (`PadoClient`, `http.ts`), API reference table, `typed()` values, defaults table, API quirks, type conventions that describe the public types | Remove. Check each fact against the specs; add missing ones through the delta specs. |
| Contributor practice | Bun tooling and commands, runtime-agnostic rule, structure tree, code conventions (`.ts` extensions, `import type`, strict tsconfig, `noUncheckedIndexedAccess`, JSDoc endpoint line, never camelCase API fields), adding an endpoint, testing, security and privacy, known gaps | Keep, tightened. |
| Live-API observations the client does not act on | `x-min-app-version` header, token lifetimes (~1 y / ~1.6 y), undocumented websocket message format, ~5 MB unfiltered `/unified-clubs`, error-body shape | Keep as a short "API notes" list. These aren't client requirements, but they help an agent working against the live API. |

Alternative: put live-API observations into spec Purpose text. Rejected because Purpose is a one-line summary, and these notes have no SHALL behavior to test.

**2. Replace the API table with a capability index.** AGENTS.md gets a short table that maps each spec folder to what it covers (for example `court-booking` → slots, bookings, payments, equipment). Agents can open the right spec without loading all 22.

Alternative: just say "see openspec/specs". Rejected because the folder names alone (`events`, `clubs` vs `club-catalog`) don't make it obvious where a namespace lives.

**3. Spec type conventions as testable requirements, keep code style in AGENTS.md.** "Nullable fields are `T | null`" and "weekday casing" describe the public types, so they go in `api-typings` with `types.check.ts` scenarios. "Use `.ts` import extensions" and "add a JSDoc line naming the endpoint" only affect contributors, so they stay in AGENTS.md.

**4. Add tests for the new scenarios.** AGENTS.md says unit tests cover every spec scenario. To keep that true:
- runtime: detached namespace method, `getNews(undefined, { signal })`, equipment with a hidden item;
- type-level in `test/types.check.ts`: readonly namespace (`@ts-expect-error`), `User["description"]` accepts `null`, `Tournament` assignable to `TournamentBase`, `@ts-expect-error` on `players` of a `TournamentBase`, weekday values.

## Risks / Trade-offs

- [An agent no longer sees API quirks in always-loaded context and may miss one] → The capability index and an explicit rule in AGENTS.md: "before changing an endpoint, read its spec".
- [A fact is dropped from AGENTS.md without being in any spec] → Task to diff every removed fact against the specs before deleting it, using the coverage list from the Context section.
- [Specs and README.md still overlap] → Accepted. README.md is for users, and the "adding an endpoint" workflow updates both.

## Migration Plan

Docs only. Roll back by reverting AGENTS.md. The new spec requirements describe existing behavior and stay valid either way.
