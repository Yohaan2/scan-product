# Product Scan

PWA para registrar y consultar productos por código de barras, también sin conexión.

## Requisitos

- Node.js 22.18 o posterior
- pnpm 11

## Primeros pasos

```sh
pnpm install
pnpm check
```

Para abrir la app en desarrollo: `pnpm dev`.

| Comando          | Qué hace                                    |
| ---------------- | ------------------------------------------- |
| `pnpm dev`       | Abre la web en modo desarrollo              |
| `pnpm build`     | Genera la versión de producción             |
| `pnpm check`     | Tipos, lint, tests y formato, en paralelo   |
| `pnpm typecheck` | Comprueba los tipos                         |
| `pnpm lint`      | Revisa el código con ESLint                 |
| `pnpm test`      | Ejecuta los tests unitarios                 |
| `pnpm test:e2e`  | Prueba la app completa en Chromium y WebKit |
| `pnpm format`    | Da formato con Prettier                     |

La primera vez, `pnpm test:e2e` necesita los navegadores de prueba: `pnpm --filter @product-scan/web exec playwright install chromium webkit`.

Las decisiones tomadas están en [docs/decisiones.md](docs/decisiones.md).
