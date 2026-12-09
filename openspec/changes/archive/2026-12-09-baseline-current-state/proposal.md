# Proposal

## Why

The project adopted OpenSpec after `PadoClient` already existed, so `openspec/specs/` is empty. Future changes need specs to write deltas against. This change records how the client behaves today (iOS app v2.0.6 capture, 37 endpoints) as the starting set of specs. It adds no new behavior.

## What Changes

- Record the current, observed behavior of the `node-pado` library as requirements with scenarios. Each one points at the code that implements it.
- No runtime behavior changes. Nothing in `src/` is modified.
- Add capture-free tests in `test/PadoClient.test.ts` that check the recorded scenarios with a mock `fetch` and placeholder data. This makes the baseline verifiable and closes the "empty test suite" gap that `AGENTS.md` lists.
- Archive the change so the specs move into `openspec/specs/`.

## Capabilities

### New Capabilities
- `client-configuration`: constructor options, defaults, default request headers, cookie and credentials handling per runtime, and runtime-agnostic distribution.
- `http-transport`: the request pipeline. Covers URL and query building, JSON bodies, response parsing, `PadoApiError`, abort signals, and the `request()` escape hatch.
- `session-auth`: token storage, automatic refresh on 401 with a single shared refresh, `auth.updateTokens`, JWT decoding helpers, and `socketUrl()`.
- `app-metadata`: soft update, news, remote config, and currencies endpoints.
- `players`: user profile, current user, leaderboard, and coaches endpoints.
- `clubs`: unified clubs list and locations, user bookings, and wallets.
- `events`: the `typed()` endpoints for tournaments, open matches, trainings, and camps, including how each one formats `communityIds`.
- `communities`: community listing, details, races, players, and notification settings.
- `notifications`: notifications list, unread chat count, FCM device registration, and iOS Live Activity push-to-start token registration.
- `assistant`: AI assistant status, suggestions, and conversations.
- `api-typings`: the public type model and its conventions. Covers open unions, raw field names, pagination shapes, the club discriminated union, and placeholder types.

### Modified Capabilities

None. No specs exist yet.

## Impact

- New files under `openspec/changes/baseline-current-state/`. After archive, they move to `openspec/specs/<capability>/spec.md`.
- `test/PadoClient.test.ts` gets capture-free unit tests. It is empty today.
- No change to the public API, `package.json`, or the runtime.
- Known gaps are recorded as current behavior, not fixed: placeholder types, the unverified `update-tokens` response, no login endpoint, and no socket client.
