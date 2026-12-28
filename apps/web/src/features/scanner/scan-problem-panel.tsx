import { Button } from '../../shared/components/button.tsx';
import { EmptyState } from '../../shared/components/empty-state.tsx';
import type { ScanProblem } from './use-scan-session.ts';

const MESSAGES: Record<ScanProblem, { title: string; help: string }> = {
  insecure: {
    title: 'La cámara necesita una conexión segura',
    help: 'Abre la app con una dirección que empiece por https://.',
  },
  denied: {
    title: 'La cámara no tiene permiso',
    help: 'Actívalo en los ajustes del navegador o del teléfono y vuelve a intentarlo.',
  },
  missing: {
    title: 'No se encontró ninguna cámara',
    help: 'Puedes escribir el código que aparece bajo las barras.',
  },
  busy: {
    title: 'La cámara está ocupada',
    help: 'Cierra las otras apps que la usen y vuelve a intentarlo.',
  },
  reader: {
    title: 'No se pudo iniciar el lector',
    help: 'Vuelve a intentarlo o escribe el código a mano.',
  },
  unknown: {
    title: 'No se pudo abrir la cámara',
    help: 'Vuelve a intentarlo o escribe el código a mano.',
  },
};

interface ScanProblemPanelProps {
  problem: ScanProblem;
  onRetry: () => void;
  onTypeCode: () => void;
}

export function ScanProblemPanel({ problem, onRetry, onTypeCode }: ScanProblemPanelProps) {
  const { title, help } = MESSAGES[problem];
  return (
    <div
      role="alert"
      className="flex flex-1 rounded-card border border-border bg-surface px-5 text-text"
    >
      <EmptyState icon="alert" title={title}>
        <p>{help}</p>
        <Button onClick={onTypeCode}>Escribir el código</Button>
        <Button variant="secondary" onClick={onRetry}>
          Reintentar
        </Button>
      </EmptyState>
    </div>
  );
}
