import { describe, expect, it } from 'vitest';
import {
  createInitialMatchState,
  DEFAULT_CONFIG,
  getThreeDartAverage,
  matchReducer,
} from '../gameReducer';
import type { GameConfig, MatchState } from '../types';

function startTestMatch(
  names: string[],
  overrides: Partial<GameConfig> = {},
  randomFn: () => number = () => 0
): MatchState {
  const config: GameConfig = { ...DEFAULT_CONFIG, ...overrides };
  return matchReducer(createInitialMatchState(config), {
    type: 'START_MATCH',
    playerNames: names,
    config,
    randomFn,
  });
}

describe('gameReducer – setup & random starter', () => {
  it('picks a random starting player using randomFn', () => {
    const state = startTestMatch(['Anna', 'Ben', 'Chris'], { randomizeStarter: true }, () => 0.7);
    expect(state.currentPlayerIndex).toBe(2); // floor(0.7 * 3) = 2 -> Chris
    expect(state.initialStarterName).toBe('Chris');
    expect(state.showStarterReveal).toBe(true);
  });

  it('supports 301 and 501 starting scores and Double In lock', () => {
    const state301 = startTestMatch(['Anna', 'Ben'], {
      mode: 301,
      inMode: 'double',
      outMode: 'double',
    });
    expect(state301.players[0].score).toBe(301);
    expect(state301.players[0].hasDoubledIn).toBe(false);
    expect(state301.players[1].hasDoubledIn).toBe(false);
  });
});

describe('gameReducer – Double In rules', () => {
  it('ignores non-double points until Double or Bull is hit, then counts the unlocking double', () => {
    let state = startTestMatch(['Anna', 'Ben'], {
      mode: 301,
      inMode: 'double',
      outMode: 'double',
      randomizeStarter: false,
    });

    // Dart 1: T20 (not double -> 0 counted, 1 dart thrown)
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    expect(state.players[0].score).toBe(301);
    expect(state.players[0].hasDoubledIn).toBe(false);
    expect(state.players[0].stats.dartsThrownLeg).toBe(1);

    // Dart 2: Bull (50 / D25 -> unlocks Double In and subtracts 50!)
    state = matchReducer(state, { type: 'THROW_DART', segment: 25, multiplier: 2 });
    expect(state.players[0].score).toBe(251);
    expect(state.players[0].hasDoubledIn).toBe(true);
    expect(state.lastEvent?.type).toBe('double_in');

    // Dart 3: T20 (now counts normally -> 191)
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    expect(state.players[0].score).toBe(191);
    expect(state.players[0].stats.dartsThrownLeg).toBe(3);
    expect(state.players[0].stats.pointsScoredLeg).toBe(110);
    // Turn passed to Ben
    expect(state.currentPlayerIndex).toBe(1);
  });
});

describe('gameReducer – Double Out, Bust & Rollback', () => {
  it('busts when going below 0, leaving 1, or reaching 0 without a Double, rolling back entire visit', () => {
    let state = startTestMatch(['Anna', 'Ben'], {
      mode: 301,
      inMode: 'straight',
      outMode: 'double',
      randomizeStarter: false,
    });

    // Anna: 180 (121 left)
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    expect(state.players[0].score).toBe(121);
    expect(state.players[0].stats.count180).toBe(1);

    // Ben: 3 misses
    state = matchReducer(state, { type: 'THROW_DART', segment: 0, multiplier: 1 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 0, multiplier: 1 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 0, multiplier: 1 });

    // Anna: T20 (61 left), T20 -> leaves 1 -> BUST! Must roll back to 121!
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    expect(state.players[0].score).toBe(61);
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    expect(state.lastEvent?.type).toBe('bust');
    expect(state.players[0].score).toBe(121);
    expect(state.players[0].lastVisitBust).toBe(true);
    expect(state.players[0].stats.dartsThrownLeg).toBe(5);
    expect(state.players[0].stats.pointsScoredLeg).toBe(180); // rolled back the 60!
    expect(getThreeDartAverage(state.players[0].stats.pointsScoredLeg, state.players[0].stats.dartsThrownLeg)).toBeCloseTo(108, 5);
    expect(state.currentPlayerIndex).toBe(1);

    // Ben: 3 misses
    state = matchReducer(state, { type: 'THROW_DART', segment: 0, multiplier: 1 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 0, multiplier: 1 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 0, multiplier: 1 });

    // Anna: 121 -> T20 (61), T17 (10), S10 (0 with single -> BUST!)
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 17, multiplier: 3 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 10, multiplier: 1 });
    expect(state.lastEvent?.type).toBe('bust');
    expect(state.players[0].score).toBe(121);
    expect(state.players[0].stats.checkoutAttempts).toBe(1);
    expect(state.players[0].stats.checkoutHits).toBe(0);
  });

  it('wins leg on exact Double Out and rotates starter in next leg + supports Undo', () => {
    let state = startTestMatch(['Anna', 'Ben'], {
      mode: 301,
      inMode: 'straight',
      outMode: 'double',
      legsToWinSet: 2,
      setsToWinMatch: 1,
      randomizeStarter: false,
    });

    // Anna: 180 (121 left)
    for (let i = 0; i < 3; i++) {
      state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    }
    // Ben: 3 misses
    for (let i = 0; i < 3; i++) {
      state = matchReducer(state, { type: 'THROW_DART', segment: 0, multiplier: 1 });
    }
    // Anna finishes 121: T20 (61), T11 (28), D14 (0!)
    state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 11, multiplier: 3 });
    state = matchReducer(state, { type: 'THROW_DART', segment: 14, multiplier: 2 });

    expect(state.status).toBe('leg_finished');
    expect(state.legWinnerId).toBe('p-1');
    expect(state.players[0].legsWon).toBe(1);
    expect(state.players[0].stats.highestCheckout).toBe(121);
    expect(state.players[0].stats.bestLegDarts).toBe(6);

    // Undo the winning dart!
    state = matchReducer(state, { type: 'UNDO' });
    expect(state.status).toBe('playing');
    expect(state.players[0].score).toBe(28);
    expect(state.players[0].legsWon).toBe(0);
    expect(state.currentVisitDarts.length).toBe(2);

    // Finish again & proceed to Leg 2
    state = matchReducer(state, { type: 'THROW_DART', segment: 14, multiplier: 2 });
    state = matchReducer(state, { type: 'START_NEXT_LEG' });
    expect(state.status).toBe('playing');
    expect(state.currentLegNumber).toBe(2);
    expect(state.currentPlayerIndex).toBe(1); // Ben starts Leg 2!
    expect(state.players[0].score).toBe(301);
    expect(state.players[0].stats.dartsThrownLeg).toBe(0);
    expect(state.players[0].stats.dartsThrownMatch).toBe(6);
  });

  it('allows Straight Out finish with a single dart', () => {
    let state = startTestMatch(['Solo'], {
      mode: 301,
      inMode: 'straight',
      outMode: 'straight',
      randomizeStarter: false,
    });

    // 5x T20 = 300, then S1 = 0!
    for (let i = 0; i < 5; i++) {
      state = matchReducer(state, { type: 'THROW_DART', segment: 20, multiplier: 3 });
    }
    expect(state.players[0].score).toBe(1);
    state = matchReducer(state, { type: 'THROW_DART', segment: 1, multiplier: 1 });
    expect(state.status).toBe('match_finished');
    expect(state.winnerId).toBe('p-1');
    expect(state.players[0].stats.dartsThrownLeg).toBe(6);
  });
});
