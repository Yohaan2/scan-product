import { Page } from '../../shared/components/page.tsx';

export function SettingsPage() {
  return (
    <Page title="Ajustes">
      <p className="rounded-card border border-border bg-surface p-4 text-text-muted">
        Versión {__APP_VERSION__}
      </p>
    </Page>
  );
}
