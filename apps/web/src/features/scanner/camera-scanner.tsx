import { useState } from 'react';
import { Button } from '../../shared/components/button.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import type { Reading } from './barcode-reader.ts';
import { ScanProblemPanel } from './scan-problem-panel.tsx';
import { usePageVisible } from './use-page-visible.ts';
import { useScanSession } from './use-scan-session.ts';

interface CameraScannerProps {
  /** Called once per session, with the camera still on until this component unmounts. */
  onCode: (reading: Reading) => void;
  onTypeCode: () => void;
}

export function CameraScanner({ onCode, onTypeCode }: CameraScannerProps) {
  const isPageVisible = usePageVisible();
  const [attempt, setAttempt] = useState(0);

  return (
    <div className="relative flex min-h-72 flex-1 overflow-hidden rounded-card bg-text">
      {/* In the background the session unmounts, which turns the camera off. */}
      {isPageVisible && (
        <ScanSession
          key={attempt}
          onCode={onCode}
          onTypeCode={onTypeCode}
          onRetry={() => {
            setAttempt(attempt + 1);
          }}
        />
      )}
    </div>
  );
}

function ScanSession({
  onCode,
  onTypeCode,
  onRetry,
}: CameraScannerProps & { onRetry: () => void }) {
  const { videoRef, state, hasTorch, isTorchOn, toggleTorch } = useScanSession(onCode);

  if (state.status === 'failed') {
    return <ScanProblemPanel problem={state.problem} onRetry={onRetry} onTypeCode={onTypeCode} />;
  }

  return (
    <>
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-label="Imagen de la cámara"
        className="absolute inset-0 size-full object-cover"
      />
      <div className="absolute inset-0 m-auto aspect-5/3 w-4/5 rounded-card border-4 border-primary shadow-[0_0_0_100vmax] shadow-text/40" />
      <p className="absolute inset-x-4 top-4 mx-auto w-fit rounded-control bg-surface px-3 py-2 text-center">
        {state.status === 'starting'
          ? 'Abriendo la cámara. Si te pide permiso, acéptalo.'
          : 'Centra el código en el marco'}
      </p>
      {hasTorch && (
        <Button
          variant={isTorchOn ? 'primary' : 'secondary'}
          aria-pressed={isTorchOn}
          className="absolute right-4 bottom-4"
          onClick={() => {
            void toggleTorch();
          }}
        >
          <Icon name="torch" />
          Linterna
        </Button>
      )}
    </>
  );
}
