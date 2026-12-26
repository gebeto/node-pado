# league-standings Specification

## Purpose

Exposes the read-only league views for Champions League and Team League tournaments: standings, matches or encounters, squads, final placements, and the cross-tournament schedule.

## Requirements

### Requirement: Champions League per-tournament views
For a tournament id, `championsLeague.getStandings(id, { phase? })`, `getMatches(id, { include?, stages? })` and `getPlacements(id)` SHALL send `GET /champions-league/<id>/standings`, `/matches` and `/placements` respectively. `phase` SHALL be sent only when given. Non-empty `include` and `stages` arrays SHALL be sent comma-joined.

#### Scenario: Standings
- **WHEN** `championsLeague.getStandings(500)` is called
- **THEN** a `GET /champions-league/500/standings` is sent

#### Scenario: Placements
- **WHEN** `championsLeague.getPlacements(500)` is called
- **THEN** a `GET /champions-league/500/placements` is sent

#### Scenario: Standings of a phase
- **WHEN** `championsLeague.getStandings(500, { phase: "upper" })` is called
- **THEN** the query is exactly `phase=upper`

#### Scenario: Selected match blocks
- **WHEN** `championsLeague.getMatches(500, { include: ["group_stage", "champions"], stages: ["FINAL"] })` is called
- **THEN** `include` decodes to `group_stage,champions` and `stages` decodes to `FINAL`

### Requirement: Champions League schedule
`championsLeague.getSchedule(tournamentIds)` SHALL send `GET /champions-league/schedule`, with `tournamentIds` in the repeated-key array format.

#### Scenario: Schedule for two tournaments
- **WHEN** `championsLeague.getSchedule([500, 501])` is called
- **THEN** the query is exactly `tournamentIds=500&tournamentIds=501`

### Requirement: Team League per-tournament views
For a tournament id, `teamLeague.getSquads(id)`, `getStandings(id)`, `getEncounters(id, { include?, stages? })` and `getPlacements(id)` SHALL send `GET /team-league/<id>/squads`, `/standings`, `/encounters` and `/placements` respectively. Non-empty `include` and `stages` arrays SHALL be sent comma-joined.

#### Scenario: Encounters
- **WHEN** `teamLeague.getEncounters(600)` is called
- **THEN** a `GET /team-league/600/encounters` is sent

#### Scenario: Squads
- **WHEN** `teamLeague.getSquads(600)` is called
- **THEN** a `GET /team-league/600/squads` is sent

#### Scenario: Encounter stages
- **WHEN** `teamLeague.getEncounters(600, { stages: ["SF", "FINAL"] })` is called
- **THEN** `stages` decodes to `SF,FINAL`
