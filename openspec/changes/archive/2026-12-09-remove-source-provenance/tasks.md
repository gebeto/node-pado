# Tasks

## 1. Source code comments

- [x] 1.1 Reword provenance in `src/http.ts` (`buildQuery` / `ArrayFormat` docs: no "iOS app's format" / "web app's format" / axios note) and `src/PadoClient.ts` (`appVersion` "captured iOS build", analytics cleaning "web app's", `locations.states` "web bundle", login "guess" note) per design Decisions 1–3; verify `grep -niE "web app|web bundle|captur|ios app|ios build" src/http.ts src/PadoClient.ts` returns nothing.
- [x] 1.2 Reword `src/types/{analytics,booking,clubs,leagues,locations,tournaments,users}.ts`: file headers ("Source: the pado.app web bundle…"), `// ---- Web bundle: …` section headers, every `seen only in web bundle, no capture` TODO, and "the web app …" field notes, using the fixed phrases from design Decision 1; verify with `grep -niE "web|captur|guess" src/types/*.ts` (only API field names such as `bundleEnv` may remain).
- [x] 1.3 Reword `src/types/{misc,communities}.ts` "only empty pages/arrays were captured" and the update-tokens "only an error response was captured" notes; verify `bun run typecheck` passes.

## 2. Tests

- [x] 2.1 `git mv test/web-endpoints.test.ts test/extended-endpoints.test.ts` and replace its header comment with a neutral one ("Additional endpoints. Mock fetch and placeholder data only."); verify `bun test` still runs and passes the same number of tests as before.
- [x] 2.2 Reword the `Web-bundle endpoints` section comment in `test/types.check.ts` and any `iOS capture` labels in `test/endpoints.test.ts`; verify `bun run typecheck && bun test` pass.

## 3. Documentation

- [x] 3.1 README.md: rewrite the Description paragraph (108 endpoints, no Charles/iOS-capture/web-bundle split), the Gotchas intro ("Things found while reverse-engineering…"), the Login / Refresh / Placeholder types / Two array formats / iOS-app bullets, and `(guess)` → `(unconfirmed)` in the API table; verify the README grep from design "Risks" returns no hits.
- [x] 3.2 AGENTS.md: remove the Origin and Second source bullets (replace with a one-line neutral overview and the 108 count), delete the "Charles capture format (`.chlz`)" section and the capture-replay testing bullets, rewrite "Adding or extending an endpoint" step 1, the structure-tree `(web bundle)` / `(iOS capture)` labels, the quirks (array format, equipment, analytics, `/unified-clubs`, auth, error header, websocket, empty lists), Security and Known gaps, and `(guess)` → `(unconfirmed)` in the API table; update the test file name in the tree to `extended-endpoints.test.ts`; verify the same grep returns no hits in AGENTS.md.
- [x] 3.3 Rename "Web-bundle endpoints" wording in README/AGENTS.md test descriptions to match the renamed test file; verify no reference to `web-endpoints.test.ts` remains with `grep -rn "web-endpoints" README.md AGENTS.md test src`.

## 4. Final check

- [x] 4.1 Run `grep -rniE "charles|chlz|captur|bundle|web app|web client|web-bundle|reverse|_next|ios app|ios capture" README.md AGENTS.md src test` and confirm each remaining hit is an allowed exception (`bundleEnv` API field, mock-fetch wording in `test/helpers.ts`); run `bun run typecheck && bun test` and confirm both pass; confirm `git diff --stat` touches no files under `openspec/` other than this change and `.gitignore` is unchanged.
