# Product Scan

PWA para registrar y consultar productos por código de barras, también sin conexión.

## Requisitos

- Node.js 22.18 o posterior
- pnpm 11
- Docker, para la base de datos y para publicar la app

## Primeros pasos

```sh
pnpm install
pnpm db:up
pnpm check
```

Para abrir la app en desarrollo: `pnpm dev`.

Sin la API, la app funciona y avisa de que no pudo sincronizar. Para usarla, la primera vez copia la configuración y crea las tablas:

```sh
cp apps/api/.env.example apps/api/.env
pnpm db:migrate
pnpm dev:api
```

Queda en `http://localhost:3000`; `GET /api/health` responde `{"status":"ok"}` si también funciona la base de datos.

Después de actualizar el código, repite `pnpm db:migrate` por si hay tablas nuevas.

La tasa del dólar es la oficial de DolarApi y la consulta solo la API. Para escribirla a mano en Ajustes, pon `EXCHANGE_RATE_PROVIDER=manual` en `apps/api/.env` y reinicia la API.

| Comando           | Qué hace                                                            |
| ----------------- | ------------------------------------------------------------------- |
| `pnpm dev`        | Abre la web en modo desarrollo                                      |
| `pnpm dev:api`    | Abre la API en modo desarrollo                                      |
| `pnpm db:up`      | Arranca PostgreSQL y espera a que esté listo                        |
| `pnpm db:down`    | Lo detiene sin borrar los datos                                     |
| `pnpm db:migrate` | Aplica las migraciones pendientes                                   |
| `pnpm build`      | Genera la versión de producción                                     |
| `pnpm preview`    | Genera esa versión y la abre en `http://localhost:4173`             |
| `pnpm check`      | Tipos, lint, tests y formato, en paralelo                           |
| `pnpm typecheck`  | Comprueba los tipos                                                 |
| `pnpm lint`       | Revisa el código con ESLint                                         |
| `pnpm test`       | Ejecuta los tests unitarios y de integración; necesita `pnpm db:up` |
| `pnpm test:e2e`   | Prueba la app completa en Chromium y WebKit; necesita `pnpm db:up`  |
| `pnpm format`     | Da formato con Prettier                                             |

La primera vez, `pnpm test:e2e` necesita los navegadores de prueba: `pnpm --filter @product-scan/web exec playwright install chromium webkit`.

## Probar en un teléfono

La cámara solo abre con HTTPS, así que hay un modo de desarrollo con certificado propio:

1. Conecta el teléfono y el computador a la misma red wifi.
2. Ejecuta `pnpm dev:phone` y abre en el teléfono la dirección `https://` que aparece como "Network". Si hay varias, usa la del wifi.
3. El navegador avisará de que el certificado no es de confianza. Es normal: elige continuar.

Si no carga, revisa que el firewall de Windows permita Node.js en redes privadas y prueba a desconectar la VPN, si usas una.

### Probar la app instalada y sin conexión

El modo de desarrollo no guarda la app en el teléfono; hay que usar la versión de producción. Además, los navegadores no instalan una app con un certificado propio, así que cada teléfono necesita otro camino:

- **Android, por USB:** ejecuta `pnpm dev:api` y `pnpm preview`. Activa la depuración USB en el teléfono, abre `chrome://inspect/#devices` en el Chrome del computador, pulsa "Port forwarding" y reenvía el puerto `4173` a `localhost:4173`. En el teléfono, abre `http://localhost:4173`.
- **iPhone:** necesita un certificado válido, así que se prueba con la app ya desplegada.

Para probar el modo avión, espera unos segundos tras la primera carga: la app descarga 1,6 MB para funcionar sin conexión.

Qué revisar: [docs/pruebas-manuales.md](docs/pruebas-manuales.md).

## Publicar la app

La guía completa está en [docs/despliegue.md](docs/despliegue.md). Incluye actualizaciones, respaldos y cómo restaurarlos.

En resumen, en un VPS con Docker y un dominio que apunte a él:

```sh
cp .env.example .env   # y completa DOMAIN, POSTGRES_PASSWORD y APP_ACCESS_KEY
docker compose build
docker compose run --rm migrate
docker compose up -d --wait
```

## Cómo está organizado

- `apps/web`: la app. Guarda todo en el teléfono y sincroniza cuando hay conexión.
- `apps/api`: recibe los cambios de cada teléfono, los reparte a los demás y consulta la tasa del dólar.
- `packages/shared`: el contrato entre ambas y las reglas de dinero y códigos de barras.
- `docs`: [decisiones tomadas](docs/decisiones.md), [despliegue](docs/despliegue.md) y [pruebas manuales](docs/pruebas-manuales.md).

La configuración de desarrollo está en `apps/api/.env.example` y la de producción en `.env.example`.
