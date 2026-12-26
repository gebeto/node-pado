# notifications Specification

## Purpose

Covers how the user is kept informed: the in-app notification inbox, unread chat counts, and registration of device push tokens (FCM and iOS Live Activities).

## Requirements

### Requirement: Notification inbox
`notifications.list(params)` SHALL send `GET /notifications` with `page=1` and `limit=50` by default. Given values override these. It SHALL also send any given `internalClubId`, `sortOrder` and `search`. It resolves to a paginated list of notifications that also includes `unreadCount`.

#### Scenario: Default page
- **WHEN** `notifications.list()` is called
- **THEN** the query is `page=1&limit=50`

#### Scenario: Search a club's notifications
- **WHEN** `notifications.list({ internalClubId: 5, search: "court" })` is called
- **THEN** the query is exactly `internalClubId=5&limit=50&page=1&search=court`

### Requirement: Unread chat count
`chats.countUnread({ type?, chat_id? })` SHALL send `GET /chats/count-unread` with `type`, which defaults to `PERSONAL`, and with `chat_id` only when it is given. It resolves to `{ total, chat_total }`.

#### Scenario: Default chat type
- **WHEN** `chats.countUnread()` is called
- **THEN** a `GET /chats/count-unread?type=PERSONAL` is sent

#### Scenario: Unread count for one chat
- **WHEN** `chats.countUnread({ chat_id: 12 })` is called
- **THEN** the query is exactly `chat_id=12&type=PERSONAL`

### Requirement: Push device registration
`users.registerDevice({ token })` SHALL send `POST /users/device` with the FCM token as the JSON body. It resolves to whatever the server returns, which is empty in practice.

#### Scenario: Register FCM token
- **WHEN** `users.registerDevice({ token: "fcm-token" })` is called
- **THEN** a `POST /users/device` is sent with body `{"token":"fcm-token"}`

### Requirement: Live Activity token registration
`liveActivities.registerPushToStartToken(body)` SHALL send `POST /live-activities/push-to-start-token` with a JSON body containing `token`, `deviceId`, `attributesType`, `bundleEnv` and `frequentPushesEnabled`.

#### Scenario: Register push-to-start token
- **WHEN** `liveActivities.registerPushToStartToken({ token: "ab12", deviceId: "dev", attributesType: "PadoMatchAttributes", bundleEnv: "production", frequentPushesEnabled: true })` is called
- **THEN** a `POST /live-activities/push-to-start-token` is sent with that object as its JSON body

### Requirement: Push device unregistration
`users.unregisterDevice({ token })` SHALL send `DELETE /users/device` with the FCM token as the JSON body `{ "token": <token> }` and `Content-Type: application/json`. It resolves to whatever the server returns, which is empty in practice.

#### Scenario: Unregister FCM token
- **WHEN** `users.unregisterDevice({ token: "fcm-token" })` is called
- **THEN** a `DELETE /users/device` is sent with the body `{"token":"fcm-token"}`

### Requirement: Live Activity token unregistration
`liveActivities.unregisterPushToStartToken({ deviceId, attributesType })` SHALL send `DELETE /live-activities/push-to-start-token` with the JSON body `{ "deviceId": <deviceId>, "attributesType": <attributesType> }`. It resolves to `undefined` on the server's `204`.

#### Scenario: Unregister push-to-start token
- **WHEN** `liveActivities.unregisterPushToStartToken({ deviceId: "dev", attributesType: "PadoMatchAttributes" })` is called and the server answers `204`
- **THEN** a `DELETE /live-activities/push-to-start-token` is sent with that object as its JSON body, and the call resolves to `undefined`
