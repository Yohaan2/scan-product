import { useEffect, useRef } from 'react';
import { Button } from '../../shared/components/button.tsx';
import type { Reading } from './barcode-reader.ts';
import { CameraScanner } from './camera-scanner.tsx';

interface ScanDialogProps {
  onCode: (reading: Reading) => void;
  onClose: () => void;
}

/** Scans a code without leaving the form. Render it only while it is open. */
export function ScanDialog({ onCode, onClose }: ScanDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Escanear código"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-background text-text"
    >
      <div className="mx-auto flex h-full max-w-md flex-col gap-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <CameraScanner onCode={onCode} onTypeCode={onClose} />
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </dialog>
  );
}
