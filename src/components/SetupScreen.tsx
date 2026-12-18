import { useState } from 'react';
import { Dices, Play, Plus, Trash2, UserPlus, Volume2, VolumeX } from 'lucide-react';
import type { GameConfig, GameMode } from '../engine/types';

interface SetupScreenProps {
  initialPlayers: string[];
  savedRoster: string[];
  initialConfig: GameConfig;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onStartMatch: (playerNames: string[], config: GameConfig) => void;
}

const LEG_OPTIONS = [1, 2, 3, 5] as const;
const SET_OPTIONS = [1, 2, 3] as const;

export function SetupScreen({
  initialPlayers,
  savedRoster,
  initialConfig,
  soundEnabled,
  voiceEnabled,
  onToggleSound,
  onToggleVoice,
  onStartMatch,
}: SetupScreenProps) {
  const [players, setPlayers] = useState<string[]>(
    initialPlayers.length > 0 ? [...initialPlayers] : ['Spieler 1', 'Spieler 2']
  );
  const [config, setConfig] = useState<GameConfig>({ ...initialConfig });

  const handlePlayerChange = (index: number, value: string) => {
    setPlayers((prev) => prev.map((p, idx) => (idx === index ? value : p)));
  };

  const handleAddPlayer = (presetName?: string) => {
    if (players.length >= 8) return;
    const defaultName = presetName ?? `Spieler ${players.length + 1}`;
    setPlayers((prev) => [...prev, defaultName]);
  };

  const handleRemovePlayer = (index: number) => {
    if (players.length <= 1) return;
    setPlayers((prev) => prev.filter((_, idx) => idx !== index));
  };

  const availableRoster = savedRoster.filter(
    (name) => !players.some((p) => p.trim().toLowerCase() === name.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = players.map((p, i) => p.trim() || `Spieler ${i + 1}`);
    onStartMatch(cleaned, config);
  };

  return (
    <form className="setup-container" onSubmit={handleSubmit}>
      <div className="setup-hero">
        <h1>Neues Dart-Spiel starten</h1>
        <p>
          Wähle Spieler, Spielmodus (301/501) sowie Double In/Out. Der Startspieler wird auf Wunsch
          direkt per Zufall ausgelost.
        </p>
      </div>

      {/* Players Card */}
      <section className="setup-card" aria-label="Spieler verwalten">
        <div className="section-header">
          <h2 className="section-title">Spieler ({players.length} / 8)</h2>
          <button
            type="button"
            id="btn-add-player"
            className="btn-secondary"
            onClick={() => handleAddPlayer()}
            disabled={players.length >= 8}
          >
            <Plus size={16} />
            Spieler hinzufügen
          </button>
        </div>

        <div className="player-list">
          {players.map((name, index) => (
            <div className="player-row" key={index}>
              <span className="player-index">{index + 1}</span>
              <input
                id={`input-player-${index + 1}`}
                type="text"
                className="text-input"
                value={name}
                maxLength={24}
                placeholder={`Spieler ${index + 1}`}
                onChange={(e) => handlePlayerChange(index, e.target.value)}
              />
              <button
                type="button"
                id={`btn-remove-player-${index + 1}`}
                className="btn-remove"
                aria-label={`Spieler ${index + 1} entfernen`}
                onClick={() => handleRemovePlayer(index)}
                disabled={players.length <= 1}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        {availableRoster.length > 0 && players.length < 8 && (
          <div className="roster-chips">
            <span className="roster-label">
              <UserPlus size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Zuletzt gespielt:
            </span>
            {availableRoster.slice(0, 6).map((savedName) => (
              <button
                key={savedName}
                type="button"
                className="chip-btn"
                onClick={() => handleAddPlayer(savedName)}
              >
                + {savedName}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Game Rules & Format Card */}
      <section className="setup-card" aria-label="Spielregeln und Format">
        <h2 className="section-title">Spielmodus &amp; Regeln</h2>

        <div className="config-grid">
          <div className="config-group">
            <span className="config-label">Startpunkte</span>
            <div className="segmented" role="group" aria-label="Spielmodus">
              {([301, 501] as GameMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  id={`btn-mode-${mode}`}
                  className={`segmented-btn mode-display ${config.mode === mode ? 'active' : ''}`}
                  onClick={() => setConfig((prev) => ({ ...prev, mode }))}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="config-group">
            <span className="config-label">Legs pro Set (First to)</span>
            <div className="segmented" role="group" aria-label="Legs pro Set">
              {LEG_OPTIONS.map((legs) => (
                <button
                  key={legs}
                  type="button"
                  id={`btn-legs-${legs}`}
                  className={`segmented-btn ${config.legsToWinSet === legs ? 'active' : ''}`}
                  onClick={() => setConfig((prev) => ({ ...prev, legsToWinSet: legs }))}
                >
                  {legs === 1 ? '1 Leg' : `${legs}`}
                </button>
              ))}
            </div>
          </div>

          <div className="config-group">
            <span className="config-label">Sets zum Sieg (First to)</span>
            <div className="segmented" role="group" aria-label="Sets zum Sieg">
              {SET_OPTIONS.map((sets) => (
                <button
                  key={sets}
                  type="button"
                  id={`btn-sets-${sets}`}
                  className={`segmented-btn ${config.setsToWinMatch === sets ? 'active' : ''}`}
                  onClick={() => setConfig((prev) => ({ ...prev, setsToWinMatch: sets }))}
                >
                  {sets === 1 ? '1 Set' : `${sets} Sets`}
                </button>
              ))}
            </div>
          </div>

          <div className="config-group">
            <span className="config-label">Start- &amp; Finish-Regel</span>
            <div className="segmented" role="group" aria-label="Kurz-Voreinstellung">
              <button
                type="button"
                id="btn-preset-straight"
                className={`segmented-btn ${
                  config.inMode === 'straight' && config.outMode === 'straight' ? 'active' : ''
                }`}
                onClick={() =>
                  setConfig((prev) => ({ ...prev, inMode: 'straight', outMode: 'straight' }))
                }
              >
                Straight
              </button>
              <button
                type="button"
                id="btn-preset-do"
                className={`segmented-btn ${
                  config.inMode === 'straight' && config.outMode === 'double' ? 'active' : ''
                }`}
                onClick={() =>
                  setConfig((prev) => ({ ...prev, inMode: 'straight', outMode: 'double' }))
                }
              >
                Double Out
              </button>
              <button
                type="button"
                id="btn-preset-dido"
                className={`segmented-btn ${
                  config.inMode === 'double' && config.outMode === 'double' ? 'active' : ''
                }`}
                onClick={() =>
                  setConfig((prev) => ({ ...prev, inMode: 'double', outMode: 'double' }))
                }
              >
                DI / DO
              </button>
            </div>
          </div>
        </div>

        <div className="toggle-list">
          <div className="toggle-row">
            <div className="toggle-info">
              <span className="toggle-title">Double In</span>
              <span className="toggle-desc">
                Punkte zählen erst ab dem ersten getroffenen Double (D1–D20 oder Bull).
              </span>
            </div>
            <button
              type="button"
              id="toggle-double-in"
              role="switch"
              aria-checked={config.inMode === 'double'}
              className="switch"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  inMode: prev.inMode === 'double' ? 'straight' : 'double',
                }))
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-info">
              <span className="toggle-title">Double Out</span>
              <span className="toggle-desc">
                Das Leg muss exakt mit einem Double oder Bullseye (50) beendet werden.
              </span>
            </div>
            <button
              type="button"
              id="toggle-double-out"
              role="switch"
              aria-checked={config.outMode === 'double'}
              className="switch"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  outMode: prev.outMode === 'double' ? 'straight' : 'double',
                }))
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-info">
              <span className="toggle-title">
                <Dices size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                Startspieler per Zufall auslosen
              </span>
              <span className="toggle-desc">
                Lost beim Spielstart automatisch aus, wer den ersten Pfeil wirft.
              </span>
            </div>
            <button
              type="button"
              id="toggle-random-starter"
              role="switch"
              aria-checked={config.randomizeStarter}
              className="switch"
              onClick={() =>
                setConfig((prev) => ({ ...prev, randomizeStarter: !prev.randomizeStarter }))
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          {config.randomizeStarter && players.length > 2 && (
            <div className="toggle-row">
              <div className="toggle-info">
                <span className="toggle-title">Komplette Spielerreihenfolge mischen</span>
                <span className="toggle-desc">
                  Mischt alle Spieler zufällig statt nur den Startspieler zu bestimmen.
                </span>
              </div>
              <button
                type="button"
                id="toggle-shuffle-order"
                role="switch"
                aria-checked={config.shuffleOrder}
                className="switch"
                onClick={() => setConfig((prev) => ({ ...prev, shuffleOrder: !prev.shuffleOrder }))}
              >
                <span className="switch-thumb" />
              </button>
            </div>
          )}

          <div className="toggle-row">
            <div className="toggle-info">
              <span className="toggle-title">
                {soundEnabled ? (
                  <Volume2 size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                ) : (
                  <VolumeX size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                )}
                Sound-Effekte (an-/ausschaltbar)
              </span>
              <span className="toggle-desc">
                Akustisches Feedback für Treffer, Bust, 180 und Checkout (auch im Spiel umschaltbar).
              </span>
            </div>
            <button
              type="button"
              id="toggle-setup-sound"
              role="switch"
              aria-checked={soundEnabled}
              className="switch"
              onClick={onToggleSound}
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-info">
              <span className="toggle-title">Sprachansagen (Caller)</span>
              <span className="toggle-desc">
                Liest Aufnahmen, 180er, Busts und „Game Shot!“ vor (jederzeit stummschaltbar).
              </span>
            </div>
            <button
              type="button"
              id="toggle-setup-voice"
              role="switch"
              aria-checked={voiceEnabled}
              className="switch"
              onClick={onToggleVoice}
            >
              <span className="switch-thumb" />
            </button>
          </div>
        </div>
      </section>

      <button type="submit" id="btn-start-match" className="btn-primary">
        <Play size={18} />
        {config.randomizeStarter && players.length > 1
          ? 'Startspieler auslosen & Spiel starten'
          : 'Spiel starten'}
      </button>
    </form>
  );
}
