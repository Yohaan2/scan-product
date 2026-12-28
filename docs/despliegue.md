# Despliegue

Todo corre en un VPS con Docker: la web, la API, PostgreSQL y el certificado HTTPS.

Elige bien el dominio antes de repartir la app. Cada teléfono guarda sus datos por dirección, así que cambiarla después obliga a instalarla de nuevo.

## 1. Preparar el VPS

Necesitas:

- Un servidor Linux con Docker Engine y Docker Compose 2.24 o posterior. Mejor con 2 GB de memoria o más, porque la app se compila ahí mismo.
- Un dominio con un registro `A` hacia la IP del servidor.
- Los puertos 80 y 443 abiertos. Ningún otro, aparte del SSH.

Copia el proyecto al servidor, por ejemplo con `git clone`, y crea la configuración:

```sh
cp .env.example .env
chmod 600 .env
```

En `.env`:

1. Pon tu dominio en `DOMAIN`.
2. Genera `POSTGRES_PASSWORD` con `openssl rand -hex 24`.
3. Genera `APP_ACCESS_KEY` con `openssl rand -hex 8`. Es la clave que se escribe una vez en cada teléfono.

PostgreSQL fija su contraseña al crear los datos. Cambiarla después en `.env` no basta: también hay que cambiarla en la base de datos.

## 2. Arrancar

```sh
docker compose build
docker compose run --rm migrate
docker compose up -d --wait
```

La primera compilación tarda varios minutos. Las migraciones son un paso aparte a propósito: la API nunca cambia las tablas al arrancar.

Comprueba que responde, con tu dominio:

```sh
curl https://tienda.example.com/api/health
```

Debe devolver `{"status":"ok"}`. El certificado HTTPS se pide solo la primera vez y puede tardar un minuto. Si no llega, mira `docker compose logs https`: casi siempre es el dominio, que aún no apunta al servidor, o el puerto 80 cerrado.

Ya puedes abrir el dominio en el teléfono.

### Si el servidor ya tiene su propio proxy

Si otro programa ocupa los puertos 80 y 443, deja `COMPOSE_PROFILES` vacío y haz que ese proxy envíe el dominio a `127.0.0.1:8080`. Debe añadir la cabecera `X-Forwarded-For`.

## 3. Preparar cada teléfono

1. Abre la dirección de la app.
2. Instálala **antes de usarla**, con los pasos de Ajustes. En iPhone, la app instalada no comparte datos con Safari.
3. Ábrela desde su ícono, con internet, y escribe la clave de acceso.
4. Espera a ver "Al día".

Después, repasa [las pruebas manuales](pruebas-manuales.md), sobre todo la cámara y el modo avión.

## Actualizar

```sh
git pull
docker compose build
scripts/backup.sh
docker compose run --rm migrate
docker compose up -d --wait
```

La API se detiene unos segundos; los teléfonos siguen funcionando y sincronizan después. En los teléfonos aparece "Hay una versión nueva".

## Respaldos

`scripts/backup.sh` guarda una copia en `backups/`, comprueba que se puede leer y borra las de más de 30 días. Para hacerlo cada noche a las 3, abre `crontab -e` y añade, con la ruta real:

```
0 3 * * * /ruta/a/product-scan/scripts/backup.sh >>/var/log/product-scan-backup.log 2>&1
```

El usuario de esa tarea debe poder usar Docker y escribir en ese archivo.

**Guarda copias fuera del servidor.** Si se pierde el disco, se pierden también las de `backups/`. Desde otro equipo:

```sh
scp 'usuario@servidor:/ruta/a/product-scan/backups/*.dump' .
```

Guarda también el archivo `.env` en un lugar seguro.

### Restaurar

```sh
scripts/restore.sh backups/product-scan-20261228-030000.dump
```

Primero respalda lo que haya, luego reemplaza todo y aplica las migraciones pendientes. Si algo falla a mitad, la base de datos queda como estaba. La API se queda detenida en ese caso; vuelve a arrancarla con `docker compose up -d --wait`.

En un servidor nuevo, sigue los pasos 1 y 2, copia el respaldo y ejecuta lo mismo.

Qué pasa con los teléfonos al restaurar:

- Los productos que están en el respaldo vuelven a como estaban en él, en todos los teléfonos.
- Lo que un teléfono tenía por subir no se pierde: se sube al sincronizar.
- Un producto registrado y sincronizado **después** del respaldo ya no está en el servidor, pero sigue en los teléfonos que lo tenían. Para recuperarlo, ábrelo en uno de ellos, pulsa "Editar" y luego "Guardar".

## Si algo falla

| Síntoma                                    | Qué revisar                                                                                                      |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| "No se pudo sincronizar"                   | `docker compose logs api`. Si dice que una tabla no existe, falta `docker compose run --rm migrate`              |
| "Falta la clave de acceso"                 | La clave del teléfono no coincide con `APP_ACCESS_KEY`. Tras cambiarla en `.env`, ejecuta `docker compose up -d` |
| "Sin conexión", aunque hay internet        | `docker compose ps`: todos deben estar `healthy` o `running`                                                     |
| La cámara no abre                          | La dirección debe empezar por `https://`                                                                         |
| La tasa no cambia                          | `docker compose logs api \| grep rate`. El servidor necesita salida a internet                                   |
| "Demasiadas peticiones" en los logs, o 429 | Sube `RATE_LIMIT_PER_MINUTE` en `.env`                                                                           |
