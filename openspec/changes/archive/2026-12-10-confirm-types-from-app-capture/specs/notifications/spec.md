# Spec Delta

## ADDED Requirements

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
