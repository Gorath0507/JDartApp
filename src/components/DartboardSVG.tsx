import { useRef, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { DARTBOARD_ORDER, formatDartLabel, getTargetPoints } from '../engine/dartMath';
import type { DartTarget, DartThrow, Multiplier } from '../engine/types';

interface DartboardSVGProps {
  onThrow: (segment: number, multiplier: Multiplier, boardPos?: { x: number; y: number }) => void;
  onUndo: () => void;
  canUndo: boolean;
  recommendedTarget: DartTarget | null;
  thrownDarts: DartThrow[];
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

const FLIGHT_PALETTE = [
  { main: '#e2a93b', dark: '#a67418', trim: '#fff1cc' }, // Dart 1: Gold
  { main: '#df4a40', dark: '#9c251d', trim: '#ffd6d3' }, // Dart 2: Crimson
  { main: '#27b476', dark: '#137349', trim: '#d2fbe8' }, // Dart 3: Emerald
] as const;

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

function getDefaultDartPosition(
  dart: DartThrow,
  indexInVisit: number,
  allDarts: DartThrow[]
): { x: number; y: number } {
  let duplicateIdx = 0;
  for (let i = 0; i < indexInVisit; i++) {
    if (allDarts[i].segment === dart.segment && allDarts[i].multiplier === dart.multiplier) {
      duplicateIdx += 1;
    }
  }

  if (dart.segment === 0) {
    const missAngles = [-99, -63, -27];
    return polarToCartesian(CX, CY, 235, missAngles[duplicateIdx % missAngles.length]);
  }

  if (dart.segment === 25) {
    if (dart.multiplier === 2) {
      const bullOffsets = [
        { x: 0, y: 0 },
        { x: -5, y: 3.5 },
        { x: 5, y: -3 },
      ];
      const off = bullOffsets[duplicateIdx % bullOffsets.length];
      return { x: CX + off.x, y: CY + off.y };
    }
    const outerBullAngles = [-45, 75, 195];
    return polarToCartesian(CX, CY, 24.5, outerBullAngles[duplicateIdx % outerBullAngles.length]);
  }

  const segIdx = DARTBOARD_ORDER.indexOf(dart.segment as (typeof DARTBOARD_ORDER)[number]);
  const baseAngle = -90 + (segIdx >= 0 ? segIdx : 0) * 18;
  const angleSpread = [0, -4.4, 4.4][duplicateIdx % 3];
  const radiusSpread = [0, -2.5, 2.5][duplicateIdx % 3];

  const baseRadius =
    dart.multiplier === 3 ? 116 : dart.multiplier === 2 ? 190 : 153;

  return polarToCartesian(CX, CY, baseRadius + radiusSpread, baseAngle + angleSpread);
}

function getDartTiltAngle(x: number, y: number): number {
  const leanLeft = x > 395;
  const nearTop = y < 85;
  if (nearTop) {
    return leanLeft ? -56 : 56;
  }
  return leanLeft ? -36 : 36;
}

export function DartboardSVG({
  onThrow,
  onUndo,
  canUndo,
  recommendedTarget,
  thrownDarts,
  disabled = false,
}: DartboardSVGProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hovered, setHovered] = useState<DartTarget | null>(null);

  const isRecommended = (segment: number, multiplier: Multiplier) =>
    recommendedTarget !== null &&
    recommendedTarget.segment === segment &&
    recommendedTarget.multiplier === multiplier;

  const getClickSvgCoords = (
    e: React.MouseEvent<SVGElement>
  ): { x: number; y: number } | undefined => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const ctm = svg.getScreenCTM();
    if (!ctm) return undefined;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    let x = transformed.x;
    let y = transformed.y;

    // Slight nudge if tapping on top of an already placed dart in this visit
    for (const existing of thrownDarts) {
      const ex = existing.boardPos?.x;
      const ey = existing.boardPos?.y;
      if (typeof ex === 'number' && typeof ey === 'number') {
        const dist = Math.hypot(x - ex, y - ey);
        if (dist < 7) {
          x += 6;
          y -= 4;
        }
      }
    }

    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
    };
  };

  const handleSegmentClick = (
    e: React.MouseEvent<SVGElement>,
    segment: number,
    multiplier: Multiplier
  ) => {
    if (disabled) return;
    const pos = getClickSvgCoords(e);
    onThrow(segment, multiplier, pos);
  };

  const handleMissButton = () => {
    if (disabled) return;
    onThrow(0, 1);
  };

  const resolvedPins = thrownDarts.map((dart, idx) => {
    const pos = dart.boardPos ?? getDefaultDartPosition(dart, idx, thrownDarts);
    const tilt = getDartTiltAngle(pos.x, pos.y);
    const palette = FLIGHT_PALETTE[idx % FLIGHT_PALETTE.length];
    return { dart, idx, pos, tilt, palette };
  });

  return (
    <section className="input-card board-card" aria-label="Interaktive Dartscheibe">
      <div className="board-wrapper">
        <svg
          ref={svgRef}
          id="interactive-dartboard"
          className="board-svg"
          viewBox="-24 -24 548 548"
          role="img"
          aria-label="Interaktive Dartscheibe zum Antippen der getroffenen Felder"
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <linearGradient id="dartBarrelGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d7deda" />
              <stop offset="45%" stopColor="#f7faf8" />
              <stop offset="100%" stopColor="#6c7772" />
            </linearGradient>
            <filter id="dartPinShadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="2" dy="4" stdDeviation="2.2" floodColor="#000000" floodOpacity="0.6" />
            </filter>
          </defs>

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
            onClick={(e) => handleSegmentClick(e, 0, 1)}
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
                  onClick={(e) => handleSegmentClick(e, seg, 1)}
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
                  onClick={(e) => handleSegmentClick(e, seg, 3)}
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
                  onClick={(e) => handleSegmentClick(e, seg, 1)}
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
                  onClick={(e) => handleSegmentClick(e, seg, 2)}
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
            onClick={(e) => handleSegmentClick(e, 25, 1)}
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
            onClick={(e) => handleSegmentClick(e, 25, 2)}
          />

          {/* Sticking Dart Pins Layer (non-blocking for repeated clicks on same target!) */}
          <g className="dart-pins-layer" pointerEvents="none">
            {resolvedPins.map(({ dart, idx, pos, tilt, palette }) => (
              <g
                key={`dart-pin-${idx}-${dart.label}-${pos.x}-${pos.y}`}
                id={`dart-pin-${idx + 1}`}
                transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}
              >
                <g className="dart-pin-anim">
                  {/* Impact pinpoint & cast shadow on the board surface */}
                  <ellipse cx="0" cy="0" rx="3.4" ry="2.6" fill="rgba(0,0,0,0.65)" />
                  <path
                    d="M 0 0 L 28 15 L 34 11 L 3 -1 Z"
                    fill="rgba(0, 0, 0, 0.34)"
                  />

                  {/* Angled 3D-style Steel-Tip Dart */}
                  <g transform={`rotate(${tilt})`} filter="url(#dartPinShadow)">
                    {/* Steel Needle Tip */}
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-14"
                      stroke="#dbe3df"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle cx="0" cy="0" r="1.8" fill="#101412" stroke="#eef3f0" strokeWidth="0.8" />

                    {/* Tungsten Barrel */}
                    <path
                      d="M -1.5 -13 L -3.4 -18 L -3.1 -34 L 3.1 -34 L 3.4 -18 L 1.5 -13 Z"
                      fill="url(#dartBarrelGrad)"
                      stroke="#2a312e"
                      strokeWidth="0.7"
                    />
                    {/* Knurled Grip Rings */}
                    <line x1="-3.1" y1="-21" x2="3.1" y2="-21" stroke="#2d3531" strokeWidth="1" />
                    <line x1="-3.1" y1="-25" x2="3.1" y2="-25" stroke="#2d3531" strokeWidth="1" />
                    <line x1="-3.0" y1="-29" x2="3.0" y2="-29" stroke="#2d3531" strokeWidth="1" />

                    {/* Shaft + Gold Collar */}
                    <rect x="-2.8" y="-36.5" width="5.6" height="2.6" rx="1" fill="#dfa944" />
                    <rect x="-1.4" y="-52" width="2.8" height="16" rx="1" fill="#1c2220" stroke="#4c5752" strokeWidth="0.5" />

                    {/* Dart Flight (Left & Right Wings + Center Fin) */}
                    <path
                      d="M 0 -47 L -11 -56 L -9.5 -70 L 0 -75 Z"
                      fill={palette.main}
                      stroke={palette.trim}
                      strokeWidth="0.9"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 0 -47 L 11 -56 L 9.5 -70 L 0 -75 Z"
                      fill={palette.dark}
                      stroke={palette.trim}
                      strokeWidth="0.9"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="0"
                      y1="-47"
                      x2="0"
                      y2="-75"
                      stroke={palette.trim}
                      strokeWidth="1.2"
                    />
                  </g>
                </g>
              </g>
            ))}
          </g>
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
              onClick={handleMissButton}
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
