import { ArrowRight, RotateCcw, Trophy, Undo2 } from 'lucide-react';
import { getThreeDartAverage } from '../engine/gameReducer';
import type { DartThrow, GameConfig, PlayerState } from '../engine/types';

interface LegSummaryModalProps {
  isMatchFinished: boolean;
  winner: PlayerState;
  players: PlayerState[];
  winningDarts: DartThrow[];
  legNumber: number;
  config: GameConfig;
  onNextLeg: () => void;
  onRematch: () => void;
  onNewSetup: () => void;
  onUndo: () => void;
}

export function LegSummaryModal({
  isMatchFinished,
  winner,
  players,
  winningDarts,
  legNumber,
  config,
  onNextLeg,
  onRematch,
  onNewSetup,
  onUndo,
}: LegSummaryModalProps) {
  const checkoutTotal = winningDarts.reduce((sum, d) => sum + d.countedPoints, 0);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-modal-title"
    >
      <div className="modal-card">
        <div className="winner-banner">
          <Trophy size={32} color="var(--accent-gold)" />
          <span className="section-title" id="summary-modal-title" style={{ color: '#99ecc5' }}>
            {isMatchFinished ? 'Game Shot & Match!' : `Leg ${legNumber} gewonnen!`}
          </span>
          <div className="winner-name">{winner.name}</div>
          <div className="winner-meta tabular">
            Checkout {checkoutTotal} ({winningDarts.map((d) => d.label).join(' → ')}) •{' '}
            <strong>{winner.stats.dartsThrownLeg} Pfeile</strong> im Leg
          </div>
        </div>

        <div className="stats-table-wrap">
          <table className="stats-table tabular">
            <thead>
              <tr>
                <th>Spieler</th>
                {(config.legsToWinSet > 1 || config.setsToWinMatch > 1) && <th>Stand</th>}
                <th>Pfeile</th>
                <th>Ø 3-Dart</th>
                <th>Best</th>
                <th>High CO</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => {
                const avg = getThreeDartAverage(
                  p.stats.pointsScoredMatch,
                  p.stats.dartsThrownMatch
                );
                return (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    {(config.legsToWinSet > 1 || config.setsToWinMatch > 1) && (
                      <td>
                        {config.setsToWinMatch > 1 ? `${p.setsWon}S / ` : ''}
                        {p.legsWon}L
                      </td>
                    )}
                    <td>{p.stats.dartsThrownMatch}</td>
                    <td>{avg.toFixed(1)}</td>
                    <td>{p.stats.bestVisit}</td>
                    <td>{p.stats.highestCheckout > 0 ? p.stats.highestCheckout : '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="modal-actions">
          <button type="button" id="btn-summary-undo" className="btn-secondary" onClick={onUndo}>
            <Undo2 size={16} />
            Letzten Wurf rückgängig
          </button>

          {!isMatchFinished ? (
            <button type="button" id="btn-next-leg" className="btn-primary" onClick={onNextLeg}>
              Nächstes Leg starten
              <ArrowRight size={17} />
            </button>
          ) : (
            <>
              <button type="button" id="btn-rematch" className="btn-primary" onClick={onRematch}>
                <RotateCcw size={16} />
                Revanche (neuer Zufall)
              </button>
              <button
                type="button"
                id="btn-new-setup"
                className="btn-secondary"
                onClick={onNewSetup}
              >
                Einstellungen
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
