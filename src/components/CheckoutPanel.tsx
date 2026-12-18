import { Fragment } from 'react';
import { AlertTriangle, Sparkles, Target } from 'lucide-react';
import type { CheckoutRoute, DartThrow, GameConfig, MatchEvent, PlayerState } from '../engine/types';

interface CheckoutPanelProps {
  activePlayer: PlayerState;
  currentVisitDarts: DartThrow[];
  checkoutRoutes: CheckoutRoute[];
  config: GameConfig;
  lastEvent: MatchEvent | null;
}

export function CheckoutPanel({
  activePlayer,
  currentVisitDarts,
  checkoutRoutes,
  config,
  lastEvent,
}: CheckoutPanelProps) {
  const visitSum = currentVisitDarts.reduce((sum, d) => sum + d.countedPoints, 0);
  const dartsLeft = Math.max(0, 3 - currentVisitDarts.length);
  const needsDoubleIn = config.inMode === 'double' && !activePlayer.hasDoubledIn;

  const primaryRoute = checkoutRoutes[0] ?? null;
  const alternativeRoutes = checkoutRoutes.slice(1);

  return (
    <section className="turn-panel" aria-label="Aktuelle Aufnahme und Finish-Vorschläge">
      <div className="turn-top">
        <div className="turn-player-label">
          <span>Am Oche:</span>
          <strong>{activePlayer.name}</strong>
          <span className="tabular" style={{ color: 'var(--text-muted)' }}>
            ({dartsLeft} {dartsLeft === 1 ? 'Pfeil' : 'Pfeile'} übrig)
          </span>
        </div>
        <div className="turn-visit-sum tabular" id="current-visit-sum">
          +{visitSum}
        </div>
      </div>

      {/* 3 Dart Slots */}
      <div className="dart-slots" aria-label="Geworfene Pfeile dieser Aufnahme">
        {[0, 1, 2].map((slotIdx) => {
          const dart = currentVisitDarts[slotIdx];
          const isNext = !dart && slotIdx === currentVisitDarts.length;
          return (
            <div
              key={slotIdx}
              id={`dart-slot-${slotIdx + 1}`}
              className={`dart-slot ${dart ? 'filled' : ''} ${isNext ? 'next' : ''} ${
                dart?.wasDoubleInUnlock ? 'highlight-double' : ''
              }`}
            >
              {dart ? (
                <>
                  <span className="dart-slot-label">{dart.label}</span>
                  <span className="dart-slot-pts tabular">
                    {dart.countedPoints === dart.points
                      ? `${dart.countedPoints} Pkt`
                      : '0 (kein DI)'}
                  </span>
                </>
              ) : (
                <span className="dart-slot-empty">Pfeil {slotIdx + 1}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Double In Hint */}
      {needsDoubleIn && (
        <div className="double-in-notice" id="double-in-notice">
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>
            <strong>Double In aktiv:</strong> Triff zuerst ein beliebiges Double (D1–D20) oder Bull
            (50), damit Punkte gezählt werden.
          </span>
        </div>
      )}

      {/* Dynamic Finish / Checkout Suggestions */}
      {!needsDoubleIn && primaryRoute && (
        <div className="checkout-box" id="checkout-suggestions">
          <div className="checkout-header">
            <span className="checkout-title">
              <Target size={15} />
              Mögliches Finish ({config.outMode === 'double' ? 'Double Out' : 'Straight Out'})
            </span>
            <span className="checkout-remaining-tag tabular">
              Rest {activePlayer.score} • {dartsLeft} {dartsLeft === 1 ? 'Pfeil' : 'Pfeile'}
            </span>
          </div>

          <div className="checkout-primary-route" id="checkout-primary-route">
            {primaryRoute.darts.map((label, idx) => {
              const isFinalDouble =
                config.outMode === 'double' && idx === primaryRoute.darts.length - 1;
              return (
                <Fragment key={`${label}-${idx}`}>
                  {idx > 0 && <span className="checkout-arrow">→</span>}
                  <span className={`checkout-pill ${isFinalDouble ? 'finish-double' : ''}`}>
                    {label}
                  </span>
                </Fragment>
              );
            })}
          </div>

          {alternativeRoutes.length > 0 && (
            <div className="checkout-alternatives" id="checkout-alternatives">
              {alternativeRoutes.map((route, rIdx) => (
                <div className="checkout-alt-row" key={route.darts.join('-')}>
                  <span className="checkout-alt-label">
                    {rIdx === 0 ? 'Alternative:' : `Option ${rIdx + 2}:`}
                  </span>
                  <div className="checkout-alt-pills">
                    {route.darts.map((d, dIdx) => (
                      <Fragment key={`${d}-${dIdx}`}>
                        {dIdx > 0 && <span className="checkout-arrow">→</span>}
                        <span className="checkout-alt-pill">{d}</span>
                      </Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Event feedback toast for Bust / 180 / High score */}
      {lastEvent?.type === 'bust' && (
        <div className="event-toast bust" id="event-toast-bust" role="status">
          <span>
            <strong>BUST!</strong> {lastEvent.playerName} hat überworfen – Score wurde zurückgesetzt.
          </span>
        </div>
      )}
      {lastEvent?.type === 'visit_complete' && lastEvent.is180 && (
        <div className="event-toast highlight" role="status">
          <span>
            <Sparkles size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            <strong>ONE HUNDRED AND EIGHTY!</strong> Starke Aufnahme von {lastEvent.playerName}!
          </span>
        </div>
      )}
    </section>
  );
}
