import { useState } from 'react';
import { Button } from '../../shared/components/button.tsx';
import { INPUT_STYLES } from '../../shared/components/input-styles.ts';

interface ManualCodeFormProps {
  onSubmit: (code: string) => void;
}

export function ManualCodeForm({ onSubmit }: ManualCodeFormProps) {
  const [code, setCode] = useState('');

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(code);
      }}
    >
      <label htmlFor="manual-code" className="font-semibold">
        Número bajo las barras
      </label>
      <input
        id="manual-code"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        enterKeyHint="search"
        value={code}
        onChange={(event) => {
          setCode(event.target.value);
        }}
        className={INPUT_STYLES}
      />
      <Button type="submit" disabled={code.trim() === ''}>
        Buscar
      </Button>
    </form>
  );
}
