/**
 * Player level: grade bands and the onboarding questionnaire.
 * `RatingGrade` itself lives in `common.ts` (used by `RatingObj`).
 */
import type { RatingGrade } from "./common.ts";

/** Item of `GET /users/rating-grades` — one grade band. */
export interface RatingGradeBand {
  grade: RatingGrade;
  /** Hex color for the grade badge. */
  color: string;
  minElo: number;
  maxElo: number;
  minAlternativeRating: number;
  maxAlternativeRating: number;
}

export interface QuestionnaireOption {
  id: number;
  /** Answer letter, e.g. `A`. */
  key: string;
  label: string;
  points: number;
  iconUrl: string;
}

export interface QuestionnaireQuestion {
  id: number;
  sortOrder: number;
  title: string;
  description: string;
  options: QuestionnaireOption[];
}

export interface QuestionnaireBlock {
  block: number;
  questions: QuestionnaireQuestion[];
}

/** `GET /questionnaire` params. */
export interface QuestionnaireParams {
  /** Defaults to the client locale, then `en`. */
  lang?: string;
  /** 1-based block; all blocks when omitted. */
  block?: number;
}

/** `GET /questionnaire` — the onboarding level questionnaire. */
export interface Questionnaire {
  totalBlocks: number;
  blocks: QuestionnaireBlock[];
}

/** One answer of `POST /questionnaire/submit`. */
export interface QuestionnaireAnswer {
  questionId: number;
  optionId: number;
}

/** Response of `POST /questionnaire/submit` — the scored level. */
export interface QuestionnaireResult {
  totalScore: number;
  elo: number;
  alternativeRating: number;
  grade: RatingGrade;
}
