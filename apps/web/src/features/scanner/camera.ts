export type CameraProblem = 'insecure' | 'denied' | 'missing' | 'busy' | 'unknown';

// Not in the TypeScript DOM library yet: only some browsers implement them.
interface CameraCapabilities extends MediaTrackCapabilities {
  focusMode?: string[];
  torch?: boolean;
}

interface CameraConstraintSet extends MediaTrackConstraintSet {
  focusMode?: string;
  torch?: boolean;
}

export async function openCamera(): Promise<MediaStream> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  });

  const track = stream.getVideoTracks()[0];
  if (track !== undefined && getCapabilities(track).focusMode?.includes('continuous') === true) {
    // Scanning still works without it, so a refusal is not an error.
    await applyConstraint(track, { focusMode: 'continuous' }).catch(() => undefined);
  }
  return stream;
}

export function closeCamera(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop();
}

export function hasTorch(stream: MediaStream): boolean {
  const track = stream.getVideoTracks()[0];
  return track !== undefined && getCapabilities(track).torch === true;
}

export async function setTorch(stream: MediaStream, isOn: boolean): Promise<void> {
  const track = stream.getVideoTracks()[0];
  if (track !== undefined) await applyConstraint(track, { torch: isOn });
}

export function toCameraProblem(error: unknown): CameraProblem {
  // Without HTTPS `navigator.mediaDevices` does not exist, so the error itself says little.
  if (!globalThis.isSecureContext) return 'insecure';

  switch (error instanceof Error ? error.name : '') {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing';
    case 'NotReadableError':
    case 'AbortError':
      return 'busy';
    default:
      return 'unknown';
  }
}

function getCapabilities(track: MediaStreamTrack): CameraCapabilities {
  // Older Firefox versions do not implement it.
  return 'getCapabilities' in track ? track.getCapabilities() : {};
}

function applyConstraint(track: MediaStreamTrack, constraint: CameraConstraintSet): Promise<void> {
  return track.applyConstraints({ advanced: [constraint] });
}
