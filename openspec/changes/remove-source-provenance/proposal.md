# Proposal

## Why

The README, AGENTS.md, source comments and tests say where the API knowledge came from: a Charles Proxy capture of the iOS app, the pado.app web client's JS bundle, "reverse-engineering", "captured" responses. That provenance should not ship with the library. The docs and code should describe the API and the client's behavior, not how they were discovered.

## What Changes

- **README.md**: rewrite the description (a single total of 108 endpoints, no split by source), the "Special Gotchas" intro and bullets, and the `(guess)` notes in the API table so none of them name Charles, a capture, the iOS app as a source, the web app/bundle, or reverse-engineering. Uncertainty stays, in neutral words (e.g. "response shape not confirmed").
- **AGENTS.md** (and thus `CLAUDE.md`, which imports it): remove the "Origin" / "Second source" lines, the whole "Charles capture format (`.chlz`)" section, the capture-replay testing section, and the Charles step in "Adding or extending an endpoint". Reword the structure tree, quirks, security notes and known gaps without source names.
- **`src/`**: replace provenance in JSDoc and comments (`seen only in web bundle, no capture`, `the web app sends…`, `the captured iOS build`, `the iOS app's format`, `Web bundle:` section headers, `only empty arrays were captured`) with neutral notes such as `TODO: response shape not confirmed`.
- **`test/`**: rename `test/web-endpoints.test.ts` to `test/extended-endpoints.test.ts` and reword its header; reword the `Web-bundle endpoints` section comment in `test/types.check.ts` and the `(iOS capture)` labels.
- No runtime behavior changes. Default headers (`app-version: 2.0.6`, `user-type: ios`), query encoding, the `state=web` OAuth parameter and all public names stay the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a documentation and comment cleanup with no change to client behavior, so the change sets `skip_specs: true`.

## Impact

- Files: `README.md`, `AGENTS.md`, `src/PadoClient.ts`, `src/http.ts`, `src/types/{analytics,booking,clubs,communities,leagues,locations,misc,tournaments,users}.ts`, `test/web-endpoints.test.ts` (renamed), `test/types.check.ts`, `test/endpoints.test.ts` (comments only, if any).
- Out of scope, by the user's decision: everything under `openspec/` (existing changes and specs keep their wording). Also out of scope: git history, which still contains the old text.
- No API, type or dependency changes.
