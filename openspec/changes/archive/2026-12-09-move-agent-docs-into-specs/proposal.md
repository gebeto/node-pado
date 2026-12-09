# Proposal

## Why

AGENTS.md (which CLAUDE.md imports) repeats most of what `openspec/specs/` already says: the API table, default params, query-format quirks, auth flow, type conventions. Two copies drift. The specs should be the single source of truth for client behavior, and AGENTS.md should only hold what an agent needs to work in the repo.

## What Changes

- **Specs**: record the few behavior facts that are in AGENTS.md but in no spec yet:
  - Public API shape: endpoints are grouped in `readonly` namespace objects, and every method takes required arguments first, then an optional params object, then optional `CallOptions`.
  - Type conventions: nullability (`T | null` for fields seen as `null`), weekday casing (lowercase `WorkingHours.day`, capitalized `PriceSlot.days`), and the `Tournament extends TournamentBase` relationship.
  - Equipment: the client returns items with `isVisible: false` instead of filtering them out.
- **AGENTS.md**: slim it to an agent working guide. Keep: project overview, Bun tooling and commands, runtime-agnostic rule for `src/`, repo structure, code conventions for contributors (`.ts` import extensions, `import type`, strict tsconfig, JSDoc endpoint line), the "adding an endpoint" workflow, testing practice, security and privacy, a short list of live-API observations the client does not act on, and known gaps. Remove: the PadoClient architecture details, the API reference table, the `typed()` values table, the defaults table, and the "API quirks" section. Add a pointer to `openspec/specs/` with a short capability index.
- **"Adding or extending an endpoint"** step 5 changes from "update the API table in README.md and in this file" to "update README.md and record the behavior in the matching spec through an OpenSpec change".
- **CLAUDE.md**: unchanged (`@AGENTS.md`).
- **README.md**: unchanged. It is user-facing docs and keeps its own API table.
- **Tests**: add tests for the new scenarios (runtime tests and `test/types.check.ts`), so every spec scenario stays covered. No library code or type changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `api-typings`: add requirements for nullable fields, weekday name casing, and the tournament type hierarchy.
- `client-configuration`: add a requirement for namespaced endpoint methods and their argument order.
- `court-booking`: extend "Rentable equipment" so the client returns hidden (`isVisible: false`) items unfiltered.

These record existing behavior. The client does not change.

## Impact

- Files: `AGENTS.md`, `test/` (new tests only), `openspec/specs/{api-typings,client-configuration,court-booking}/spec.md` (on archive).
- Agents lose the inline API reference in their always-loaded context. They read the matching spec instead.
- No API, type, dependency or runtime changes.
