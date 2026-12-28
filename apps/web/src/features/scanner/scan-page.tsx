import { Link } from 'react-router';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { Icon } from '../../shared/components/icon.tsx';
import { Page } from '../../shared/components/page.tsx';
import { ManualCodeForm } from './manual-code-form.tsx';
import { useOpenBarcode } from './use-open-barcode.ts';

export function ScanPage() {
  const openBarcode = useOpenBarcode();

  return (
    <Page
      title="Escanear"
      actions={
        <Link to="/sin-codigo" className={buttonStyles('secondary')}>
          <Icon name="basket" />
          Sin código
        </Link>
      }
    >
      <ManualCodeForm
        onSubmit={(code) => {
          void openBarcode(code);
        }}
      />
    </Page>
  );
}
