import { useState } from 'react';
import { Undo2 } from 'lucide-react';
import { DARTBOARD_ORDER, formatDartLabel, getTargetPoints } from '../engine/dartMath';
import type { DartTarget, Multiplier } from '../engine/types';

interface DartboardSVGProps {
  onThrow: (segment: number, multiplier: Multiplier) => void;
  onUndo: () => void;
  canUndo: boolean;
  recommendedTarget: DartTarget | null;
  disabled?: boolean;
}

const CX = 250;
const CY = 250;

// Slightly widened double & triple rings for comfortable touch & mouse targeting
const R_INNER_BULL = 15;
const R_OUTER_BULL = 34;
const R_INNER_SINGLE_OUTER = 104;
const R_TRIPLE_OUTER = 128;
const R_OUTER_SINGLE_OUTER = 178;
const R_DOUBLE_OUTER = 202;
const R_BOARD_OUTER = 246;
const R_NUMBER_LABEL = 224;

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function ringSectorPath(
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(CX, CY, rOuter, startDeg);
  const p2 = polarToCartesian(CX, CY, rOuter, endDeg);
  const p3 = polarToCartesian(CX, CY, rInner, endDeg);
  const p4 = polarToCartesian(CX, CY, rInner, startDeg);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function DartboardSVG({
  onThrow,
  onUndo,
  canUndo,
  recommendedTarget,
  disabled = false,
}: DartboardSVGProps) {
  const [hovered, setHovered] = useState<DartTarget | null>(null);

  const isRecommended = (segment: number, multiplier: Multiplier) =>
    recommendedTarget !== null &&
    recommendedTarget.segment === segment &&
    recommendedTarget.multiplier === multiplier;

  const handleSelect = (segment: number, multiplier: Multiplier) => {
    if (disabled) return;
    onThrow(segment, multiplier);
  };

  return (
    <section className="input-card board-card" aria-label="Interaktive Dartscheibe">
      <div className="board-wrapper">
        <svg
          id="interactive-dartboard"
          className="board-svg"
          viewBox="0 0 500 500"
          role="img"
          aria-label="Interaktive Dartscheibe zum Antippen der getroffenen Felder"
          onMouseLeave={() => setHovered(null)}
        >
          {/* Outer surround / Miss area */}
          <circle
            cx={CX}
            cy={CY}
            r={R_BOARD_OUTER}
            fill="#121614"
            stroke="#2f3934"
            strokeWidth="3"
            className="board-segment"
            onMouseEnter={() => setHovered({ segment: 0, multiplier: 1 })}
            onClick={() => handleSelect(0, 1)}
          />

          {/* 20 Wedges */}
          {DARTBOARD_ORDER.map((seg, i) => {
            const startDeg = -99 + i * 18;
            const endDeg = startDeg + 18;
            const midDeg = startDeg + 9;
            const isEven = i % 2 === 0;

            const singleFill = isEven ? '#171a19' : '#e7dfd0';
            const ringFill = isEven ? '#c93b32' : '#1e8a5b';
            const wireStroke = 'rgba(215, 222, 218, 0.25)';

            const labelPos = polarToCartesian(CX, CY, R_NUMBER_LABEL, midDeg);

            return (
              <g key={seg}>
                {/* Inner Single */}
                <path
                  d={ringSectorPath(R_OUTER_BULL, R_INNER_SINGLE_OUTER, startDeg, endDeg)}
                  fill={singleFill}
                  stroke={wireStroke}
                  strokeWidth="1"
                  className={`board-segment ${isRecommended(seg, 1) ? 'target-hint' : ''}`}
                  onMouseEnter={() => setHovered({ segment: seg, multiplier: 1 })}
                  onClick={() => handleSelect(seg, 1)}
                />

                {/* Triple Ring */}
                <path
                  id={`board-T${seg}`}
                  d={ringSectorPath(R_INNER_SINGLE_OUTER, R_TRIPLE_OUTER, startDeg, endDeg)}
                  fill={ringFill}
                  stroke={wireStroke}
                  strokeWidth="1"
                  className={`board-segment ${isRecommended(seg, 3) ? 'target-hint' : ''}`}
                  onMouseEnter={() => setHovered({ segment: seg, multiplier: 3 })}
                  onClick={() => handleSelect(seg, 3)}
                />

                {/* Outer Single */}
                <path
                  id={`board-S${seg}`}
                  d={ringSectorPath(R_TRIPLE_OUTER, R_OUTER_SINGLE_OUTER, startDeg, endDeg)}
                  fill={singleFill}
                  stroke={wireStroke}
                  strokeWidth="1"
                  className={`board-segment ${isRecommended(seg, 1) ? 'target-hint' : ''}`}
                  onMouseEnter={() => setHovered({ segment: seg, multiplier: 1 })}
                  onClick={() => handleSelect(seg, 1)}
                />

                {/* Double Ring */}
                <path
                  id={`board-D${seg}`}
                  d={ringSectorPath(R_OUTER_SINGLE_OUTER, R_DOUBLE_OUTER, startDeg, endDeg)}
                  fill={ringFill}
                  stroke={wireStroke}
                  strokeWidth="1"
                  className={`board-segment ${isRecommended(seg, 2) ? 'target-hint' : ''}`}
                  onMouseEnter={() => setHovered({ segment: seg, multiplier: 2 })}
                  onClick={() => handleSelect(seg, 2)}
                />

                {/* Number Ring Label */}
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  fill="#f4f3ee"
                  fontSize="20"
                  fontWeight="800"
                  fontFamily="Barlow Condensed, sans-serif"
                  textAnchor="middle"
                  dominantBaseline="central"
                  pointerEvents="none"
                >
                  {seg}
                </text>
              </g>
            );
          })}

          {/* Outer Bull (25) */}
          <circle
            id="board-outer-bull"
            cx={CX}
            cy={CY}
            r={R_OUTER_BULL}
            fill="#1e8a5b"
            stroke="rgba(215, 222, 218, 0.45)"
            strokeWidth="1.2"
            className={`board-segment ${isRecommended(25, 1) ? 'target-hint' : ''}`}
            onMouseEnter={() => setHovered({ segment: 25, multiplier: 1 })}
            onClick={() => handleSelect(25, 1)}
          />

          {/* Inner Bull (50 / D25) */}
          <circle
            id="board-inner-bull"
            cx={CX}
            cy={CY}
            r={R_INNER_BULL}
            fill="#c93b32"
            stroke="rgba(215, 222, 218, 0.55)"
            strokeWidth="1.2"
            className={`board-segment ${isRecommended(25, 2) ? 'target-hint' : ''}`}
            onMouseEnter={() => setHovered({ segment: 25, multiplier: 2 })}
            onClick={() => handleSelect(25, 2)}
          />
        </svg>

        <div className="board-footer">
          <div className="board-hover-readout">
            {hovered ? (
              <>
                Feld:{' '}
                <strong>
                  {formatDartLabel(hovered.segment, hovered.multiplier)} (
                  {getTargetPoints(hovered.segment, hovered.multiplier)} Pkt)
                </strong>
              </>
            ) : recommendedTarget ? (
              <>
                Empfohlen:{' '}
                <strong style={{ color: 'var(--accent-gold)' }}>
                  {formatDartLabel(recommendedTarget.segment, recommendedTarget.multiplier)}
                </strong>
              </>
            ) : (
              <span>Tippe direkt auf ein Feld der Scheibe</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              id="board-miss-btn"
              className="key-special miss"
              style={{ height: 40, padding: '0 14px' }}
              onClick={() => handleSelect(0, 1)}
              disabled={disabled}
            >
              Miss (0)
            </button>
            <button
              type="button"
              id="board-undo-btn"
              className="key-special undo"
              style={{ height: 40, minWidth: 86 }}
              onClick={onUndo}
              disabled={!canUndo}
            >
              <Undo2 size={15} />
              Undo
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
