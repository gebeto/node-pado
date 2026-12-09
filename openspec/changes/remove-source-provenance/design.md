# Design

## Context

See proposal.md for the motivation. Source mentions sit in four kinds of places: user docs (README.md), agent docs (AGENTS.md), JSDoc/comments in `src/`, and test names/comments. Many of them also carry real information (a type is a placeholder, a field name is unconfirmed, an endpoint needs repeated-key arrays). That information must survive; only the "where it came from" part goes.

## Goals / Non-Goals

**Goals:**
- No mention of Charles, `.chlz` captures, the iOS app or web app/bundle as a source, `_next` chunk paths, or reverse-engineering in README.md, AGENTS.md, `src/` or `test/`.
- Keep every uncertainty marker, in source-neutral words.

**Non-Goals:**
- Changing any default, header, query encoding or public name.
- Touching `openspec/` or rewriting git history.
- Removing `*.chlz` from `.gitignore` (see Decisions).

## Decisions

1. **Neutral uncertainty wording.** Use one fixed phrase set so it is greppable:
   - Response placeholders: `TODO: response shape not confirmed.`
   - Guessed request bodies: `Field names not confirmed.`
   - Types only ever seen empty: `TODO: response shape not confirmed (only empty results seen).`
   - README/API table `(guess)` → `(unconfirmed)`.
   Alternative considered: drop the notes entirely. Rejected by the user; placeholder types would look final.

2. **Array format described per endpoint, not per source.** README/AGENTS.md and `src/http.ts` say "comma-joined by default; some endpoints use repeated keys (`arrayFormat: "repeat"`)" and list the exceptions, instead of "iOS format" vs "web format". The `buildQuery` doc drops "iOS app's format" / "web app's format (axios `indexes: null`)".

3. **Behavior notes keep the behavior, drop the actor.** E.g. "the client drops `sports` when `courtId` is given" instead of "as the web app does"; "`duration` is in minutes, typically 30–180" instead of "the web app sends only 30–180"; `appVersion` JSDoc: "Defaults to `2.0.6`." Headers `user-type: ios` / `app-version` are described as defaults, not as impersonating the app.

4. **Rename `test/web-endpoints.test.ts` → `test/extended-endpoints.test.ts`.** The file name itself names the source. Merging into `endpoints.test.ts` was considered but would make a ~1,000-line file for no gain. `bun test` picks it up by glob, so no config changes.

5. **Keep `*.chlz` in `.gitignore`.** It is a safety net against committing traffic recordings with real tokens; removing it adds risk for no user-visible gain. It is a bare glob, not documentation. AGENTS.md's security note becomes "never commit recorded API traffic, tokens, `.env` or `pado.ts`".

6. **AGENTS.md "Adding or extending an endpoint".** Step 1 becomes source-neutral ("Confirm the endpoint's request and response against the live API, read-only, using `.env` tokens"). The capture-format and capture-replay sections are deleted; their only remaining useful rule (never commit real responses as fixtures) is already in Security.

## Risks / Trade-offs

- [A mention is missed] → Final check greps `README.md AGENTS.md src test` for `charles|chlz|captur|bundle|web app|web client|web-bundle|reverse|_next|ios app|iOS capture` (case-insensitive) and reviews each hit; allowed hits are `bundleEnv` (an API field), the mock-fetch "captured" wording in `test/helpers.ts`, and `state=web` (an API parameter).
- [Rewording loses a real constraint] → Rewrite each note in place, keeping its technical content; `bun run typecheck && bun test` guards against accidental code edits.
- [Old wording remains in `openspec/` and git history] → Accepted by the user's decision.
