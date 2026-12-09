# Tasks

## 1. Tests for the new spec scenarios

- [x] 1.1 In `test/PadoClient.test.ts` under `client-configuration`, add tests for "Detached method" (`const { getById } = client.users; getById(1)` sends `GET /v2/users/1`) and "Call options after defaulted params" (`app.getNews(undefined, { signal })` sends `page=1&limit=10` and rejects once aborted); verify with `bun test test/PadoClient.test.ts`
- [x] 1.2 In `test/extended-endpoints.test.ts` under `court-booking`, add "Hidden items returned": mock two equipment items, one `isVisible: false`, and assert both are returned; verify with `bun test test/extended-endpoints.test.ts`
- [x] 1.3 In `test/types.check.ts`, add checks for: `@ts-expect-error` on `client.users = {} as any`; `User["description"]` accepts `null` and a string; `day: "monday"` on `WorkingHours` and `days: ["Monday"]` on `PriceSlot`; a `Tournament` passed where `TournamentBase` is expected; `@ts-expect-error` on reading `players` from a `TournamentBase`. Use placeholder data only; verify with `bun run typecheck`

## 2. Slim AGENTS.md

- [x] 2.1 For every fact in the AGENTS.md sections being removed (Architecture, API reference, `typed()` values, defaults table, API quirks, public type conventions), confirm a spec in `openspec/specs/` or this change's delta specs states it; list any fact with no home and either add it to a delta spec (with a test) or keep it under "API notes". Verify the list is empty or resolved
- [x] 2.2 Rewrite AGENTS.md per design.md decision 1: keep overview, Bun tooling and commands, runtime-agnostic rule, structure tree, contributor code conventions, testing, security and privacy, known gaps; add a short "API notes" list (`x-min-app-version`, token lifetimes, undocumented websocket format, ~5 MB unfiltered `/unified-clubs`, error-body shape); remove the behavior sections. Verify by grepping AGENTS.md for `| \`auth\` |`, `## API quirks` and `Defaults the client applies` with no matches
- [x] 2.3 Add a "Specs" section to AGENTS.md: state that `openspec/specs/` is the source of truth for client behavior, tell agents to read the matching spec before changing an endpoint, and include a capability index table mapping each of the 22 spec folders to the namespaces or topics it covers. Verify every folder in `openspec/specs/` appears in the table exactly once
- [x] 2.4 Update "Adding or extending an endpoint" step 5 to "Update README.md, and record the behavior in the matching spec through an OpenSpec change"; update the Testing note that tests cover every spec scenario. Verify by reading the section
- [x] 2.5 Confirm CLAUDE.md still contains only `@AGENTS.md` and README.md is unchanged (`git diff --stat` lists neither)

## 3. Integration check

- [x] 3.1 Run `bun run typecheck && bun test` and `openspec validate move-agent-docs-into-specs --strict`; all pass

## Workflow follow-up

- Archive the change to merge the delta specs into `openspec/specs/`.
