import type { DartTarget, DartThrow, Multiplier, OutMode } from './types';

/** Official clockwise dartboard segment sequence starting at top (12 o'clock). */
export const DARTBOARD_ORDER = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
] as const;

export function normalizeTarget(segment: number, multiplier: Multiplier): DartTarget {
  if (segment === 0) {
    return { segment: 0, multiplier: 1 };
  }
  if (segment === 25) {
    return { segment: 25, multiplier: multiplier >= 2 ? 2 : 1 };
  }
  const clampedSegment = Math.max(1, Math.min(20, Math.round(segment)));
  const clampedMult: Multiplier = multiplier === 3 ? 3 : multiplier === 2 ? 2 : 1;
  return { segment: clampedSegment, multiplier: clampedMult };
}

export function getTargetPoints(segment: number, multiplier: Multiplier): number {
  const target = normalizeTarget(segment, multiplier);
  if (target.segment === 0) return 0;
  return target.segment * target.multiplier;
}

export function isTargetDouble(segment: number, multiplier: Multiplier): boolean {
  const target = normalizeTarget(segment, multiplier);
  if (target.segment === 0) return false;
  if (target.segment === 25) return target.multiplier === 2;
  return target.multiplier === 2;
}

export function formatDartLabel(segment: number, multiplier: Multiplier): string {
  const target = normalizeTarget(segment, multiplier);
  if (target.segment === 0) return 'Miss';
  if (target.segment === 25) {
    return target.multiplier === 2 ? 'Bull' : '25';
  }
  if (target.multiplier === 3) return `T${target.segment}`;
  if (target.multiplier === 2) return `D${target.segment}`;
  return `${target.segment}`;
}

export function parseDartLabel(label: string): DartTarget {
  const trimmed = label.trim();
  if (trimmed === 'Miss' || trimmed === '0') {
    return { segment: 0, multiplier: 1 };
  }
  if (trimmed === 'Bull' || trimmed === 'DBull' || trimmed === 'D25' || trimmed === '50') {
    return { segment: 25, multiplier: 2 };
  }
  if (trimmed === '25' || trimmed === 'S25' || trimmed === 'OB') {
    return { segment: 25, multiplier: 1 };
  }
  if (trimmed.startsWith('T')) {
    return normalizeTarget(Number(trimmed.slice(1)), 3);
  }
  if (trimmed.startsWith('D')) {
    return normalizeTarget(Number(trimmed.slice(1)), 2);
  }
  if (trimmed.startsWith('S')) {
    return normalizeTarget(Number(trimmed.slice(1)), 1);
  }
  return normalizeTarget(Number(trimmed), 1);
}

export function createDartThrow(segment: number, multiplier: Multiplier): DartThrow {
  const target = normalizeTarget(segment, multiplier);
  const points = getTargetPoints(target.segment, target.multiplier);
  return {
    segment: target.segment,
    multiplier: target.multiplier,
    points,
    countedPoints: points,
    label: formatDartLabel(target.segment, target.multiplier),
    isDouble: isTargetDouble(target.segment, target.multiplier),
  };
}

/**
 * Checks whether a single dart can finish the given remaining score under the chosen out mode.
 */
export function isOneDartFinishScore(score: number, outMode: OutMode): boolean {
  if (score <= 0) return false;
  if (outMode === 'double') {
    return score === 50 || (score >= 2 && score <= 40 && score % 2 === 0);
  }
  // Straight out: any single, double, triple, 25, or 50
  if (score <= 20 || score === 25 || score === 50) return true;
  if (score <= 40 && score % 2 === 0) return true;
  if (score <= 60 && score % 3 === 0) return true;
  return false;
}

/** All valid non-zero scoring darts, sorted by utility for checkout calculations. */
export const ALL_SCORING_DARTS: readonly {
  segment: number;
  multiplier: Multiplier;
  points: number;
  label: string;
  isDouble: boolean;
}[] = (() => {
  const list: {
    segment: number;
    multiplier: Multiplier;
    points: number;
    label: string;
    isDouble: boolean;
  }[] = [];

  // Bullseye & Outer Bull
  list.push({ segment: 25, multiplier: 2, points: 50, label: 'Bull', isDouble: true });
  list.push({ segment: 25, multiplier: 1, points: 25, label: '25', isDouble: false });

  // Triples 20..1
  for (let s = 20; s >= 1; s--) {
    list.push({ segment: s, multiplier: 3, points: s * 3, label: `T${s}`, isDouble: false });
  }
  // Doubles 20..1
  for (let s = 20; s >= 1; s--) {
    list.push({ segment: s, multiplier: 2, points: s * 2, label: `D${s}`, isDouble: true });
  }
  // Singles 20..1
  for (let s = 20; s >= 1; s--) {
    list.push({ segment: s, multiplier: 1, points: s, label: `${s}`, isDouble: false });
  }

  return list;
})();

export const ALL_DOUBLE_DARTS = ALL_SCORING_DARTS.filter((d) => d.isDouble);
