# assistant Specification

## Purpose

Covers the read-only endpoints of the in-app AI assistant: availability and quotas, suggested prompts, and the user's past conversations.

## Requirements

### Requirement: Assistant channel
Every assistant endpoint SHALL send a `channel` query parameter. It defaults to `PLAYER_APP` and can be overridden with `params.channel`.

#### Scenario: Default channel
- **WHEN** `assistant.getStatus()` is called
- **THEN** a `GET /assistant/status?channel=PLAYER_APP` is sent

### Requirement: Assistant status
`assistant.getStatus(params)` SHALL send `GET /assistant/status`, with `internalClubId` only when it is given, and resolve to `{ enabled, reason, messagesLeftToday, voiceSecondsLeftToday }`.

#### Scenario: Read status
- **WHEN** the server answers with `enabled: true`
- **THEN** the call resolves to that status object

#### Scenario: Status for a club in the CRM
- **WHEN** `assistant.getStatus({ channel: "CRM", internalClubId: 26 })` is called
- **THEN** the query is exactly `channel=CRM&internalClubId=26`

### Requirement: Assistant suggestions
`assistant.getSuggestions(params)` SHALL send `GET /assistant/suggestions` and resolve to `{ items: { id, text }[] }`.

#### Scenario: Read suggestions
- **WHEN** `assistant.getSuggestions()` is called
- **THEN** a `GET /assistant/suggestions?channel=PLAYER_APP` is sent

### Requirement: Assistant conversations
`assistant.listConversations(params)` SHALL send `GET /assistant/conversations` with `channel`, plus `page` (default `1`) and `limit` (default `10`), and `internalClubId` only when it is given. It resolves to a paginated list of conversations, each with `id`, `title`, `turnCount` and `lastMessageAt`.

#### Scenario: Default conversations page
- **WHEN** `assistant.listConversations()` is called
- **THEN** the query is `channel=PLAYER_APP&page=1&limit=10`

#### Scenario: Club conversations
- **WHEN** `assistant.listConversations({ channel: "CRM", internalClubId: 26 })` is called
- **THEN** the query contains `internalClubId=26`
