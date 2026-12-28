import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { loadBarcodeReader, type Reading } from './barcode-reader.ts';
import {
  closeCamera,
  hasTorch,
  openCamera,
  setTorch,
  toCameraProblem,
  type CameraProblem,
} from './camera.ts';
import { startScanLoop } from './scan-loop.ts';

/** Some phones freeze the page while the camera turns off, so the result is shown first. */
const CAMERA_OFF_DELAY_MS = 300;

export type ScanProblem = CameraProblem | 'reader';

export type ScanState =
  | { status: 'starting' }
  | { status: 'scanning'; stream: MediaStream }
  | { status: 'failed'; problem: ScanProblem };

/**
 * Keeps the camera on and scanning while the component is mounted, until a code is accepted.
 * To start again, mount the component again.
 */
export function useScanSession(onCode: (reading: Reading) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<ScanState>({ status: 'starting' });
  const [isTorchOn, setIsTorchOn] = useState(false);
  const accept = useEffectEvent((reading: Reading) => {
    if ('vibrate' in navigator) navigator.vibrate(60);
    onCode(reading);
  });

  useEffect(() => {
    const video = videoRef.current;
    if (video === null) return;

    let isClosed = false;
    let stream: MediaStream | undefined;
    let stopLoop: (() => void) | undefined;

    function turnCameraOff(): void {
      if (stream === undefined) return;
      closeCamera(stream);
      // By then the element may already show another session.
      if (video?.srcObject === stream) video.srcObject = null;
    }

    function close(): void {
      isClosed = true;
      stopLoop?.();
      // In the background nobody is waiting, and timers may not run.
      if (document.visibilityState === 'hidden') turnCameraOff();
      else setTimeout(turnCameraOff, CAMERA_OFF_DELAY_MS);
    }

    function fail(problem: ScanProblem): void {
      if (isClosed) return;
      close();
      setState({ status: 'failed', problem });
    }

    async function start(target: HTMLVideoElement): Promise<void> {
      // Both take a moment, so the reader loads while the camera opens.
      const readerPromise = loadBarcodeReader();
      readerPromise.catch(() => undefined);

      let opened: MediaStream;
      try {
        opened = await openCamera();
      } catch (error) {
        fail(toCameraProblem(error));
        return;
      }
      if (isClosed) {
        closeCamera(opened);
        return;
      }
      stream = opened;
      opened.getVideoTracks()[0]?.addEventListener('ended', () => {
        fail('busy');
      });
      target.srcObject = opened;
      // The element also has `autoplay`; this only covers browsers that ignore it.
      target.play().catch(() => undefined);
      setState({ status: 'scanning', stream: opened });

      try {
        const reader = await readerPromise;
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- closed while waiting
        if (isClosed) return;
        stopLoop = startScanLoop({
          readFrame: () =>
            target.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
              ? reader.read(target)
              : Promise.resolve(null),
          onAccept: accept,
          onFailure: () => {
            fail('reader');
          },
        });
      } catch {
        fail('reader');
      }
    }

    void start(video);
    return close;
  }, []);

  const torchStream = state.status === 'scanning' && hasTorch(state.stream) ? state.stream : null;

  async function toggleTorch(): Promise<void> {
    if (torchStream === null) return;
    try {
      await setTorch(torchStream, !isTorchOn);
      setIsTorchOn(!isTorchOn);
    } catch {
      // The button keeps showing the real state of the light.
    }
  }

  return { videoRef, state, hasTorch: torchStream !== null, isTorchOn, toggleTorch };
}
