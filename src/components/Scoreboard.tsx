import { getThreeDartAverage } from '../engine/gameReducer';
import type { GameConfig, PlayerState } from '../engine/types';

interface ScoreboardProps {
  players: PlayerState[];
  currentPlayerIndex: number;
  legStarterIndex: number;
  config: GameConfig;
  showLiveStats: boolean;
}

export function Scoreboard({
  players,
  currentPlayerIndex,
  legStarterIndex,
  config,
  showLiveStats,
}: ScoreboardProps) {
  const showLegsOrSets = config.legsToWinSet > 1 || config.setsToWinMatch > 1;

  return (
    <section className="scoreboard-list" aria-label="Punktestand">
      {players.map((player, index) => {
        const isActive = index === currentPlayerIndex;
        const isLegStarter = index === legStarterIndex;
        const avg = getThreeDartAverage(
          player.stats.pointsScoredMatch,
          player.stats.dartsThrownMatch
        );

        return (
          <article
            key={player.id}
            id={`player-card-${player.id}`}
            className={`player-card ${isActive ? 'active' : ''}`}
            aria-current={isActive ? 'true' : undefined}
          >
            <div className="player-card-info">
              <div className="player-name-row">
                {isLegStarter && (
                  <span className="starter-dot" title="Anwurf in diesem Leg" />
                )}
                <span className="player-name">{player.name}</span>
                {config.inMode === 'double' && !player.hasDoubledIn && (
                  <span className="tag-badge double-in">Double In nötig</span>
                )}
                {player.lastVisitBust && (
                  <span className="tag-badge bust">Bust</span>
                )}
              </div>

              <div className="player-meta-row tabular">
                <span className="meta-item">
                  Pfeile: <strong>{player.stats.dartsThrownLeg}</strong>
                </span>
                {showLiveStats && (
                  <span className="meta-item">
                    Ø 3-Dart: <strong>{avg.toFixed(1)}</strong>
                  </span>
                )}
                {player.lastVisitScore !== null && !player.lastVisitBust && (
                  <span className="meta-item">
                    Letzte: <strong>{player.lastVisitScore}</strong>
                  </span>
                )}
              </div>
            </div>

            <div className="player-score-block">
              <div className="player-score tabular" id={`player-score-${player.id}`}>
                {player.score}
              </div>
              {showLegsOrSets && (
                <div className="legs-sets-pill tabular">
                  {config.setsToWinMatch > 1 && <span>Sets {player.setsWon}</span>}
                  <span>Legs {player.legsWon}</span>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
