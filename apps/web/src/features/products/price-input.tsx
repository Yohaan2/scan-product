import { formatAmount, parseCentsInput } from '@product-scan/shared';
import { INPUT_STYLES } from '../../shared/components/input-styles.ts';

interface PriceInputProps {
  id: string;
  cents: number | null;
  onChange: (cents: number | null) => void;
  invalid: boolean;
}

/** Works like a point of sale: digits enter from the cents, so there is no decimal key. */
export function PriceInput({ id, cents, onChange, invalid }: PriceInputProps) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xl font-semibold text-text-muted">
        Bs.
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="0,00"
        value={cents === null ? '' : formatAmount(cents)}
        onChange={(event) => {
          const { value } = event.target;
          onChange(/\d/.test(value) ? parseCentsInput(value) : null);
        }}
        onSelect={(event) => {
          // Typing in the middle would shift every digit, so the caret stays at the end.
          const input = event.currentTarget;
          const { selectionStart, selectionEnd, value } = input;
          if (selectionStart === selectionEnd && selectionEnd !== value.length) {
            input.setSelectionRange(value.length, value.length);
          }
        }}
        aria-invalid={invalid}
        aria-describedby={`${id}-error`}
        className={`${INPUT_STYLES} pl-12 text-right text-2xl! font-bold tabular-nums`}
      />
    </div>
  );
}
