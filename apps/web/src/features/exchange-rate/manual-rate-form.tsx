import { useState } from 'react';
import { Button } from '../../shared/components/button.tsx';
import { Field } from '../../shared/components/field.tsx';
import { INPUT_STYLES } from '../../shared/components/input-styles.ts';
import { useToast } from '../../shared/toast-context.ts';
import { saveManualRate, type SaveRateResult } from './exchange-rate.ts';

const ERRORS: Record<Exclude<SaveRateResult, 'saved'>, string> = {
  invalid: 'Escribe la tasa con coma para los decimales, por ejemplo 949,22',
  offline: 'Sin conexión. La tasa solo se puede cambiar con internet',
  unauthorized: 'Falta la clave de acceso',
  error: 'No se pudo guardar la tasa. Inténtalo de nuevo',
};

export function ManualRateForm() {
  const showToast = useToast();
  const [input, setInput] = useState('');
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  async function save(): Promise<void> {
    setIsSaving(true);
    const result = await saveManualRate(input);
    setIsSaving(false);
    if (result === 'saved') {
      setInput('');
      setError(undefined);
      showToast('Tasa guardada');
    } else {
      setError(ERRORS[result]);
    }
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Field id="exchange-rate" label="Nueva tasa" hint="(bolívares por dólar)" error={error}>
        <input
          id="exchange-rate"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
          }}
          aria-invalid={error !== undefined}
          aria-describedby="exchange-rate-error"
          className={INPUT_STYLES}
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={isSaving}>
        Guardar tasa
      </Button>
    </form>
  );
}
