import { useEffect, useState } from 'react';
import { Dices, Play } from 'lucide-react';
import { playRandomSpinTick, playRandomWinnerChime } from '../utils/sound';

interface RandomStartBannerProps {
  playerNames: string[];
  winnerName: string;
  soundEnabled: boolean;
  onDismiss: () => void;
}

export function RandomStartBanner({
  playerNames,
  winnerName,
  soundEnabled,
  onDismiss,
}: RandomStartBannerProps) {
  const isSingle = playerNames.length <= 1;
  const [displayName, setDisplayName] = useState(
    isSingle ? winnerName : (playerNames[0] ?? winnerName)
  );
  const [revealed, setRevealed] = useState(isSingle);

  useEffect(() => {
    if (isSingle) {
      return;
    }

    let step = 0;
    const totalSteps = 10;
    const timer = window.setInterval(() => {
      step += 1;
      if (step < totalSteps) {
        setDisplayName(playerNames[step % playerNames.length]);
        playRandomSpinTick(soundEnabled);
      } else {
        window.clearInterval(timer);
        setDisplayName(winnerName);
        setRevealed(true);
        playRandomWinnerChime(soundEnabled);
      }
    }, 80);

    return () => window.clearInterval(timer);
  }, [isSingle, playerNames, winnerName, soundEnabled]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="starter-reveal-title"
      onClick={revealed ? onDismiss : undefined}
    >
      <div
        className="modal-card starter-reveal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="starter-icon-circle">
          <Dices size={30} />
        </div>
        <h2 id="starter-reveal-title" className="section-title">
          {revealed ? 'Ausgeloster Startspieler' : 'Startspieler wird ausgelost…'}
        </h2>
        <div className="starter-picked-name" id="starter-picked-name">
          {displayName}
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {revealed
            ? `${winnerName} eröffnet Leg 1 mit dem ersten Wurf.`
            : 'Zufallsauswahl läuft…'}
        </p>
        <button
          type="button"
          id="btn-dismiss-starter"
          className="btn-primary"
          style={{ width: '100%', marginTop: 6 }}
          onClick={onDismiss}
        >
          <Play size={17} />
          Los geht’s!
        </button>
      </div>
    </div>
  );
}
