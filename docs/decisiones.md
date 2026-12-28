# Decisiones

Lo que la especificación dejaba abierto y cómo se resolvió.

## Fase 1

### Herramientas

- **TypeScript 6.0.3, no 7.** `typescript-eslint` solo admite versiones anteriores a la 6.1. Se podrá subir cuando lo soporte.
- **pnpm 11.20.0**, fijado en `packageManager`. Es la versión ya instalada en el equipo de desarrollo; la 12 no aporta nada necesario aquí.
- **Solo se instalan versiones con más de 24 horas publicadas** (`minimumReleaseAgeStrict`), para no recibir un paquete comprometido recién subido. Por eso `typescript-eslint` quedó en 8.77.
- **`packages/shared` se consume como código fuente**, sin paso de compilación propio.
- **Prettier** da el formato y ESLint revisa el código con reglas basadas en tipos.

### Códigos de barras

- **Un código de 12 dígitos con verificador válido siempre pasa a 13**, aunque se haya leído como Code 128. La API normaliza sin conocer el formato, así que el resultado no puede depender de él; de lo contrario, el teléfono y el servidor guardarían códigos distintos.
- **Un UPC-E de 8 dígitos escrito a mano no se expande**, porque sin el formato no se distingue con certeza de un EAN-8. Lo habitual es que aparezca la advertencia de dígito verificador. Hay que escanearlo o escribir el UPC-A completo.
- **Se quitan todos los espacios**, también los interiores y también en Code 128.
- **Máximo de 80 caracteres** por código.

### Dinero

- **Los céntimos viajan como enteros de JavaScript**, con un máximo de 15 dígitos (Bs. 9.999.999.999.999,99), que siempre caben sin perder precisión.
- **La tasa viaja como texto decimal** y la conversión usa enteros `BigInt`, con redondeo del medio céntimo hacia arriba.
- **Los dólares se muestran como `$ 34,26`**, con los mismos separadores que los bolívares.

### Contrato de la API

- **Fechas siempre en UTC con milisegundos** (`2026-12-28T12:00:00.000Z`), para poder compararlas como texto.
- **`version` vale 0** hasta que el servidor asigna la primera.
- **Hasta 200 cambios por petición de sincronización.** Si hay más pendientes, el cliente envía varios lotes.
- **Una descripción vacía se guarda como `null`.**
- **No se acepta el carácter NUL** en los textos: PostgreSQL lo rechaza y un solo producto así bloquearía la sincronización.

## Fase 2

### Herramientas

- **React Router 7, no 8.** La 8 exige Node 22.22 o posterior y el equipo de desarrollo tiene 22.20. Lo que se usa aquí es igual en ambas.
- **Sin `jsdom` ni Testing Library.** La capa de datos se prueba con Vitest y un IndexedDB simulado; la interfaz, con Playwright en Chromium y WebKit, que se parecen más a los teléfonos reales.
- **ESLint impide que un componente importe Dexie o use `fetch`.** Solo pueden hacerlo los hooks y los repositorios.

### Productos

- **Un código repetido no se guarda** en el mismo teléfono: se avisa y se enlaza al producto que ya lo tiene.
- **Una edición siempre queda con fecha posterior a la versión que modificó**, aunque el reloj del teléfono esté atrasado. Si no, al sincronizar se perdería.
- **Eliminar solo marca el producto como borrado**, para que la eliminación llegue a los demás teléfonos.
- **El precio vacío no equivale a cero.** Si se olvida, el formulario lo pide; para guardar cero hay que escribirlo.
- **La forma de venta se puede elegir en cualquier producto**, tenga código o no.

### Pantallas

- **La búsqueda y el filtro se guardan en la URL**, para encontrar la misma lista al volver de una ficha.
- **"Escribir código" abre el teclado numérico.** Un Code 128 con letras se busca desde la lista de productos.

## Fase 3

### Escáner

- **Los fotogramas sin código no cuentan.** Se acepta con dos lecturas iguales seguidas, aunque entre ellas haya imágenes borrosas; una lectura distinta reinicia la cuenta.
- **Con varios códigos a la vista gana el más cercano al centro**, que es donde está el marco guía.
- **El detector nativo se usa si reconoce EAN-13.** Se le piden solo los formatos que admite.
- **Si el lector falla 15 veces seguidas**, se apaga la cámara y se ofrece escribir el código.
- **Al escribir el código la cámara se apaga**, para ahorrar batería.
- **Desde el formulario se escanea sin salir de él**, y no se pierde lo escrito.

### Pruebas

- **Las pruebas automáticas usan el lector real** sobre un código de barras dibujado en un vídeo simulado, sin cámara.
- **Las pruebas con vídeo solo corren en Chromium.** El WebKit de Playwright para Windows no incluye cámara. En él se comprobó que el lector decodifica imágenes, pero Safari hay que probarlo en un iPhone.

## Fase 4

### Herramientas

- **PostgreSQL 18 en Docker, en el puerto 54329**, solo accesible desde el propio equipo. Se evita el 5432 porque suele estar ocupado por otros proyectos.
- **Drizzle 0.45**, la última estable; la 1.0 todavía es candidata.
- **Los tests de integración usan otra base de datos**, `product_scan_test`, que se crea sola. Nunca tocan la de desarrollo.
- **En desarrollo, Node ejecuta TypeScript directamente.** Para producción, Vite genera `dist/` con el código de `packages/shared` incluido.

### Sincronización

- **Reenviar un cambio ya guardado responde lo mismo y no crea otra versión**, incluso si el reloj del teléfono está adelantado. En ese caso la fecha limitada cambia en cada intento, así que se compara el contenido.
- **Los cambios de una petición se aplican del más antiguo al más reciente**, no en el orden en que llegan. Así, borrar un producto y registrar otro con el mismo código funciona en una sola sincronización.
- **Una edición más reciente que un borrado recupera el producto.** Es la misma regla de siempre: gana el último cambio.
- **Un producto creado y borrado sin conexión también se envía** y queda en el servidor como borrado.

### Seguridad

- **`APP_ACCESS_KEY` necesita al menos 12 caracteres**, sin espacios ni acentos, porque viaja en una cabecera HTTP.
- **300 peticiones por minuto y dirección IP**, configurable. Los teléfonos de un mismo wifi comparten ese límite.
- **Los logs no guardan cabeceras**, para que la clave no aparezca en ellos.

## Fase 5

### Sincronización en el teléfono

- **Un solo temporizador decide el próximo intento**: 3 segundos tras guardar, 1 minuto si todo va bien y, si falla, 5, 10, 20… hasta 5 minutos. Volver a la app, recuperar la conexión o pulsar "Sincronizar ahora" lo intenta de inmediato.
- **En segundo plano no se sincroniza.** Lo pendiente se sube al volver a abrir la app.
- **Con la app abierta en dos pestañas, solo sincroniza una.**
- **Con una clave incorrecta se reintenta cada 5 minutos**, no antes, y de inmediato al guardar otra.
- **Si el servidor fusiona un producto y cambia su `id`, el anterior sigue funcionando.** Así, una ficha o un formulario que estuviera abierto no se pierde.
- **Un producto en conflicto conserva lo que se escribió**, solo en ese teléfono, hasta corregir el código. Mientras tanto, escanear ese código abre el producto que lo tiene de verdad.

### Indicador de estado

- **"Sincronizando" solo aparece si hay algo que subir o falta el primer catálogo.** La revisión de cada minuto no lo muestra, para que no parpadee.
- **Al tocarlo se abre Ajustes**, donde están los detalles y los códigos por corregir.

### Pruebas

- **Las pruebas E2E de sincronización usan la API y PostgreSQL reales**, con una base propia (`product_scan_e2e`) que se vacía al empezar.

## Fase 6

### Origen de la tasa

- **Se usa la tasa oficial de [DolarApi](https://ve.dolarapi.com/v1/dolares/oficial)**, el campo `promedio`. No necesita clave. La dirección y el formato de la respuesta están solo en `http-rate-provider.ts`.
- **`EXCHANGE_RATE_PROVIDER` vale `http` si no se indica**, porque la API ya está definida. Con `manual`, la tasa se escribe en Ajustes.
- **Una respuesta dudosa se descarta**: otra moneda, otra fuente, sin tasa, tasa de cero o sin fecha. Se sigue usando la última conocida.
- **Si DolarApi falla, se reintenta como mucho una vez por minuto**, con 5 segundos de espera máxima. Así los teléfonos no se quedan esperando en cada sincronización.
- **Al pasar de `manual` a `http` la tasa se renueva enseguida**, sin esperar 6 horas. Al revés, se conserva la última hasta escribir otra.
- **Cada tasa obtenida añade una fila** a `exchange_rates`, unas cuatro al día. Solo se usa la última.

### En el teléfono

- **La tasa llega con la sincronización.** Si solo falla la tasa, los productos se sincronizan igual y el indicador no muestra error: la fecha de la tasa ya avisa.
- **Los dólares aparecen solo en la ficha**, no en la lista.
- **La antigüedad se cuenta desde la fecha de la tasa**, no desde que se descargó. Si la tasa oficial no cambia en fin de semana o feriado, se verá resaltada aunque siga vigente.
- **La fecha se muestra siempre en hora de Venezuela.**
- **La tasa manual solo se guarda con conexión**, para que sea la misma en todos los teléfonos.
- **`1.104` se rechaza al escribir la tasa**, porque puede ser mil ciento cuatro o uno con decimales. Se aceptan `1104`, `1.104,41`, `949,22` y `949.22`.

## Fase 7

### Sin conexión

- **La primera visita guarda toda la app, 1,6 MB**, incluido el lector de códigos aunque no se haya abierto la cámara. Empieza cuando la primera pantalla ya cargó, para no frenarla.
- **Las respuestas de `/api` nunca se guardan ahí.** Los productos y la tasa están en IndexedDB.
- **En desarrollo no hay service worker**, porque serviría archivos viejos.

### Versiones nuevas

- **`vite-plugin-pwa` genera el service worker, pero el registro es propio** (`app-update.ts`). El cliente del plugin recarga todas las pestañas abiertas, también una a mitad de un registro, y no recarga si la app seguía abierta desde la primera visita.
- **El aviso se esconde en Registrar y Editar** y aparece al salir. Nada se recarga sin pulsar "Actualizar".
- **Se busca una versión nueva al abrir la app, al volver a ella y cada hora.**

### Instalación

- **La invitación a instalar está en Productos** y se puede quitar con "Ahora no". Las instrucciones quedan siempre en Ajustes, hasta instalarla.
- **En iPhone la app instalada no comparte datos con Safari.** Empieza vacía, baja los productos y pide otra vez la clave. Por eso se avisa si hay cambios por subir antes de instalarla.
- **Si Android no ofrece el botón**, se explica cómo hacerlo desde el menú del navegador.
- **Los íconos PNG salen de `public/icon.svg`** con `pnpm --filter @product-scan/web icons`, y se guardan en el repositorio.

### Rendimiento

- **JavaScript inicial: 164 KB gzip**, sin contar el lector. Una prueba falla si llega a 200.
- **La ficha se ve en 50 ms de mediana y 95 ms como máximo** desde que se acepta el código. Se midió 20 veces en Chromium con 100 productos y el procesador limitado a una cuarta parte. Falta comprobarlo en un teléfono real.

### Pruebas

- **Las demás pruebas E2E bloquean el service worker**, porque impediría simular las respuestas del servidor.

## Fase 8

### Contenedores

- **Solo se despliega en un VPS.** La opción de Vercel se descartó. La web sigue llamando a la ruta relativa `/api`, así que podría añadirse sin tocar el código.
- **Caddy sirve la web y pasa `/api` a la API**, en lugar del Nginx de la especificación. En un servidor propio, otro Caddy pide y renueva el certificado HTTPS.
- **En el VPS de Tribu Dulce, el Caddy del escáner recibe los dos dominios** y maneja sus certificados, sin certbot. Repite las reglas que tenía el Nginx de la tienda, que queda encendido sin puertos porque su despliegue automático lo arranca siempre.
- **Solo Caddy se abre a internet.** La web se publica en `127.0.0.1`, para quien use su propio proxy, y la API y PostgreSQL en ningún puerto.
- **La API y la web corren sin privilegios.** Las imágenes no llevan herramientas de compilación ni código fuente.
- **Las migraciones son un servicio aparte** que solo se ejecuta al pedirlo.
- **Los logs de cada contenedor se limitan a 30 MB**, para no llenar el disco.

### Red

- **La API confía en dos proxies**, el que maneja HTTPS y el de la imagen web, para saber la IP de cada teléfono. Una IP inventada en la cabecera no sirve para saltarse el límite de peticiones.

### Respaldos

- **Al restaurar, todos los productos reciben una versión nueva**, basada en la hora en milisegundos. Así siempre supera a la última que vio cualquier teléfono, aunque se haya perdido la base de datos anterior.
- **La restauración es todo o nada** y hace antes un respaldo de lo que haya.
- **Se guardan 30 días** en el propio servidor. Copiarlos fuera es una tarea manual, documentada.
