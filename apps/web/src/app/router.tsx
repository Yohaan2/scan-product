import { createBrowserRouter, Navigate } from 'react-router';
import { EditProductPage } from '../features/products/edit-product-page.tsx';
import { NewProductPage } from '../features/products/new-product-page.tsx';
import { NoBarcodePage } from '../features/products/no-barcode-page.tsx';
import { ProductDetailsPage } from '../features/products/product-details-page.tsx';
import { ProductListPage } from '../features/products/product-list-page.tsx';
import { ScanPage } from '../features/scanner/scan-page.tsx';
import { SettingsPage } from '../features/settings/settings-page.tsx';
import { ErrorPage } from './error-page.tsx';
import { Layout } from './layout.tsx';

export const router = createBrowserRouter([
  {
    Component: Layout,
    ErrorBoundary: ErrorPage,
    children: [
      { path: '/', Component: ScanPage },
      { path: '/sin-codigo', Component: NoBarcodePage },
      { path: '/productos', Component: ProductListPage },
      { path: '/productos/nuevo', Component: NewProductPage },
      { path: '/productos/:id', Component: ProductDetailsPage },
      { path: '/productos/:id/editar', Component: EditProductPage },
      { path: '/ajustes', Component: SettingsPage },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
