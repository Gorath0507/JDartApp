import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  BarChart3,
  Grid3x3,
  MessageSquare,
  MessageSquareOff,
  RotateCcw,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CheckoutPanel } from './components/CheckoutPanel';
import { DartboardSVG } from './components/DartboardSVG';
import { KeypadInput } from './components/KeypadInput';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { LegSummaryModal } from './components/LegSummaryModal';
import { RandomStartBanner } from './components/RandomStartBanner';
import { Scoreboard } from './components/Scoreboard';
import { SetupScreen } from './components/SetupScreen';
import { StatsDrawer } from './components/StatsDrawer';
import { getCheckoutRoutes } from './engine/checkout';
import { createInitialMatchState, matchReducer } from './engine/gameReducer';
import type { AppPreferences, GameConfig, MatchState, Multiplier } from './engine/types';
import { playMatchEventFeedback, stopAllVoice } from './utils/sound';
import {
  clearSavedMatch,
  loadPreferences,
  loadSavedMatch,
  saveActiveMatch,
  savePreferences,
} from './utils/storage';

function initMatchState(): MatchState {
  const saved = loadSavedMatch();
  if (saved) return saved;
  const prefs = loadPreferences();
  return createInitialMatchState(prefs.lastConfig);
}

export function App() {
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [match, dispatch] = useReducer(matchReducer, undefined, initMatchState);
  const [multiplier, setMultiplier] = useState<Multiplier>(1);
  const [statsOpen, setStatsOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [clearedVisitId, setClearedVisitId] = useState<number | null>(
    () => match.visitLog[match.visitLog.length - 1]?.id ?? null
  );

  const lastPlayedEventId = useRef<number>(match.lastEvent?.id ?? 0);

  // Persist preferences
  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  // Persist active match
  useEffect(() => {
    saveActiveMatch(match);
  }, [match]);

  // Trigger audio / voice feedback on new events
  useEffect(() => {
    if (!match.lastEvent) return;
    if (match.lastEvent.id === lastPlayedEventId.current) return;
    lastPlayedEventId.current = match.lastEvent.id;
    playMatchEventFeedback(match.lastEvent, prefs.soundEnabled, prefs.voiceEnabled);
  }, [match.lastEvent, prefs.soundEnabled, prefs.voiceEnabled]);

  const lastVisit = match.visitLog[match.visitLog.length - 1] ?? null;
  const shouldShowCompletedVisit =
    match.status === 'playing' &&
    match.currentVisitDarts.length === 0 &&
    lastVisit !== null &&
    lastVisit.legNumber === match.currentLegNumber &&
    clearedVisitId !== lastVisit.id;

  // Keep the 3rd dart (or bust dart) sticking in the board briefly before pulling darts for next player
  useEffect(() => {
    if (!shouldShowCompletedVisit || !lastVisit) return;
    const visitIdToClear = lastVisit.id;
    const timer = window.setTimeout(() => {
      setClearedVisitId(visitIdToClear);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [shouldShowCompletedVisit, lastVisit]);

  const boardDarts = useMemo(() => {
    if (match.status === 'leg_finished' || match.status === 'match_finished') {
      return match.winningDarts;
    }
    if (match.currentVisitDarts.length > 0) {
      return match.currentVisitDarts;
    }
    if (shouldShowCompletedVisit && lastVisit) {
      return lastVisit.darts;
    }
    return [];
  }, [
    match.status,
    match.winningDarts,
    match.currentVisitDarts,
    shouldShowCompletedVisit,
    lastVisit,
  ]);

  const activePlayer = match.players[match.currentPlayerIndex] ?? null;
  const dartsLeft = Math.max(0, 3 - match.currentVisitDarts.length);

  const checkoutRoutes = useMemo(() => {
    if (!activePlayer || match.status !== 'playing' || !activePlayer.hasDoubledIn) {
      return [];
    }
    return getCheckoutRoutes(activePlayer.score, dartsLeft, match.config.outMode, 3);
  }, [activePlayer, dartsLeft, match.config.outMode, match.status]);

  const recommendedTarget = checkoutRoutes[0]?.targets[0] ?? null;

  const handleToggleSound = useCallback(() => {
    setPrefs((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleToggleVoice = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.voiceEnabled;
      if (!next) stopAllVoice();
      return { ...prev, voiceEnabled: next };
    });
  }, []);

  const handleToggleInputMode = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      inputMode: prev.inputMode === 'keypad' ? 'board' : 'keypad',
    }));
  }, []);

  const handleStartMatch = useCallback((playerNames: string[], config: GameConfig) => {
    setPrefs((prev) => {
      const mergedRoster = Array.from(
        new Set([
          ...playerNames.filter((n) => !/^Spieler \d+$/.test(n)),
          ...prev.savedPlayerRoster,
        ])
      ).slice(0, 12);
      return {
        ...prev,
        lastPlayerNames: playerNames,
        savedPlayerRoster: mergedRoster,
        lastConfig: config,
      };
    });
    setMultiplier(1);
    setStatsOpen(false);
    setClearedVisitId(null);
    lastPlayedEventId.current = 0;
    dispatch({ type: 'START_MATCH', playerNames, config });
  }, []);

  const handleThrow = useCallback(
    (segment: number, mult: Multiplier, boardPos?: { x: number; y: number }) => {
      dispatch({ type: 'THROW_DART', segment, multiplier: mult, boardPos });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setMultiplier(1);
    dispatch({ type: 'UNDO' });
  }, []);

  const handleRematch = useCallback(() => {
    const names = match.players.map((p) => p.name);
    setMultiplier(1);
    setClearedVisitId(null);
    lastPlayedEventId.current = 0;
    dispatch({ type: 'START_MATCH', playerNames: names, config: match.config });
  }, [match.config, match.players]);

  const handleResetToSetup = useCallback(() => {
    stopAllVoice();
    clearSavedMatch();
    setStatsOpen(false);
    setMultiplier(1);
    setClearedVisitId(null);
    dispatch({ type: 'RESET_TO_SETUP' });
  }, []);

  // Keyboard shortcuts while playing (desktop convenience)
  useEffect(() => {
    if (match.status !== 'playing' || match.showStarterReveal || statsOpen || legalTab !== null) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'd') {
        setMultiplier((m) => (m === 2 ? 1 : 2));
      } else if (key === 't') {
        setMultiplier((m) => (m === 3 ? 1 : 3));
      } else if (key === 's') {
        setMultiplier(1);
      } else if (key === 'm') {
        handleThrow(0, 1);
        setMultiplier(1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match.status, match.showStarterReveal, statsOpen, legalTab, handleUndo, handleThrow]);

  const modeSummary = useMemo(() => {
    if (match.status === 'setup') return '301 & 501 • Finish-Rechner';
    const parts: string[] = [`${match.config.mode}`];
    if (match.config.inMode === 'double') parts.push('Double In');
    parts.push(match.config.outMode === 'double' ? 'Double Out' : 'Straight Out');
    if (match.config.legsToWinSet > 1 || match.config.setsToWinMatch > 1) {
      parts.push(`Leg ${match.currentLegNumber}`);
    }
    return parts.join(' • ');
  }, [match.config, match.currentLegNumber, match.status]);

  const legWinner =
    match.legWinnerId ? match.players.find((p) => p.id === match.legWinnerId) ?? null : null;

  const recentVisits = useMemo(
    () => [...match.visitLog].reverse().slice(0, 6),
    [match.visitLog]
  );

  const isBoardMode = match.status !== 'setup' && prefs.inputMode === 'board';

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Target size={19} color="var(--accent-gold)" />
          </div>
          <div className="brand-text">
            <span className="brand-title">JDartApp</span>
            <span className="brand-meta">{modeSummary}</span>
          </div>
        </div>

        <nav className="top-actions" aria-label="Schnellsteuerung">
          {match.status !== 'setup' && (
            <>
              <button
                type="button"
                id="btn-toggle-input-mode"
                className="icon-pill"
                onClick={handleToggleInputMode}
                title={
                  prefs.inputMode === 'keypad'
                    ? 'Zur interaktiven Dartscheibe wechseln'
                    : 'Zum schnellen Tastenfeld wechseln'
                }
              >
                {prefs.inputMode === 'keypad' ? <Target size={16} /> : <Grid3x3 size={16} />}
                <span className="icon-pill-label">
                  {prefs.inputMode === 'keypad' ? 'Dartscheibe' : 'Tastenfeld'}
                </span>
              </button>

              <button
                type="button"
                id="btn-open-stats"
                className="icon-pill"
                onClick={() => setStatsOpen(true)}
                title="Live-Statistiken anzeigen"
              >
                <BarChart3 size={16} />
                <span className="icon-pill-label">Statistik</span>
              </button>
            </>
          )}

          <button
            type="button"
            id="btn-toggle-sound"
            className={`icon-pill ${prefs.soundEnabled ? 'active' : 'muted'}`}
            onClick={handleToggleSound}
            aria-pressed={prefs.soundEnabled}
            title={prefs.soundEnabled ? 'Sound-Effekte ausschalten' : 'Sound-Effekte einschalten'}
          >
            {prefs.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span className="icon-pill-label">
              Sound {prefs.soundEnabled ? 'An' : 'Aus'}
            </span>
          </button>

          <button
            type="button"
            id="btn-toggle-voice"
            className={`icon-pill ${prefs.voiceEnabled ? 'active' : 'muted'}`}
            onClick={handleToggleVoice}
            aria-pressed={prefs.voiceEnabled}
            title={prefs.voiceEnabled ? 'Sprachansagen ausschalten' : 'Sprachansagen einschalten'}
          >
            {prefs.voiceEnabled ? <MessageSquare size={16} /> : <MessageSquareOff size={16} />}
            <span className="icon-pill-label">
              Ansage {prefs.voiceEnabled ? 'An' : 'Aus'}
            </span>
          </button>

          {match.status !== 'setup' && (
            <button
              type="button"
              id="btn-new-game"
              className="icon-pill"
              onClick={handleResetToSetup}
              title="Zurück zu den Spieleinstellungen"
            >
              <RotateCcw size={15} />
              <span className="icon-pill-label">Neues Spiel</span>
            </button>
          )}
        </nav>
      </header>

      <main className={`main-content ${isBoardMode ? 'board-focus' : ''}`}>
        {match.status === 'setup' ? (
          <SetupScreen
            initialPlayers={prefs.lastPlayerNames}
            savedRoster={prefs.savedPlayerRoster}
            initialConfig={prefs.lastConfig}
            soundEnabled={prefs.soundEnabled}
            voiceEnabled={prefs.voiceEnabled}
            onToggleSound={handleToggleSound}
            onToggleVoice={handleToggleVoice}
            onStartMatch={handleStartMatch}
          />
        ) : (
          <div className={`game-layout ${isBoardMode ? 'board-focus' : ''}`}>
            <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', margin: 0 }}>
              JDartApp Spielstand – {modeSummary}
            </h1>

            <div className="game-left">
              <Scoreboard
                players={match.players}
                currentPlayerIndex={match.currentPlayerIndex}
                legStarterIndex={match.legStarterIndex}
                config={match.config}
                showLiveStats={prefs.showLiveStats}
              />

              {isBoardMode && activePlayer && (
                <CheckoutPanel
                  activePlayer={activePlayer}
                  currentVisitDarts={match.currentVisitDarts}
                  checkoutRoutes={checkoutRoutes}
                  config={match.config}
                  lastEvent={match.lastEvent}
                />
              )}

              {!isBoardMode && recentVisits.length > 0 && (
                <section className="panel-card desktop-visit-log" aria-label="Letzte Aufnahmen">
                  <div className="section-header">
                    <h2 className="section-title">Letzte Aufnahmen</h2>
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => setStatsOpen(true)}
                    >
                      Alle Details
                    </button>
                  </div>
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
                </section>
              )}
            </div>

            <div className="game-right">
              {!isBoardMode && activePlayer && (
                <CheckoutPanel
                  activePlayer={activePlayer}
                  currentVisitDarts={match.currentVisitDarts}
                  checkoutRoutes={checkoutRoutes}
                  config={match.config}
                  lastEvent={match.lastEvent}
                />
              )}

              {prefs.inputMode === 'keypad' ? (
                <KeypadInput
                  multiplier={multiplier}
                  onMultiplierChange={setMultiplier}
                  onThrow={handleThrow}
                  onUndo={handleUndo}
                  canUndo={match.history.length > 0}
                  recommendedTarget={recommendedTarget}
                  disabled={match.status !== 'playing'}
                />
              ) : (
                <DartboardSVG
                  onThrow={handleThrow}
                  onUndo={handleUndo}
                  canUndo={match.history.length > 0}
                  recommendedTarget={recommendedTarget}
                  thrownDarts={boardDarts}
                  disabled={match.status !== 'playing'}
                />
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer" aria-label="Rechtliche Hinweise">
        <span className="footer-note">JDartApp • Rein lokal im Browser</span>
        <div className="footer-links">
          <button
            type="button"
            id="btn-open-impressum"
            className="footer-link"
            onClick={() => setLegalTab('impressum')}
          >
            Impressum
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            id="btn-open-datenschutz"
            className="footer-link"
            onClick={() => setLegalTab('datenschutz')}
          >
            Datenschutz
          </button>
        </div>
      </footer>

      {/* Random Starting Player Reveal Modal */}
      {match.status === 'playing' && match.showStarterReveal && match.initialStarterName && (
        <RandomStartBanner
          playerNames={match.players.map((p) => p.name)}
          winnerName={match.initialStarterName}
          soundEnabled={prefs.soundEnabled}
          onDismiss={() => dispatch({ type: 'DISMISS_STARTER_REVEAL' })}
        />
      )}

      {/* Live Stats Modal */}
      {statsOpen && match.status !== 'setup' && (
        <StatsDrawer
          players={match.players}
          visitLog={match.visitLog}
          onClose={() => setStatsOpen(false)}
        />
      )}

      {/* Leg / Match Finished Modal */}
      {(match.status === 'leg_finished' || match.status === 'match_finished') && legWinner && (
        <LegSummaryModal
          isMatchFinished={match.status === 'match_finished'}
          winner={legWinner}
          players={match.players}
          winningDarts={match.winningDarts}
          legNumber={match.currentLegNumber}
          config={match.config}
          onNextLeg={() => dispatch({ type: 'START_NEXT_LEG' })}
          onRematch={handleRematch}
          onNewSetup={handleResetToSetup}
          onUndo={handleUndo}
        />
      )}

      {/* Impressum & Datenschutz Modal */}
      {legalTab !== null && (
        <LegalModal
          activeTab={legalTab}
          onTabChange={setLegalTab}
          onClose={() => setLegalTab(null)}
        />
      )}
    </div>
  );
}

export default App;
