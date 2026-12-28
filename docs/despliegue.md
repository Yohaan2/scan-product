# Despliegue

Todo corre en un VPS con Docker: la web, la API, PostgreSQL y el certificado HTTPS.

Elige bien el dominio antes de repartir la app. Cada teléfono guarda sus datos por dirección, así que cambiarla después obliga a instalarla de nuevo.

## En el VPS de Tribu Dulce

El Caddy del escáner recibe el tráfico de los dos dominios, `scaner.tribu-dulce.shop` y `tribu-dulce.shop`, y pide y renueva sus certificados. No hace falta certbot. Se usa `docker-compose.prod.yml`, y las reglas de cada dominio están en `deploy/vps.Caddyfile`.

El Nginx de Tribu Dulce queda encendido pero sin puertos, porque su despliegue automático lo arranca en cada push. De eso se encarga `deploy/tribu-dulce.override.yml`.

En estos comandos, el escáner está en `/opt/escaner` y Tribu Dulce en `/ruta/tribu-dulce`. Cambia la segunda por la ruta real.

### 1. Escáner, sin tocar la tienda

```sh
git clone https://github.com/Yohaan2/scan-product.git /opt/escaner
cd /opt/escaner
cat > .env <<EOF
COMPOSE_FILE=docker-compose.prod.yml
RED_TRIBU_DULCE=tribu-dulce_internal
POSTGRES_PASSWORD=$(openssl rand -hex 24)
APP_ACCESS_KEY=$(openssl rand -hex 8)
EOF
chmod 600 .env
docker network ls | grep _internal   # si el nombre es otro, corrígelo en .env
free -h                              # memoria libre para compilar
docker compose build
docker compose pull caddy escaner-db
docker compose run --rm escaner-migrate
docker compose up -d --wait escaner-web
```

Compilar necesita unos 2 GB entre memoria disponible y swap. Si no los hay, crea antes el swap, para que la tienda no se quede sin memoria:

```sh
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
```

### 2. Cambiar Nginx por Caddy

La tienda deja de responder hasta que Caddy obtiene los certificados, normalmente menos de un minuto. Hazlo a una hora tranquila.

```sh
cd /ruta/tribu-dulce
cp /opt/escaner/deploy/tribu-dulce.override.yml docker-compose.override.yml
docker compose up -d --no-deps nginx && (cd /opt/escaner && docker compose up -d caddy)
```

Comprueba los dos dominios:

```sh
curl https://scaner.tribu-dulce.shop/api/health
curl -I https://tribu-dulce.shop
```

Si algo falla, mira `docker compose logs caddy` en `/opt/escaner`. Después, quita del cron la línea de `renew.sh`, si existe.

### Volver a Nginx

```sh
cd /opt/escaner && docker compose stop caddy
cd /ruta/tribu-dulce && rm docker-compose.override.yml && docker compose up -d --no-deps nginx
```

Funciona mientras valga el certificado de certbot, hasta el 25 de enero de 2027. Después habría que renovarlo.

### Uso diario

- **No ejecutes `docker compose down` en `/opt/escaner`**: apaga Caddy y, con él, la tienda. Para detener solo el escáner, usa `docker compose stop escaner-web escaner-api`.
- Para migrar se usa `docker compose run --rm escaner-migrate`, y en los logs los servicios se llaman `escaner-api` y `escaner-web`.
- Tras cambiar `deploy/vps.Caddyfile`, aplica los cambios con `docker compose up -d --force-recreate caddy`.
- `scripts/backup.sh` y `scripts/restore.sh` funcionan igual.

## En un servidor propio

El resto de esta guía usa `compose.yaml`, para un servidor donde solo está el escáner. Las secciones de teléfonos, respaldos y problemas valen para los dos.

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
