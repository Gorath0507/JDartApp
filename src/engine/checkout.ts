import { ALL_DOUBLE_DARTS, ALL_SCORING_DARTS, parseDartLabel } from './dartMath';
import type { CheckoutRoute, OutMode } from './types';

/**
 * Curated standard PDC / Pro Double-Out checkout routes (for 3 darts left, or fewer when route length <= dartsLeft).
 * Bogey numbers (169, 168, 166, 165, 163, 162, 159) are intentionally absent.
 */
const PREFERRED_DOUBLE_OUT: Readonly<Record<number, readonly string[]>> = {
  170: ['T20', 'T20', 'Bull'],
  167: ['T20', 'T19', 'Bull'],
  164: ['T20', 'T18', 'Bull'],
  161: ['T20', 'T17', 'Bull'],
  160: ['T20', 'T20', 'D20'],
  158: ['T20', 'T20', 'D19'],
  157: ['T20', 'T19', 'D20'],
  156: ['T20', 'T20', 'D18'],
  155: ['T20', 'T19', 'D19'],
  154: ['T20', 'T18', 'D20'],
  153: ['T20', 'T19', 'D18'],
  152: ['T20', 'T20', 'D16'],
  151: ['T20', 'T17', 'D20'],
  150: ['T20', 'T18', 'D18'],
  149: ['T20', 'T19', 'D16'],
  148: ['T20', 'T16', 'D20'],
  147: ['T20', 'T17', 'D18'],
  146: ['T20', 'T18', 'D16'],
  145: ['T20', 'T15', 'D20'],
  144: ['T20', 'T20', 'D12'],
  143: ['T20', 'T17', 'D16'],
  142: ['T20', 'T14', 'D20'],
  141: ['T20', 'T19', 'D12'],
  140: ['T20', 'T20', 'D10'],
  139: ['T19', 'T14', 'D20'],
  138: ['T20', 'T18', 'D12'],
  137: ['T19', 'T16', 'D16'],
  136: ['T20', 'T20', 'D8'],
  135: ['Bull', 'T15', 'D20'],
  134: ['T20', 'T14', 'D16'],
  133: ['T20', 'T19', 'D8'],
  132: ['Bull', 'Bull', 'D16'],
  131: ['T20', 'T13', 'D16'],
  130: ['T20', 'T20', 'D5'],
  129: ['T19', 'T16', 'D12'],
  128: ['T18', 'T14', 'D16'],
  127: ['T20', 'T17', 'D8'],
  126: ['T19', 'T19', 'D6'],
  125: ['25', 'T20', 'D20'],
  124: ['T20', 'T16', 'D8'],
  123: ['T19', 'T16', 'D9'],
  122: ['T18', 'T20', 'D4'],
  121: ['T20', 'T11', 'D14'],
  120: ['T20', '20', 'D20'],
  119: ['T19', 'T12', 'D13'],
  118: ['T20', '18', 'D20'],
  117: ['T20', '17', 'D20'],
  116: ['T20', '16', 'D20'],
  115: ['T20', '15', 'D20'],
  114: ['T20', '14', 'D20'],
  113: ['T20', '13', 'D20'],
  112: ['T20', '12', 'D20'],
  111: ['T20', '19', 'D16'],
  110: ['T20', '18', 'D16'],
  109: ['T20', '9', 'D20'],
  108: ['T20', '16', 'D16'],
  107: ['T19', '18', 'D16'],
  106: ['T20', '14', 'D16'],
  105: ['T20', '13', 'D16'],
  104: ['T18', '18', 'D16'],
  103: ['T19', '10', 'D18'],
  102: ['T20', '10', 'D16'],
  101: ['T20', '9', 'D16'],
  100: ['T20', 'D20'],
  99: ['T19', '10', 'D16'],
  98: ['T20', 'D19'],
  97: ['T19', 'D20'],
  96: ['T20', 'D18'],
  95: ['T19', 'D19'],
  94: ['T18', 'D20'],
  93: ['T19', 'D18'],
  92: ['T20', 'D16'],
  91: ['T17', 'D20'],
  90: ['T20', 'D15'],
  89: ['T19', 'D16'],
  88: ['T20', 'D14'],
  87: ['T17', 'D18'],
  86: ['T18', 'D16'],
  85: ['T15', 'D20'],
  84: ['T20', 'D12'],
  83: ['T17', 'D16'],
  82: ['Bull', 'D16'],
  81: ['T19', 'D12'],
  80: ['T20', 'D10'],
  79: ['T19', 'D11'],
  78: ['T18', 'D12'],
  77: ['T19', 'D10'],
  76: ['T20', 'D8'],
  75: ['T17', 'D12'],
  74: ['T14', 'D16'],
  73: ['T19', 'D8'],
  72: ['T16', 'D12'],
  71: ['T13', 'D16'],
  70: ['T18', 'D8'],
  69: ['T19', 'D6'],
  68: ['T20', 'D4'],
  67: ['T17', 'D8'],
  66: ['T10', 'D18'],
  65: ['25', 'D20'],
  64: ['T16', 'D8'],
  63: ['T13', 'D12'],
  62: ['T10', 'D16'],
  61: ['25', 'D18'],
  60: ['20', 'D20'],
  59: ['19', 'D20'],
  58: ['18', 'D20'],
  57: ['17', 'D20'],
  56: ['16', 'D20'],
  55: ['15', 'D20'],
  54: ['14', 'D20'],
  53: ['13', 'D20'],
  52: ['20', 'D16'],
  51: ['19', 'D16'],
  50: ['Bull'],
  49: ['17', 'D16'],
  48: ['16', 'D16'],
  47: ['15', 'D16'],
  46: ['14', 'D16'],
  45: ['13', 'D16'],
  44: ['12', 'D16'],
  43: ['11', 'D16'],
  42: ['10', 'D16'],
  41: ['9', 'D16'],
  40: ['D20'],
  39: ['7', 'D16'],
  38: ['D19'],
  37: ['5', 'D16'],
  36: ['D18'],
  35: ['3', 'D16'],
  34: ['D17'],
  33: ['1', 'D16'],
  32: ['D16'],
  31: ['15', 'D8'],
  30: ['D15'],
  29: ['13', 'D8'],
  28: ['D14'],
  27: ['11', 'D8'],
  26: ['D13'],
  25: ['9', 'D8'],
  24: ['D12'],
  23: ['7', 'D8'],
  22: ['D11'],
  21: ['5', 'D8'],
  20: ['D10'],
  19: ['3', 'D8'],
  18: ['D9'],
  17: ['1', 'D8'],
  16: ['D8'],
  15: ['7', 'D4'],
  14: ['D7'],
  13: ['5', 'D4'],
  12: ['D6'],
  11: ['3', 'D4'],
  10: ['D5'],
  9: ['1', 'D4'],
  8: ['D4'],
  7: ['3', 'D2'],
  6: ['D3'],
  5: ['1', 'D2'],
  4: ['D2'],
  3: ['1', 'D1'],
  2: ['D1'],
};

/** Preferred 2-dart routes when only 2 darts remain on 101..110 (requiring Bull finish). */
const PREFERRED_TWO_DART_OVERRIDES: Readonly<Record<number, readonly string[]>> = {
  110: ['T20', 'Bull'],
  107: ['T19', 'Bull'],
  104: ['T18', 'Bull'],
  101: ['T17', 'Bull'],
};

const DOUBLE_FINISH_WEIGHT: Readonly<Record<string, number>> = {
  D16: 100,
  D20: 98,
  D8: 92,
  D12: 90,
  D10: 86,
  D18: 84,
  D4: 80,
  D14: 74,
  D6: 72,
  Bull: 68,
  D2: 64,
  D19: 58,
  D15: 55,
  D9: 52,
  D5: 48,
  D17: 44,
  D13: 42,
  D11: 40,
  D7: 36,
  D3: 32,
  D1: 25,
};

function setupDartWeight(label: string): number {
  if (label === '25') return 70;
  if (label === 'Bull') return 62;
  if (label.startsWith('T')) {
    const seg = Number(label.slice(1));
    if (seg === 20) return 90;
    if (seg === 19) return 88;
    if (seg === 18) return 85;
    if (seg === 17 || seg === 16) return 80;
    return 65 + seg * 0.5;
  }
  if (label.startsWith('D')) {
    return 45;
  }
  // Single segment
  const seg = Number(label);
  return 95 + seg * 0.2;
}

function makeRoute(darts: readonly string[], isRecommended: boolean): CheckoutRoute {
  return {
    darts: [...darts],
    targets: darts.map(parseDartLabel),
    isRecommended,
  };
}

function scoreDoubleOutCandidate(darts: readonly string[]): number {
  const finish = darts[darts.length - 1];
  let score = (3 - darts.length) * 1000; // Strongly prefer fewer darts
  score += (DOUBLE_FINISH_WEIGHT[finish] ?? 30) * 3;
  for (let i = 0; i < darts.length - 1; i++) {
    score += setupDartWeight(darts[i]);
  }
  return score;
}

function scoreStraightOutCandidate(darts: readonly string[]): number {
  let score = (3 - darts.length) * 1000;
  for (const label of darts) {
    if (label === 'Bull') {
      score += 65;
    } else if (label === '25') {
      score += 78;
    } else if (label.startsWith('T')) {
      const seg = Number(label.slice(1));
      score += 60 + (seg === 20 ? 15 : seg === 19 ? 12 : seg * 0.4);
    } else if (label.startsWith('D')) {
      score += 55;
    } else {
      // Single is easiest in Straight Out
      score += 95;
    }
  }
  return score;
}

function getDoubleOutRoutes(score: number, dartsLeft: number, maxRoutes: number): CheckoutRoute[] {
  if (score < 2 || score > 170 || dartsLeft < 1) return [];

  const candidates: { darts: string[]; weight: number }[] = [];

  // 1-dart finishes
  for (const d of ALL_DOUBLE_DARTS) {
    if (d.points === score) {
      candidates.push({ darts: [d.label], weight: scoreDoubleOutCandidate([d.label]) });
    }
  }

  // 2-dart finishes
  if (dartsLeft >= 2) {
    for (const d1 of ALL_SCORING_DARTS) {
      const rem = score - d1.points;
      if (rem < 2 || rem > 50) continue;
      for (const d2 of ALL_DOUBLE_DARTS) {
        if (d2.points === rem) {
          const darts = [d1.label, d2.label];
          candidates.push({ darts, weight: scoreDoubleOutCandidate(darts) });
        }
      }
    }
  }

  // 3-dart finishes (only needed when 3 darts available; skip if a 1-dart finish already exists and score <= 40)
  if (dartsLeft >= 3 && score > 40) {
    for (const d1 of ALL_SCORING_DARTS) {
      if (d1.points >= score - 1) continue;
      const rem1 = score - d1.points;
      // Only consider high-value first setup darts for 3-dart combinations to stay fast & clean
      if (rem1 > 110) continue;
      for (const d2 of ALL_SCORING_DARTS) {
        const rem2 = rem1 - d2.points;
        if (rem2 < 2 || rem2 > 50) continue;
        for (const d3 of ALL_DOUBLE_DARTS) {
          if (d3.points === rem2) {
            const darts = [d1.label, d2.label, d3.label];
            candidates.push({ darts, weight: scoreDoubleOutCandidate(darts) });
          }
        }
      }
    }
  }

  if (candidates.length === 0) return [];

  candidates.sort((a, b) => b.weight - a.weight);

  const results: CheckoutRoute[] = [];
  const seenKeys = new Set<string>();

  // 1. Insert curated preferred route first if it fits within dartsLeft
  const preferred =
    (dartsLeft === 2 ? PREFERRED_TWO_DART_OVERRIDES[score] : undefined) ??
    PREFERRED_DOUBLE_OUT[score];

  if (preferred && preferred.length <= dartsLeft) {
    const key = preferred.join('-');
    seenKeys.add(key);
    results.push(makeRoute(preferred, true));
  }

  // 2. Add best distinct alternatives (prefer distinct first-dart or distinct finish-double, and within +1 dart of optimal)
  const minDartsPossible = Math.min(
    results.length > 0 ? results[0].darts.length : 3,
    candidates[0].darts.length
  );

  for (const cand of candidates) {
    if (results.length >= maxRoutes) break;
    if (cand.darts.length > Math.min(dartsLeft, minDartsPossible + (minDartsPossible === 1 ? 1 : 0))) {
      continue;
    }

    const key = cand.darts.join('-');
    if (seenKeys.has(key)) continue;

    // Avoid trivial order permutations of the first two darts when finish double is identical
    if (cand.darts.length === 3) {
      const swappedKey = `${cand.darts[1]}-${cand.darts[0]}-${cand.darts[2]}`;
      if (seenKeys.has(swappedKey)) continue;
    }

    // Prefer meaningfully different alternatives (different first dart or different finish)
    const isTooSimilar = results.some(
      (r) =>
        r.darts.length === cand.darts.length &&
        r.darts[0] === cand.darts[0] &&
        r.darts[r.darts.length - 1] === cand.darts[cand.darts.length - 1]
    );
    if (isTooSimilar) continue;

    seenKeys.add(key);
    results.push(makeRoute(cand.darts, results.length === 0));
  }

  return results;
}

function getStraightOutRoutes(
  score: number,
  dartsLeft: number,
  maxRoutes: number
): CheckoutRoute[] {
  if (score < 1 || score > 180 || dartsLeft < 1) return [];

  const candidates: { darts: string[]; weight: number }[] = [];

  // 1-dart finishes
  for (const d of ALL_SCORING_DARTS) {
    if (d.points === score) {
      candidates.push({ darts: [d.label], weight: scoreStraightOutCandidate([d.label]) });
    }
  }

  // 2-dart finishes
  if (dartsLeft >= 2 && score <= 120) {
    for (const d1 of ALL_SCORING_DARTS) {
      const rem = score - d1.points;
      if (rem < 1 || rem > 60) continue;
      for (const d2 of ALL_SCORING_DARTS) {
        if (d2.points === rem && d1.points >= d2.points) {
          const darts = [d1.label, d2.label];
          candidates.push({ darts, weight: scoreStraightOutCandidate(darts) });
        }
      }
    }
  }

  // 3-dart finishes (only when no 1-dart finish exists and score > 40 or no 2-dart exists)
  if (dartsLeft >= 3 && score > 60 && candidates.every((c) => c.darts.length > 1)) {
    for (const d1 of ALL_SCORING_DARTS) {
      if (d1.points < Math.ceil(score / 3)) continue;
      const rem1 = score - d1.points;
      if (rem1 < 2 || rem1 > 120) continue;
      for (const d2 of ALL_SCORING_DARTS) {
        if (d2.points > d1.points) continue;
        const rem2 = rem1 - d2.points;
        if (rem2 < 1 || rem2 > d2.points) continue;
        for (const d3 of ALL_SCORING_DARTS) {
          if (d3.points === rem2) {
            const darts = [d1.label, d2.label, d3.label];
            candidates.push({ darts, weight: scoreStraightOutCandidate(darts) });
          }
        }
      }
    }
  }

  if (candidates.length === 0) return [];

  candidates.sort((a, b) => b.weight - a.weight);

  const minDarts = candidates[0].darts.length;
  const results: CheckoutRoute[] = [];
  const seen = new Set<string>();

  for (const cand of candidates) {
    if (results.length >= maxRoutes) break;
    if (cand.darts.length > Math.min(dartsLeft, minDarts)) continue;

    const key = cand.darts.join('-');
    if (seen.has(key)) continue;

    // Ensure distinct first target for genuine variety
    if (results.length > 0 && cand.darts.length > 1 && results.some((r) => r.darts[0] === cand.darts[0])) {
      continue;
    }

    seen.add(key);
    results.push(makeRoute(cand.darts, results.length === 0));
  }

  return results;
}

/**
 * Computes possible finish combinations for the remaining score, darts left (1..3),
 * and out mode ('double' | 'straight'). The first route is always the recommended route.
 */
export function getCheckoutRoutes(
  remainingScore: number,
  dartsLeft: number,
  outMode: OutMode,
  maxRoutes = 3
): CheckoutRoute[] {
  const clampedDarts = Math.max(0, Math.min(3, Math.floor(dartsLeft)));
  if (clampedDarts === 0) return [];

  if (outMode === 'double') {
    return getDoubleOutRoutes(remainingScore, clampedDarts, maxRoutes);
  }
  return getStraightOutRoutes(remainingScore, clampedDarts, maxRoutes);
}
