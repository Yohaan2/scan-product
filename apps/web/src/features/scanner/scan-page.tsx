import type { BarcodeFormat } from '@product-scan/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { Button } from '../../shared/components/button.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import { Page } from '../../shared/components/page.tsx';
import { useToast } from '../../shared/toast-context.ts';
import { MissingCatalogNotice } from '../sync/missing-catalog-notice.tsx';
import { CameraScanner } from './camera-scanner.tsx';
import { ManualCodeForm } from './manual-code-form.tsx';
import { useOpenBarcode } from './use-open-barcode.ts';

export function ScanPage() {
  const openBarcode = useOpenBarcode();
  const showToast = useToast();
  const [isTyping, setIsTyping] = useState(false);

  async function open(code: string, format?: BarcodeFormat): Promise<void> {
    try {
      await openBarcode(code, format);
    } catch {
      showToast('No se pudo buscar el producto', 'danger');
      setIsTyping(true);
    }
  }

  return (
    <Page
      title="Escanear"
      actions={
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setIsTyping(!isTyping);
            }}
          >
            <Icon name={isTyping ? 'scan' : 'keyboard'} />
            {isTyping ? 'Usar cámara' : 'Escribir código'}
          </Button>
          <Link to="/sin-codigo" className={buttonStyles('secondary')}>
            <Icon name="basket" />
            Sin código
          </Link>
        </div>
      }
    >
      <MissingCatalogNotice />
      {isTyping ? (
        <ManualCodeForm onSubmit={(code) => void open(code)} />
      ) : (
        <CameraScanner
          onCode={({ rawValue, format }) => void open(rawValue, format)}
          onTypeCode={() => {
            setIsTyping(true);
          }}
        />
      )}
    </Page>
  );
}
