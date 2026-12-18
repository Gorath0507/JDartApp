export type GameMode = 301 | 501;
export type InMode = 'straight' | 'double';
export type OutMode = 'straight' | 'double';
export type Multiplier = 1 | 2 | 3;
export type InputMode = 'keypad' | 'board';

export interface DartTarget {
  segment: number; // 0 (Miss), 1..20, 25 (Bull)
  multiplier: Multiplier; // 1, 2 (25*2 = Bull 50), 3 (only for 1..20)
}

export interface DartThrow extends DartTarget {
  points: number; // Raw value of the hit (0..60)
  countedPoints: number; // Points actually deducted (0 if not doubled in yet or bust)
  label: string; // e.g. "T20", "D16", "20", "25", "Bull", "Miss"
  isDouble: boolean; // True for D1..D20 and Bull (D25 = 50)
  wasDoubleInUnlock?: boolean;
  wasBust?: boolean;
  wasCheckoutAttempt?: boolean;
  boardPos?: { x: number; y: number };
}

export interface CheckoutRoute {
  darts: string[];
  targets: DartTarget[];
  isRecommended: boolean;
}

export interface VisitRecord {
  id: number;
  playerId: string;
  playerName: string;
  legNumber: number;
  setNumber: number;
  darts: DartThrow[];
  totalScored: number;
  isBust: boolean;
  isCheckout: boolean;
  remainingAfter: number;
}

export interface PlayerStats {
  dartsThrownLeg: number;
  dartsThrownMatch: number;
  pointsScoredLeg: number;
  pointsScoredMatch: number;
  bestVisit: number;
  count100Plus: number;
  count140Plus: number;
  count180: number;
  checkoutAttempts: number;
  checkoutHits: number;
  highestCheckout: number;
  bestLegDarts: number | null;
}

export interface PlayerState {
  id: string;
  name: string;
  score: number;
  hasDoubledIn: boolean;
  legsWon: number;
  totalLegsWon: number;
  setsWon: number;
  lastVisitScore: number | null;
  lastVisitBust: boolean;
  stats: PlayerStats;
}

export interface GameConfig {
  mode: GameMode;
  inMode: InMode;
  outMode: OutMode;
  legsToWinSet: number;
  setsToWinMatch: number;
  randomizeStarter: boolean;
  shuffleOrder: boolean;
}

export type MatchStatus = 'setup' | 'playing' | 'leg_finished' | 'match_finished';

export interface MatchEvent {
  id: number;
  type: 'dart' | 'visit_complete' | 'bust' | 'leg_won' | 'match_won' | 'double_in';
  playerName: string;
  dartLabel?: string;
  dartPoints?: number;
  visitTotal?: number;
  is180?: boolean;
  isHighScore?: boolean;
  legDarts?: number;
  checkoutDarts?: string[];
}

export interface MatchSnapshot {
  status: MatchStatus;
  players: PlayerState[];
  currentPlayerIndex: number;
  legStarterIndex: number;
  setStarterIndex: number;
  currentLegNumber: number;
  currentSetNumber: number;
  currentVisitDarts: DartThrow[];
  visitStartScore: number;
  visitStartDoubledIn: boolean;
  visitLog: VisitRecord[];
  winnerId: string | null;
  legWinnerId: string | null;
  winningDarts: DartThrow[];
}

export interface MatchState extends MatchSnapshot {
  config: GameConfig;
  initialStarterName: string | null;
  showStarterReveal: boolean;
  lastEvent: MatchEvent | null;
  eventCounter: number;
  history: MatchSnapshot[];
}

export interface AppPreferences {
  soundEnabled: boolean;
  voiceEnabled: boolean;
  inputMode: InputMode;
  showLiveStats: boolean;
  lastPlayerNames: string[];
  savedPlayerRoster: string[];
  lastConfig: GameConfig;
}
