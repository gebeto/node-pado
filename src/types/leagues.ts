/**
 * Champions League and Team League views (per tournament id).
 *
 * Shapes follow the server's OpenAPI description. Single matches, rounds and
 * schedule entries are open records: the description nests them deeply and
 * they have not been seen live.
 */
import type {
  ClBracketStage,
  ClMatchesInclude,
  ClPhaseId,
  DateString,
  OpenUnion,
  UserTournamentRole,
} from "./common.ts";
import type { UserType } from "./users.ts";

/** A single league match or encounter. Not expanded from the description. */
export type LeagueMatch = Record<string, unknown>;

/** Matches of a bracket, by knockout stage. */
export type LeagueBracketStages = Partial<
  Record<Exclude<ClBracketStage, "group">, LeagueMatch[]>
>;

export type LeagueBracketType = OpenUnion<
  "champions" | "consolation" | "grand_final" | "placement"
>;

/** A playoff bracket (`ClBracketEntryDto` / `TeamLeagueStagedBracketEntryDto`). */
export interface LeagueBracket {
  type: LeagueBracketType;
  label: string;
  /** Placement brackets: the first place this bracket resolves (1, 3, 5, 9…). */
  placementStart?: number | null;
  stages: LeagueBracketStages;
}

/** Group-stage matches of one group, by round. */
export interface LeagueGroupMatches {
  groupIndex: number;
  groupName: string;
  groupId: number;
  rounds: Record<string, unknown>[];
}

export interface LeagueGroupStageBlock {
  groups: LeagueGroupMatches[];
}

/** `GET /champions-league/:id/standings` / `/matches` params. Arrays are comma-joined. */
export interface ChampionsLeagueStandingsParams {
  /** Omit for the initial group stage. */
  phase?: ClPhaseId;
}

/** `include` / `stages` of league match and encounter views. Arrays are comma-joined. */
export interface LeagueMatchesParams {
  include?: ClMatchesInclude[];
  /** Playoff stages; applies to bracket blocks only. */
  stages?: ClBracketStage[];
}

/** Player of a Champions League pair (`ClPlayerDto`). */
export interface LeaguePlayer {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  photoLink?: string | null;
  rating?: number;
  /** Thousandths (`3230` = 3.23). */
  alternativeRating?: number;
  nationalityCountry?: Record<string, unknown> | null;
  type: UserType;
}

export interface LeaguePair {
  id: number;
  player1?: LeaguePlayer | null;
  player2?: LeaguePlayer | null;
}

/** A row of a Champions League group table (`ClGroupStandingDto`). */
export interface ChampionsLeagueStandingRow {
  pairId: number;
  /** 0 = A, 1 = B, … */
  groupIndex: number;
  wins: number;
  losses: number;
  draws: number;
  /** Wins × 2 + draws. */
  matchPoints: number;
  setsWon: number;
  setsLost: number;
  setDifference: number;
  gamesWon: number;
  gamesLost: number;
  gameDifference: number;
  averageRating: number;
  averageAlternativeRating: number;
  ratingChange: number;
  alternativeRatingChange: number;
  /** 1-based position in the group. */
  position: number;
  pair?: LeaguePair;
}

/** Item of `GET /champions-league/:id/standings` — one group (`ClGroupDto`). */
export interface LeagueStanding {
  /** 0 = A, 1 = B, … */
  groupIndex: number;
  groupName: string;
  groupId: number;
  standings: ChampionsLeagueStandingRow[];
}

/** A phase of a two-phase Champions League (`ClPhaseDto`). */
export interface ChampionsLeaguePhase {
  phaseId: ClPhaseId;
  label: string;
  /** `null` for groups only. */
  playoffType?: OpenUnion<
    | "placement_brackets"
    | "dual_brackets"
    | "single_elimination"
    | "double_elimination"
    | "multi_brackets"
  > | null;
  groupStage?: LeagueGroupStageBlock | null;
  brackets: LeagueBracket[];
}

/** `GET /champions-league/:id/matches` (`ClMatchesResponseDto`). */
export interface ChampionsLeagueMatches {
  /** `true`: brackets live inside `phases`, top-level `brackets` is empty. */
  isPhasedTournament: boolean;
  groupStage?: LeagueGroupStageBlock | null;
  brackets: LeagueBracket[];
  /** Only when `isPhasedTournament` is `true`; one or two entries. */
  phases?: ChampionsLeaguePhase[];
}

/** Item of `GET /champions-league/:id/placements` (`ClPlacementDto`). */
export interface LeaguePlacement {
  /** 1 = winner. Shared by eliminated pairs of the same round. */
  placement: number;
  ratingChange: number;
  alternativeRatingChange: number | null;
  pair: LeaguePair;
  /** `null` for non-phase tournaments. */
  phaseId?: ClPhaseId | null;
}

/** Item of `GET /champions-league/schedule` — one date (`ScheduleDateGroupDto`). */
export interface LeagueScheduleEntry {
  /** UTC date, or `unscheduled`. */
  date: OpenUnion<"unscheduled"> | DateString;
  courts: {
    /** Court name, or `unassigned`. */
    court: string;
    matches: Record<string, unknown>[];
  }[];
}

/** Member of a Team League squad (`SquadMemberDto`). Contacts are `null` unless the caller runs the tournament. */
export interface TeamLeagueSquadMember {
  userId: number;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  rating: number;
  alternativeRating: number;
  ratingObj: Record<string, unknown> | null;
  photoLink: string | null;
  role: UserTournamentRole;
  telegram: string | null;
  instagram: string | null;
  whatsapp: string | null;
  isCaptain: boolean;
  ratingChange: number;
  alternativeRatingChange: number;
}

/** Item of `GET /team-league/:id/squads` (`SquadResponseDto`). */
export interface TeamLeagueSquad {
  id: number;
  tournamentId: number;
  name: string;
  logoLink?: string | null;
  captainId: number | null;
  members: TeamLeagueSquadMember[];
}

/** A row of a Team League group table. */
export interface TeamLeagueStandingRow {
  squadId: number;
  squadName: string;
  logoLink?: string | null;
  position: number;
  encountersPlayed: number;
  encountersWon: number;
  encountersDrawn: number;
  encountersLost: number;
  /** 3 per win, 1 per draw. */
  points: number;
  linesWon: number;
  linesLost: number;
  lineDifference: number;
  gamesWon: number;
  gamesLost: number;
  gameDifference: number;
}

/** `GET /team-league/:id/standings` (`TeamLeagueStandingsResponseDto`). */
export interface TeamLeagueStandings {
  tournamentId: number;
  /** Ordered by group index. */
  groups: {
    groupId: number;
    groupIndex: number;
    groupName: string;
    standings: TeamLeagueStandingRow[];
  }[];
}

/** A single Team League encounter. Not expanded from the description. */
export type TeamLeagueEncounter = Record<string, unknown>;

/** `GET /team-league/:id/encounters` (`TeamLeagueEncountersResponseDto`). */
export interface TeamLeagueEncounters {
  groupStage?: { groups: Record<string, unknown>[] } | null;
  brackets: {
    type: LeagueBracketType;
    label: string;
    placementStart?: number | null;
    stages: Partial<Record<Exclude<ClBracketStage, "group">, TeamLeagueEncounter[]>>;
  }[];
}

/** Item of `GET /team-league/:id/placements` (`TeamLeaguePlacementDto`). */
export interface TeamLeaguePlacement {
  /** 1 = champion. */
  placement: number;
  squad: {
    id: number;
    name: string;
    captainId: number | null;
    logoLink?: string | null;
    averageRating: number;
    averageAlternativeRating: number;
    ratingChange: number;
    alternativeRatingChange: number;
    members: TeamLeagueSquadMember[];
  };
}
