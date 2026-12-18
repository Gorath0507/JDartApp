import { X } from 'lucide-react';
import { getThreeDartAverage } from '../engine/gameReducer';
import type { PlayerState, VisitRecord } from '../engine/types';

interface StatsDrawerProps {
  players: PlayerState[];
  visitLog: VisitRecord[];
  onClose: () => void;
}

export function StatsDrawer({ players, visitLog, onClose }: StatsDrawerProps) {
  const recentVisits = [...visitLog].reverse().slice(0, 18);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="stats-modal-title" className="modal-title">
            Live-Statistiken
          </h2>
          <button
            type="button"
            id="btn-close-stats"
            className="icon-pill"
            onClick={onClose}
            aria-label="Statistiken schließen"
          >
            <X size={18} />
          </button>
        </div>

        <div className="stats-table-wrap">
          <table className="stats-table tabular">
            <thead>
              <tr>
                <th>Spieler</th>
                <th>Pfeile (Leg/Ges.)</th>
                <th>Ø 3-Dart</th>
                <th>Best</th>
                <th>100+ / 140+ / 180</th>
                <th>Checkout</th>
                <th>High CO</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => {
                const avg = getThreeDartAverage(
                  p.stats.pointsScoredMatch,
                  p.stats.dartsThrownMatch
                );
                const coPct =
                  p.stats.checkoutAttempts > 0
                    ? Math.round((p.stats.checkoutHits / p.stats.checkoutAttempts) * 100)
                    : null;
                return (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>
                      {p.stats.dartsThrownLeg} / {p.stats.dartsThrownMatch}
                    </td>
                    <td>{avg.toFixed(1)}</td>
                    <td>{p.stats.bestVisit}</td>
                    <td>
                      {p.stats.count100Plus} / {p.stats.count140Plus} / {p.stats.count180}
                    </td>
                    <td>
                      {p.stats.checkoutHits}/{p.stats.checkoutAttempts}
                      {coPct !== null ? ` (${coPct}%)` : ''}
                    </td>
                    <td>{p.stats.highestCheckout > 0 ? p.stats.highestCheckout : '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {recentVisits.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 className="section-title">Letzte Aufnahmen</h3>
            <div className="visit-log-list">
              {recentVisits.map((v) => (
                <div className="visit-log-item" key={v.id}>
                  <span className="visit-log-name">{v.playerName}</span>
                  <div className="visit-log-darts">
                    {v.darts.map((d, idx) => (
                      <span className="mini-dart" key={idx}>
                        {d.label}
                      </span>
                    ))}
                  </div>
                  <span
                    className={`visit-log-total tabular ${
                      v.isBust ? 'bust' : v.isCheckout ? 'checkout' : ''
                    }`}
                  >
                    {v.isBust ? 'BUST' : v.isCheckout ? `CO ${v.totalScored}` : v.totalScored}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
