import { describe, expect, it } from 'vitest';
import { getCheckoutRoutes } from '../checkout';
import { getTargetPoints, isTargetDouble } from '../dartMath';

const DOUBLE_OUT_3_BOGEYS = new Set([169, 168, 166, 165, 163, 162, 159]);
const DOUBLE_OUT_2_BOGEYS = new Set([109, 108, 106, 105, 103, 102, 99]);

describe('checkout calculator – Double Out', () => {
  it('returns valid routes for every finishable 3-dart score 2..170 and empty for bogeys', () => {
    for (let score = 1; score <= 180; score++) {
      const routes = getCheckoutRoutes(score, 3, 'double', 3);
      const shouldBePossible = score >= 2 && score <= 170 && !DOUBLE_OUT_3_BOGEYS.has(score);

      if (!shouldBePossible) {
        expect(routes, `Score ${score} should NOT be finishable`).toEqual([]);
      } else {
        expect(routes.length, `Score ${score} should have at least one route`).toBeGreaterThan(0);
        for (const route of routes) {
          expect(route.darts.length).toBeGreaterThanOrEqual(1);
          expect(route.darts.length).toBeLessThanOrEqual(3);
          const sum = route.targets.reduce(
            (acc, t) => acc + getTargetPoints(t.segment, t.multiplier),
            0
          );
          expect(sum, `Route ${route.darts.join('-')} must sum to ${score}`).toBe(score);
          const last = route.targets[route.targets.length - 1];
          expect(
            isTargetDouble(last.segment, last.multiplier),
            `Route ${route.darts.join('-')} must finish on a Double`
          ).toBe(true);
        }
      }
    }
  });

  it('respects 2-dart constraint (max 110, no 2-dart bogeys)', () => {
    for (let score = 2; score <= 120; score++) {
      const routes = getCheckoutRoutes(score, 2, 'double', 3);
      const shouldBePossible = score <= 110 && !DOUBLE_OUT_2_BOGEYS.has(score);
      if (!shouldBePossible) {
        expect(routes, `2-dart score ${score} should be impossible`).toEqual([]);
      } else {
        expect(routes.length, `2-dart score ${score} should be possible`).toBeGreaterThan(0);
        for (const route of routes) {
          expect(route.darts.length).toBeLessThanOrEqual(2);
          const sum = route.targets.reduce(
            (acc, t) => acc + getTargetPoints(t.segment, t.multiplier),
            0
          );
          expect(sum).toBe(score);
          const last = route.targets[route.targets.length - 1];
          expect(isTargetDouble(last.segment, last.multiplier)).toBe(true);
        }
      }
    }
  });

  it('respects 1-dart constraint (only D1..D20 and Bull)', () => {
    for (let score = 1; score <= 60; score++) {
      const routes = getCheckoutRoutes(score, 1, 'double', 3);
      const isValidOneDart = score === 50 || (score >= 2 && score <= 40 && score % 2 === 0);
      if (!isValidOneDart) {
        expect(routes).toEqual([]);
      } else {
        expect(routes.length).toBe(1);
        expect(routes[0].darts.length).toBe(1);
      }
    }
  });

  it('matches classic PDC routes and offers alternatives', () => {
    expect(getCheckoutRoutes(170, 3, 'double')[0].darts).toEqual(['T20', 'T20', 'Bull']);
    expect(getCheckoutRoutes(110, 2, 'double')[0].darts).toEqual(['T20', 'Bull']);
    expect(getCheckoutRoutes(40, 3, 'double')[0].darts).toEqual(['D20']);
    const routes90 = getCheckoutRoutes(90, 3, 'double', 3);
    expect(routes90.length).toBeGreaterThanOrEqual(2);
    expect(routes90[0].darts).toEqual(['T20', 'D15']);
  });
});

describe('checkout calculator – Straight Out', () => {
  it('returns valid routes up to 180 with 3 darts, 120 with 2 darts, 60 with 1 dart', () => {
    expect(getCheckoutRoutes(180, 3, 'straight')[0].darts).toEqual(['T20', 'T20', 'T20']);
    expect(getCheckoutRoutes(181, 3, 'straight')).toEqual([]);
    expect(getCheckoutRoutes(120, 2, 'straight')[0].darts).toEqual(['T20', 'T20']);
    expect(getCheckoutRoutes(121, 2, 'straight')).toEqual([]);
    expect(getCheckoutRoutes(60, 1, 'straight')[0].darts).toEqual(['T20']);
    expect(getCheckoutRoutes(20, 1, 'straight')[0].darts).toEqual(['20']);
    expect(getCheckoutRoutes(1, 1, 'straight')[0].darts).toEqual(['1']);

    const impossibleStraight3 = new Set([163, 166, 169, 172, 173, 175, 176, 178, 179]);

    for (let score = 1; score <= 180; score++) {
      const routes = getCheckoutRoutes(score, 3, 'straight', 3);
      if (impossibleStraight3.has(score)) {
        expect(routes, `Straight Out ${score} is mathematically impossible in 3 darts`).toEqual([]);
      } else {
        expect(routes.length, `Straight Out ${score} should be finishable`).toBeGreaterThan(0);
        for (const route of routes) {
          const sum = route.targets.reduce(
            (acc, t) => acc + getTargetPoints(t.segment, t.multiplier),
            0
          );
          expect(sum).toBe(score);
        }
      }
    }
  });
});
