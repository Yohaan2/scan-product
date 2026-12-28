import type { ReactNode } from 'react';
import { Notice } from './notice.tsx';

interface FieldProps {
  id: string;
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: ReactNode;
}

/** The control inside should point to `${id}-error` with `aria-describedby`. */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
        {hint !== undefined && <span className="font-normal text-text-muted"> {hint}</span>}
      </label>
      {children}
      <div id={`${id}-error`} role="alert">
        {error !== undefined && <Notice tone="danger">{error}</Notice>}
      </div>
    </div>
  );
}
