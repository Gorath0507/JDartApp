import { createDartThrow, isOneDartFinishScore } from './dartMath';
import type {
  GameConfig,
  MatchEvent,
  MatchSnapshot,
  MatchState,
  Multiplier,
  PlayerState,
  PlayerStats,
  VisitRecord,
} from './types';

export const DEFAULT_CONFIG: GameConfig = {
  mode: 501,
  inMode: 'straight',
  outMode: 'double',
  legsToWinSet: 1,
  setsToWinMatch: 1,
  randomizeStarter: true,
  shuffleOrder: false,
};

const MAX_UNDO_HISTORY = 500;

function createInitialStats(): PlayerStats {
  return {
    dartsThrownLeg: 0,
    dartsThrownMatch: 0,
    pointsScoredLeg: 0,
    pointsScoredMatch: 0,
    bestVisit: 0,
    count100Plus: 0,
    count140Plus: 0,
    count180: 0,
    checkoutAttempts: 0,
    checkoutHits: 0,
    highestCheckout: 0,
    bestLegDarts: null,
  };
}

function clonePlayer(p: PlayerState): PlayerState {
  return {
    ...p,
    stats: { ...p.stats },
  };
}

function createSnapshot(state: MatchState): MatchSnapshot {
  return {
    status: state.status,
    players: state.players.map(clonePlayer),
    currentPlayerIndex: state.currentPlayerIndex,
    legStarterIndex: state.legStarterIndex,
    setStarterIndex: state.setStarterIndex,
    currentLegNumber: state.currentLegNumber,
    currentSetNumber: state.currentSetNumber,
    currentVisitDarts: state.currentVisitDarts.map((d) => ({ ...d })),
    visitStartScore: state.visitStartScore,
    visitStartDoubledIn: state.visitStartDoubledIn,
    visitLog: state.visitLog, // Immutable append-only array, safe to share reference
    winnerId: state.winnerId,
    legWinnerId: state.legWinnerId,
    winningDarts: state.winningDarts.map((d) => ({ ...d })),
  };
}

export function createInitialMatchState(config: GameConfig = DEFAULT_CONFIG): MatchState {
  return {
    config: { ...config },
    status: 'setup',
    players: [],
    currentPlayerIndex: 0,
    legStarterIndex: 0,
    setStarterIndex: 0,
    currentLegNumber: 1,
    currentSetNumber: 1,
    currentVisitDarts: [],
    visitStartScore: config.mode,
    visitStartDoubledIn: config.inMode === 'straight',
    visitLog: [],
    winnerId: null,
    legWinnerId: null,
    winningDarts: [],
    initialStarterName: null,
    showStarterReveal: false,
    lastEvent: null,
    eventCounter: 0,
    history: [],
  };
}

export type MatchAction =
  | {
      type: 'START_MATCH';
      playerNames: string[];
      config: GameConfig;
      randomFn?: () => number;
    }
  | {
      type: 'THROW_DART';
      segment: number;
      multiplier: Multiplier;
      boardPos?: { x: number; y: number };
    }
  | { type: 'UNDO' }
  | { type: 'START_NEXT_LEG' }
  | { type: 'DISMISS_STARTER_REVEAL' }
  | { type: 'RESET_TO_SETUP' }
  | { type: 'RESTORE_STATE'; state: MatchState };

function pickRandomStarterAndOrder(
  names: string[],
  randomizeStarter: boolean,
  shuffleOrder: boolean,
  randomFn: () => number
): { orderedNames: string[]; starterIndex: number } {
  const cleaned = names.map((n, idx) => n.trim() || `Spieler ${idx + 1}`);
  if (cleaned.length <= 1) {
    return { orderedNames: cleaned, starterIndex: 0 };
  }

  if (shuffleOrder) {
    const shuffled = [...cleaned];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(randomFn() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return { orderedNames: shuffled, starterIndex: 0 };
  }

  if (randomizeStarter) {
    const starterIndex = Math.floor(randomFn() * cleaned.length);
    return { orderedNames: cleaned, starterIndex };
  }

  return { orderedNames: cleaned, starterIndex: 0 };
}

function applyVisitMilestoneStats(stats: PlayerStats, visitTotal: number): PlayerStats {
  const next = { ...stats };
  if (visitTotal > next.bestVisit) {
    next.bestVisit = visitTotal;
  }
  if (visitTotal === 180) {
    next.count180 += 1;
  } else if (visitTotal >= 140) {
    next.count140Plus += 1;
  } else if (visitTotal >= 100) {
    next.count100Plus += 1;
  }
  return next;
}

export function getThreeDartAverage(pointsScored: number, dartsThrown: number): number {
  if (dartsThrown <= 0) return 0;
  return (pointsScored / dartsThrown) * 3;
}

export function matchReducer(state: MatchState, action: MatchAction): MatchState {
  switch (action.type) {
    case 'RESTORE_STATE': {
      return action.state;
    }

    case 'RESET_TO_SETUP': {
      return createInitialMatchState(state.config);
    }

    case 'DISMISS_STARTER_REVEAL': {
      if (!state.showStarterReveal) return state;
      return { ...state, showStarterReveal: false };
    }

    case 'START_MATCH': {
      const rng = action.randomFn ?? Math.random;
      const cfg: GameConfig = {
        ...action.config,
        legsToWinSet: Math.max(1, action.config.legsToWinSet),
        setsToWinMatch: Math.max(1, action.config.setsToWinMatch),
      };

      const { orderedNames, starterIndex } = pickRandomStarterAndOrder(
        action.playerNames,
        cfg.randomizeStarter,
        cfg.shuffleOrder,
        rng
      );

      const players: PlayerState[] = orderedNames.map((name, idx) => ({
        id: `p-${idx + 1}`,
        name,
        score: cfg.mode,
        hasDoubledIn: cfg.inMode === 'straight',
        legsWon: 0,
        totalLegsWon: 0,
        setsWon: 0,
        lastVisitScore: null,
        lastVisitBust: false,
        stats: createInitialStats(),
      }));

      const starter = players[starterIndex];

      return {
        config: cfg,
        status: 'playing',
        players,
        currentPlayerIndex: starterIndex,
        legStarterIndex: starterIndex,
        setStarterIndex: starterIndex,
        currentLegNumber: 1,
        currentSetNumber: 1,
        currentVisitDarts: [],
        visitStartScore: starter.score,
        visitStartDoubledIn: starter.hasDoubledIn,
        visitLog: [],
        winnerId: null,
        legWinnerId: null,
        winningDarts: [],
        initialStarterName: starter.name,
        showStarterReveal: players.length > 1 && (cfg.randomizeStarter || cfg.shuffleOrder),
        lastEvent: null,
        eventCounter: 0,
        history: [],
      };
    }

    case 'THROW_DART': {
      if (state.status !== 'playing' || state.players.length === 0) {
        return state;
      }

      const snapshot = createSnapshot(state);
      const nextHistory =
        state.history.length >= MAX_UNDO_HISTORY
          ? [...state.history.slice(1), snapshot]
          : [...state.history, snapshot];

      const players = state.players.map(clonePlayer);
      const playerIdx = state.currentPlayerIndex;
      const player = players[playerIdx];

      const dart = createDartThrow(action.segment, action.multiplier);
      if (action.boardPos) {
        dart.boardPos = action.boardPos;
      }
      const isCheckoutAttempt =
        player.hasDoubledIn && isOneDartFinishScore(player.score, state.config.outMode);

      dart.wasCheckoutAttempt = isCheckoutAttempt;

      // Always count the thrown dart
      player.stats.dartsThrownLeg += 1;
      player.stats.dartsThrownMatch += 1;
      if (isCheckoutAttempt) {
        player.stats.checkoutAttempts += 1;
      }

      // Handle Double In rule
      let unlockedDoubleIn = false;
      if (!player.hasDoubledIn) {
        if (dart.isDouble) {
          player.hasDoubledIn = true;
          dart.countedPoints = dart.points;
          dart.wasDoubleInUnlock = true;
          unlockedDoubleIn = true;
        } else {
          dart.countedPoints = 0;
        }
      } else {
        dart.countedPoints = dart.points;
      }

      const tentativeScore = player.score - dart.countedPoints;
      const isDoubleOut = state.config.outMode === 'double';

      const isBust =
        tentativeScore < 0 ||
        (isDoubleOut && tentativeScore === 1) ||
        (isDoubleOut && tentativeScore === 0 && !dart.isDouble);

      const nextEventId = state.eventCounter + 1;

      if (isBust) {
        dart.countedPoints = 0;
        dart.wasBust = true;

        // Roll back any points already scored earlier in this visit
        const earlierVisitPoints = state.currentVisitDarts.reduce(
          (acc, prev) => acc + prev.countedPoints,
          0
        );
        player.score = state.visitStartScore;
        player.hasDoubledIn = state.visitStartDoubledIn;
        player.stats.pointsScoredLeg -= earlierVisitPoints;
        player.stats.pointsScoredMatch -= earlierVisitPoints;
        player.lastVisitScore = 0;
        player.lastVisitBust = true;

        const visitDarts = [...state.currentVisitDarts, dart];
        const record: VisitRecord = {
          id: state.visitLog.length + 1,
          playerId: player.id,
          playerName: player.name,
          legNumber: state.currentLegNumber,
          setNumber: state.currentSetNumber,
          darts: visitDarts,
          totalScored: 0,
          isBust: true,
          isCheckout: false,
          remainingAfter: player.score,
        };

        const nextPlayerIndex = (playerIdx + 1) % players.length;
        const nextPlayer = players[nextPlayerIndex];

        const event: MatchEvent = {
          id: nextEventId,
          type: 'bust',
          playerName: player.name,
          dartLabel: dart.label,
          dartPoints: dart.points,
          visitTotal: 0,
        };

        return {
          ...state,
          players,
          currentPlayerIndex: nextPlayerIndex,
          currentVisitDarts: [],
          visitStartScore: nextPlayer.score,
          visitStartDoubledIn: nextPlayer.hasDoubledIn,
          visitLog: [...state.visitLog, record],
          lastEvent: event,
          eventCounter: nextEventId,
          history: nextHistory,
          showStarterReveal: false,
        };
      }

      // Valid non-bust dart
      player.score = tentativeScore;
      player.stats.pointsScoredLeg += dart.countedPoints;
      player.stats.pointsScoredMatch += dart.countedPoints;

      const visitDarts = [...state.currentVisitDarts, dart];
      const visitTotal = visitDarts.reduce((acc, d) => acc + d.countedPoints, 0);

      // Check for Checkout / Leg Win
      if (player.score === 0) {
        player.stats = applyVisitMilestoneStats(player.stats, visitTotal);
        player.stats.checkoutHits += 1;
        if (visitTotal > player.stats.highestCheckout) {
          player.stats.highestCheckout = visitTotal;
        }
        if (
          player.stats.bestLegDarts === null ||
          player.stats.dartsThrownLeg < player.stats.bestLegDarts
        ) {
          player.stats.bestLegDarts = player.stats.dartsThrownLeg;
        }
        player.lastVisitScore = visitTotal;
        player.lastVisitBust = false;

        player.legsWon += 1;
        player.totalLegsWon += 1;

        let matchWon = false;
        if (player.legsWon >= state.config.legsToWinSet) {
          player.setsWon += 1;
          if (player.setsWon >= state.config.setsToWinMatch) {
            matchWon = true;
          }
        }

        const record: VisitRecord = {
          id: state.visitLog.length + 1,
          playerId: player.id,
          playerName: player.name,
          legNumber: state.currentLegNumber,
          setNumber: state.currentSetNumber,
          darts: visitDarts,
          totalScored: visitTotal,
          isBust: false,
          isCheckout: true,
          remainingAfter: 0,
        };

        const event: MatchEvent = {
          id: nextEventId,
          type: matchWon ? 'match_won' : 'leg_won',
          playerName: player.name,
          visitTotal,
          legDarts: player.stats.dartsThrownLeg,
          checkoutDarts: visitDarts.map((d) => d.label),
        };

        return {
          ...state,
          status: matchWon ? 'match_finished' : 'leg_finished',
          players,
          currentVisitDarts: visitDarts,
          visitLog: [...state.visitLog, record],
          winnerId: matchWon ? player.id : null,
          legWinnerId: player.id,
          winningDarts: visitDarts,
          lastEvent: event,
          eventCounter: nextEventId,
          history: nextHistory,
          showStarterReveal: false,
        };
      }

      // Check if 3 darts completed the visit
      if (visitDarts.length >= 3) {
        player.stats = applyVisitMilestoneStats(player.stats, visitTotal);
        player.lastVisitScore = visitTotal;
        player.lastVisitBust = false;

        const record: VisitRecord = {
          id: state.visitLog.length + 1,
          playerId: player.id,
          playerName: player.name,
          legNumber: state.currentLegNumber,
          setNumber: state.currentSetNumber,
          darts: visitDarts,
          totalScored: visitTotal,
          isBust: false,
          isCheckout: false,
          remainingAfter: player.score,
        };

        const nextPlayerIndex = (playerIdx + 1) % players.length;
        const nextPlayer = players[nextPlayerIndex];

        const event: MatchEvent = {
          id: nextEventId,
          type: 'visit_complete',
          playerName: player.name,
          dartLabel: dart.label,
          dartPoints: dart.countedPoints,
          visitTotal,
          is180: visitTotal === 180,
          isHighScore: visitTotal >= 100,
        };

        return {
          ...state,
          players,
          currentPlayerIndex: nextPlayerIndex,
          currentVisitDarts: [],
          visitStartScore: nextPlayer.score,
          visitStartDoubledIn: nextPlayer.hasDoubledIn,
          visitLog: [...state.visitLog, record],
          lastEvent: event,
          eventCounter: nextEventId,
          history: nextHistory,
          showStarterReveal: false,
        };
      }

      // Mid-visit (1st or 2nd dart)
      const event: MatchEvent = {
        id: nextEventId,
        type: unlockedDoubleIn ? 'double_in' : 'dart',
        playerName: player.name,
        dartLabel: dart.label,
        dartPoints: dart.countedPoints,
      };

      return {
        ...state,
        players,
        currentVisitDarts: visitDarts,
        lastEvent: event,
        eventCounter: nextEventId,
        history: nextHistory,
        showStarterReveal: false,
      };
    }

    case 'START_NEXT_LEG': {
      if (state.status !== 'leg_finished') return state;

      const snapshot = createSnapshot(state);
      const nextHistory =
        state.history.length >= MAX_UNDO_HISTORY
          ? [...state.history.slice(1), snapshot]
          : [...state.history, snapshot];

      const setJustFinished = state.players.some(
        (p) => p.legsWon >= state.config.legsToWinSet
      );

      let nextSetNumber = state.currentSetNumber;
      let nextSetStarterIndex = state.setStarterIndex;
      let nextLegStarterIndex = (state.legStarterIndex + 1) % state.players.length;

      if (setJustFinished) {
        nextSetNumber += 1;
        nextSetStarterIndex = (state.setStarterIndex + 1) % state.players.length;
        nextLegStarterIndex = nextSetStarterIndex;
      }

      const players = state.players.map((p) => {
        const cloned = clonePlayer(p);
        cloned.score = state.config.mode;
        cloned.hasDoubledIn = state.config.inMode === 'straight';
        cloned.lastVisitScore = null;
        cloned.lastVisitBust = false;
        cloned.stats.dartsThrownLeg = 0;
        cloned.stats.pointsScoredLeg = 0;
        if (setJustFinished) {
          cloned.legsWon = 0;
        }
        return cloned;
      });

      const starter = players[nextLegStarterIndex];

      return {
        ...state,
        status: 'playing',
        players,
        currentPlayerIndex: nextLegStarterIndex,
        legStarterIndex: nextLegStarterIndex,
        setStarterIndex: nextSetStarterIndex,
        currentLegNumber: state.currentLegNumber + 1,
        currentSetNumber: nextSetNumber,
        currentVisitDarts: [],
        visitStartScore: starter.score,
        visitStartDoubledIn: starter.hasDoubledIn,
        legWinnerId: null,
        winningDarts: [],
        lastEvent: null,
        history: nextHistory,
      };
    }

    case 'UNDO': {
      if (state.history.length === 0) return state;
      const previous = state.history[state.history.length - 1];
      return {
        ...state,
        ...previous,
        lastEvent: null,
        history: state.history.slice(0, -1),
      };
    }

    default:
      return state;
  }
}
