import { DEFAULT_CONFIG } from '../engine/gameReducer';
import type { AppPreferences, MatchState } from '../engine/types';

const PREFS_KEY = 'jdartapp_prefs_v1';
const MATCH_KEY = 'jdartapp_active_match_v1';

export const DEFAULT_PREFERENCES: AppPreferences = {
  soundEnabled: true,
  voiceEnabled: true,
  inputMode: 'keypad',
  showLiveStats: true,
  lastPlayerNames: ['Spieler 1', 'Spieler 2'],
  savedPlayerRoster: [],
  lastConfig: { ...DEFAULT_CONFIG },
};

export function loadPreferences(): AppPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      lastConfig: {
        ...DEFAULT_CONFIG,
        ...(parsed.lastConfig ?? {}),
      },
      lastPlayerNames:
        Array.isArray(parsed.lastPlayerNames) && parsed.lastPlayerNames.length > 0
          ? parsed.lastPlayerNames
          : DEFAULT_PREFERENCES.lastPlayerNames,
      savedPlayerRoster: Array.isArray(parsed.savedPlayerRoster)
        ? parsed.savedPlayerRoster
        : [],
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: AppPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedMatch(): MatchState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MatchState;
    if (!parsed || parsed.status === 'setup' || !Array.isArray(parsed.players)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveMatch(state: MatchState): void {
  if (typeof window === 'undefined') return;
  try {
    if (state.status === 'setup') {
      window.localStorage.removeItem(MATCH_KEY);
      return;
    }
    // Trim undo history when persisting to stay well inside localStorage limits
    const toStore: MatchState = {
      ...state,
      history: state.history.slice(-60),
    };
    window.localStorage.setItem(MATCH_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore quota errors
  }
}

export function clearSavedMatch(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(MATCH_KEY);
  } catch {
    // Ignore
  }
}
