import type { MatchEvent } from '../engine/types';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

function speakGerman(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'de-DE';
    utterance.rate = 1.04;
    utterance.pitch = 1.0;
    utterance.volume = 0.9;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}

export function stopAllVoice(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function playRandomSpinTick(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  playTone(540, 0.05, 'triangle', 0.08);
}

export function playRandomWinnerChime(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  playTone(523.25, 0.12, 'triangle', 0.12, 0);
  playTone(659.25, 0.12, 'triangle', 0.12, 0.08);
  playTone(783.99, 0.22, 'triangle', 0.14, 0.16);
}

export function playMatchEventFeedback(
  event: MatchEvent,
  soundEnabled: boolean,
  voiceEnabled: boolean
): void {
  if (!soundEnabled && !voiceEnabled) return;

  switch (event.type) {
    case 'dart': {
      if (!soundEnabled) break;
      const label = event.dartLabel ?? '';
      if (label === 'Miss') {
        playTone(170, 0.09, 'sine', 0.09);
      } else if (label === 'Bull') {
        playTone(880, 0.11, 'triangle', 0.14);
        playTone(1174.66, 0.16, 'triangle', 0.12, 0.06);
      } else if (label.startsWith('T')) {
        playTone(720, 0.1, 'triangle', 0.12);
      } else if (label.startsWith('D')) {
        playTone(600, 0.09, 'triangle', 0.11);
      } else {
        playTone(440, 0.07, 'sine', 0.09);
      }
      break;
    }

    case 'double_in': {
      if (soundEnabled) {
        playTone(587.33, 0.1, 'triangle', 0.12, 0);
        playTone(880, 0.18, 'triangle', 0.14, 0.08);
      }
      if (voiceEnabled) {
        speakGerman('Double In!');
      }
      break;
    }

    case 'visit_complete': {
      if (soundEnabled) {
        if (event.is180) {
          playTone(523.25, 0.12, 'triangle', 0.15, 0);
          playTone(659.25, 0.12, 'triangle', 0.15, 0.09);
          playTone(783.99, 0.12, 'triangle', 0.15, 0.18);
          playTone(1046.5, 0.3, 'triangle', 0.18, 0.27);
        } else if (event.isHighScore) {
          playTone(587.33, 0.1, 'triangle', 0.12, 0);
          playTone(783.99, 0.16, 'triangle', 0.12, 0.08);
        } else {
          playTone(460, 0.07, 'sine', 0.09);
        }
      }
      if (voiceEnabled && typeof event.visitTotal === 'number') {
        if (event.is180) {
          speakGerman('Einhundertachtzig!');
        } else if (event.visitTotal >= 100) {
          speakGerman(`${event.visitTotal} Punkte!`);
        } else if (event.visitTotal > 0) {
          speakGerman(`${event.visitTotal}`);
        }
      }
      break;
    }

    case 'bust': {
      if (soundEnabled) {
        playTone(230, 0.16, 'sawtooth', 0.1, 0);
        playTone(160, 0.28, 'sawtooth', 0.1, 0.14);
      }
      if (voiceEnabled) {
        speakGerman('Überworfen! Kein Score.');
      }
      break;
    }

    case 'leg_won':
    case 'match_won': {
      if (soundEnabled) {
        playTone(523.25, 0.13, 'triangle', 0.15, 0);
        playTone(659.25, 0.13, 'triangle', 0.15, 0.1);
        playTone(783.99, 0.13, 'triangle', 0.15, 0.2);
        playTone(1046.5, 0.4, 'triangle', 0.18, 0.3);
      }
      if (voiceEnabled) {
        const text =
          event.type === 'match_won'
            ? `Game Shot und das Match, ${event.playerName}!`
            : `Game Shot, ${event.playerName}!`;
        speakGerman(text);
      }
      break;
    }
  }
}
