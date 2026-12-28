import { Button } from '../shared/components/button.tsx';
import { EmptyState } from '../shared/components/empty-state.tsx';

export function ErrorPage() {
  return (
    <main className="flex min-h-dvh flex-col p-4">
      <EmptyState icon="alert" title="Algo salió mal">
        <p>Tus productos siguen guardados en este teléfono.</p>
        <Button
          onClick={() => {
            window.location.assign('/');
          }}
        >
          Volver a abrir
        </Button>
      </EmptyState>
    </main>
  );
}
