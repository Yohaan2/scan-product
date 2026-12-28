# Pruebas manuales

Lo que las pruebas automáticas no pueden comprobar. Repite cada lista en **Chrome de Android** y en **Safari de iPhone**. Para abrir la app en el teléfono, sigue "Probar en un teléfono" en el [README](../README.md).

## Fase 3: escáner

### Lectura

- [ ] La primera vez pide permiso y, al aceptarlo, se ve la cámara trasera.
- [ ] Un producto con EAN-13 se lee en uno o dos segundos y abre el registro con el código puesto.
- [ ] Tras guardarlo, escanearlo de nuevo abre su ficha sin tocar nada.
- [ ] El código leído coincide con el número impreso. Un UPC-A, de 12 dígitos, aparece con un cero delante.
- [ ] Se leen un EAN-8 y un UPC-E, los códigos cortos de envases pequeños, si tienes alguno.
- [ ] Un código en una superficie curva o brillante se lee, aunque tarde un poco más.
- [ ] En Android, el teléfono vibra al leer. En iPhone no vibra: Safari no lo permite.

### Cámara

- [ ] La imagen enfoca sola al acercar y alejar el producto.
- [ ] La linterna aparece si el teléfono la ofrece al navegador, y enciende y apaga.
- [ ] Al cambiar a otra app se apaga el indicador de cámara; al volver, la cámara se recupera.
- [ ] Al bloquear y desbloquear el teléfono, la cámara se recupera.
- [ ] Al ir a Productos o Ajustes se apaga el indicador de cámara.

### Problemas

- [ ] Con el permiso denegado aparece un aviso claro y se puede escribir el código.
- [ ] Tras activar el permiso en los ajustes, "Reintentar" abre la cámara.

### Formulario

- [ ] "Escanear" dentro del registro rellena el código y conserva lo ya escrito.
- [ ] "Guardar y escanear otro" vuelve a la cámara, lista para el siguiente producto.
- [ ] Los campos no provocan zoom en iPhone y el teclado de precio es numérico.

## Fase 5: sincronización

Con `pnpm db:up`, `pnpm dev:api` y `pnpm dev:phone` en marcha, y dos teléfonos:

- [ ] Un producto registrado en uno aparece en el otro en un minuto, o al pulsar "Sincronizar ahora".
- [ ] En modo avión, registrar un producto muestra "Sin conexión, 1 por subir".
- [ ] Al quitar el modo avión cambia solo a "Al día", sin tocar nada.
- [ ] Al volver a la app después de un rato se actualiza sola.

## Fase 6: tasa del dólar

Con la API en marcha y conexión a internet:

- [ ] La ficha muestra el precio en dólares y "Tasa del" con la fecha de hoy o la última publicada.
- [ ] La tasa de Ajustes coincide con la oficial del día.
- [ ] En modo avión, la ficha sigue mostrando los dólares con la última tasa y su fecha.
- [ ] Al día siguiente, tras sincronizar, cambia la fecha. Conviene mirarlo también un fin de semana.

## Fase 7: app instalada

Cómo abrirla: "Probar la app instalada y sin conexión" en el [README](../README.md).

### Instalación

- [ ] Android: en Ajustes aparece "Instalar en este dispositivo", y la app queda en la pantalla de inicio con su ícono.
- [ ] iPhone: los pasos de Ajustes coinciden con lo que muestra Safari.
- [ ] iPhone: la app instalada baja los productos al abrirla con internet y, si hay clave, la pide una vez.
- [ ] Se abre a pantalla completa, sin barra del navegador, y nada queda bajo la cámara frontal ni la barra inferior.
- [ ] La tarjeta de instalar no aparece dentro de la app instalada.

### En modo avión, con la app instalada y cerrada del todo

- [ ] Abre.
- [ ] Escanea un producto existente y muestra su ficha.
- [ ] Registra, edita y elimina.
- [ ] Al quitar el modo avión, los cambios se suben solos.

### Uso

- [ ] La ficha aparece al instante después de escanear.
- [ ] En iPhone, la cámara funciona dentro de la app instalada. Puede volver a pedir permiso cada vez que se abre.
- [ ] El número del código no aparece como un enlace de teléfono en iPhone.
- [ ] Al publicar una versión nueva aparece "Hay una versión nueva", y "Actualizar" la abre sin perder datos.

## Fase 8: app publicada

Después de seguir [despliegue.md](despliegue.md), con el dominio real:

- [ ] `https://<dominio>/api/health` responde `{"status":"ok"}`, sin avisos de certificado.
- [ ] Un teléfono nuevo pide la clave una vez y baja los productos.
- [ ] Dos teléfonos en redes distintas, uno por wifi y otro con datos móviles, comparten un producto nuevo.
- [ ] Repite aquí, en Android y en iPhone, las listas de las fases 3 y 7.
- [ ] `scripts/backup.sh` crea un archivo en `backups/`, y la tarea de cada noche también.
- [ ] Desde otro equipo, el puerto 5432 del servidor no responde.
