export type ScoreType = 'khalol' | 'yonbosh' | 'chala';
export type PenaltyType = 'tanbek' | 'dakki' | 'girom';

export interface ScoreEvent {
  type: ScoreType | PenaltyType;
  timestamp: number;
  competitor: 'green' | 'blue';
}

export interface Competitor {
  name: string;
  club: string;
  khalol: number;
  yonbosh: number;
  chala: number;
  tanbek: number;
  dakki: number;
  girom: number;
}

export interface MatchState {
  resultConfirmed?: boolean;
  correctionSnapshot?: MatchState;
  sessionId?: string;
  green: Competitor;
  blue: Competitor;
  timeRemaining: number; // in seconds
  matchDuration: number; // 180 or 240 seconds
  isRunning: boolean;
  jazuActive: boolean;
  jazuTriggered: boolean;
  scoreOccurred: boolean;
  winner: 'green' | 'blue' | null;
  winReason: string | null;
  round: string;
  weightCategory: string;
  scoreHistory: ScoreEvent[];
}

export const INITIAL_COMPETITOR: Competitor = {
  name: '',
  club: '',
  khalol: 0,
  yonbosh: 0,
  chala: 0,
  tanbek: 0,
  dakki: 0,
  girom: 0,
};
