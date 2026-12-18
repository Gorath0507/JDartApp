import { Undo2 } from 'lucide-react';
import type { DartTarget, Multiplier } from '../engine/types';

interface KeypadInputProps {
  multiplier: Multiplier;
  onMultiplierChange: (mult: Multiplier) => void;
  onThrow: (segment: number, multiplier: Multiplier) => void;
  onUndo: () => void;
  canUndo: boolean;
  recommendedTarget: DartTarget | null;
  disabled?: boolean;
}

const NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);

export function KeypadInput({
  multiplier,
  onMultiplierChange,
  onThrow,
  onUndo,
  canUndo,
  recommendedTarget,
  disabled = false,
}: KeypadInputProps) {
  const handleNumberClick = (num: number) => {
    if (disabled) return;
    onThrow(num, multiplier);
    if (multiplier !== 1) {
      onMultiplierChange(1);
    }
  };

  const handleSpecial = (segment: number, mult: Multiplier) => {
    if (disabled) return;
    onThrow(segment, mult);
    if (multiplier !== 1) {
      onMultiplierChange(1);
    }
  };

  const isSuggested = (segment: number, mult: Multiplier) =>
    recommendedTarget !== null &&
    recommendedTarget.segment === segment &&
    recommendedTarget.multiplier === mult;

  const prefix = multiplier === 3 ? 'T' : multiplier === 2 ? 'D' : '';

  return (
    <section className="input-card" aria-label="Tastenfeld zur Pfeileingabe">
      {/* Modifier bar */}
      <div className="modifier-bar" role="group" aria-label="Multiplikator">
        <button
          type="button"
          id="mod-single"
          className={`mod-btn ${multiplier === 1 ? 'active-single' : ''}`}
          onClick={() => onMultiplierChange(1)}
          disabled={disabled}
        >
          Single (1×)
        </button>
        <button
          type="button"
          id="mod-double"
          className={`mod-btn ${multiplier === 2 ? 'active-double' : ''}`}
          onClick={() => onMultiplierChange(multiplier === 2 ? 1 : 2)}
          disabled={disabled}
        >
          Double (2×)
        </button>
        <button
          type="button"
          id="mod-triple"
          className={`mod-btn ${multiplier === 3 ? 'active-triple' : ''}`}
          onClick={() => onMultiplierChange(multiplier === 3 ? 1 : 3)}
          disabled={disabled}
        >
          Triple (3×)
        </button>
      </div>

      {/* 1 - 20 Grid */}
      <div className="number-grid">
        {NUMBERS.map((num) => {
          const suggested = isSuggested(num, multiplier);
          const pts = num * multiplier;
          return (
            <button
              key={num}
              type="button"
              id={`key-num-${num}`}
              className={`key-btn tabular ${
                multiplier === 2 ? 'mod-double' : multiplier === 3 ? 'mod-triple' : ''
              } ${suggested ? 'suggested' : ''}`}
              onClick={() => handleNumberClick(num)}
              disabled={disabled}
              aria-label={`${prefix}${num} (${pts} Punkte)`}
            >
              <span>
                {prefix}
                {num}
              </span>
              {multiplier > 1 && <span className="key-sub">{pts}</span>}
            </button>
          );
        })}
      </div>

      {/* Bull / Outer Bull / Miss / Undo */}
      <div className="special-keys">
        <button
          type="button"
          id="key-outer-bull"
          className={`key-special bull-outer ${isSuggested(25, 1) ? 'suggested' : ''}`}
          onClick={() => handleSpecial(25, 1)}
          disabled={disabled}
        >
          25 (Outer)
        </button>
        <button
          type="button"
          id="key-bull"
          className={`key-special bull-inner ${isSuggested(25, 2) ? 'suggested' : ''}`}
          onClick={() => handleSpecial(25, 2)}
          disabled={disabled}
        >
          Bull (50)
        </button>
        <button
          type="button"
          id="key-miss"
          className="key-special miss"
          onClick={() => handleSpecial(0, 1)}
          disabled={disabled}
        >
          Miss (0)
        </button>
        <button
          type="button"
          id="key-undo"
          className="key-special undo"
          onClick={onUndo}
          disabled={!canUndo}
          title="Letzten Pfeil rückgängig machen (Ctrl+Z)"
        >
          <Undo2 size={16} />
          Undo
        </button>
      </div>
    </section>
  );
}
