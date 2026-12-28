import { useState } from 'react';
import { Button } from '../../shared/components/button.tsx';
import { Field } from '../../shared/components/field.tsx';
import { INPUT_STYLES } from '../../shared/components/input-styles.ts';
import { useToast } from '../../shared/toast-context.ts';
import { saveAccessKey, useAccessKey } from './access-key.ts';
import { useSyncState } from './use-sync.ts';

export function AccessKeySettings() {
  const savedKey = useAccessKey();
  // The field starts from the saved key, so it waits until it is loaded.
  return savedKey === undefined ? null : <AccessKeyForm savedKey={savedKey} />;
}

function AccessKeyForm({ savedKey }: { savedKey: string }) {
  const { failure } = useSyncState();
  const showToast = useToast();
  const [key, setKey] = useState(savedKey);
  const [isInvalid, setIsInvalid] = useState(false);

  async function save(): Promise<void> {
    const result = await saveAccessKey(key);
    setIsInvalid(result === 'invalid');
    if (result === 'accepted') showToast('Clave guardada');
    if (result === 'unverified') showToast('Clave guardada. Se comprobará con conexión', 'info');
  }

  const error = isInvalid
    ? 'La clave tiene al menos 12 caracteres, sin espacios ni acentos'
    : failure === 'unauthorized' && savedKey !== ''
      ? 'La clave no es correcta'
      : undefined;

  return (
    <form
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Field id="access-key" label="Clave de acceso" hint="(si el negocio usa una)" error={error}>
        <input
          id="access-key"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={key}
          onChange={(event) => {
            setKey(event.target.value);
          }}
          aria-invalid={error !== undefined}
          aria-describedby="access-key-error"
          className={INPUT_STYLES}
        />
      </Field>
      <Button type="submit" variant="secondary">
        Guardar clave
      </Button>
    </form>
  );
}
