/**
 * How this device can install the app: with a button, with the Share menu of the iPhone or with the
 * menu of the browser. Null when it is already installed or there is no way to do it.
 */
export type InstallMethod = 'button' | 'ios' | 'menu' | null;

interface Device {
  isInstalled: boolean;
  /** The browser offered to install the app with its own dialog. */
  canPrompt: boolean;
  userAgent: string;
  maxTouchPoints: number;
}

export function chooseInstallMethod(device: Device): InstallMethod {
  const { isInstalled, canPrompt, userAgent, maxTouchPoints } = device;
  if (isInstalled) return null;
  if (canPrompt) return 'button';
  // iPads present themselves as a Mac, but no Mac has a touch screen.
  const isIpad = userAgent.includes('Macintosh') && maxTouchPoints > 1;
  if (isIpad || /iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  return userAgent.includes('Android') ? 'menu' : null;
}
