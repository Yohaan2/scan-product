import { Page } from '../../shared/components/page.tsx';
import { AccessKeySettings } from '../sync/access-key-settings.tsx';
import { SyncSettings } from '../sync/sync-settings.tsx';

export function SettingsPage() {
  return (
    <Page title="Ajustes">
      <SyncSettings />
      <AccessKeySettings />
      <p className="text-center text-text-muted">Versión {__APP_VERSION__}</p>
    </Page>
  );
}
