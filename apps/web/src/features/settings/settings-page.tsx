import { Page } from '../../shared/components/page.tsx';
import { ExchangeRateSettings } from '../exchange-rate/exchange-rate-settings.tsx';
import { InstallSettings } from '../pwa/install-settings.tsx';
import { AccessKeySettings } from '../sync/access-key-settings.tsx';
import { SyncSettings } from '../sync/sync-settings.tsx';

export function SettingsPage() {
  return (
    <Page title="Ajustes">
      <InstallSettings />
      <ExchangeRateSettings />
      <SyncSettings />
      <AccessKeySettings />
      <p className="text-center text-text-muted">Versión {__APP_VERSION__}</p>
    </Page>
  );
}
