# Mis finanzas

App personal de presupuesto (PWA) del dueño de este repositorio. La usa en su celular Android, instalada desde
https://omarcifuentes.github.io/mis-finanzas/ (GitHub Pages, rama `main` de este repo). Sin servidor, sin dependencias,
sin compilación: `index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, `icons/`.

## Antes de empezar

1. **Este repo es público.** Aquí nunca van extractos, copias, montos, nombres de personas ni claves. El contexto
   personal (reglas de plata, decisiones del dueño, cómo está armado el celular) vive en el repo **privado**:
   ```
   gh api repos/OmarCifuentes/mis-finanzas-datos/contents/CONTEXTO.md --jq .content | base64 -d
   ```
   Léelo al empezar una sesión nueva; ahí está todo lo que el dueño no quiere volver a explicar.
2. Responde siempre en **español de Colombia, con tuteo**, también en el razonamiento visible y las notas de avance.
   Sin jerga técnica: el dueño quiere saber qué cambió para él, no cómo.
3. Si lo que pide ya está automatizado o sobra, díselo en una línea antes de construir. Si se te ocurre algo mejor,
   hazlo sin preguntar y cuéntale cómo quedó.

## Cómo está hecha

- **Datos:** `localStorage['misFinanzas.v1']` (objeto `db`: `movimientos`, `ajustes`, `topes`, `reglas`, `avisosDudosos`,
  `reembolsos`, `actualizado`). `dbVacia()`, `cargar()`, `guardar()`.
- **Copia en la nube:** la app sube `db` a `datos.json` del repo privado `mis-finanzas-datos` con un token fino que el dueño
  pega en Ajustes (`localStorage['misFinanzas.sync']`, nunca dentro de los datos). Gana el `actualizado` más nuevo.
  Funciones: `subirNube`, `bajarNube`, `revisarNube`, `adoptar`.
- **Buzón de avisos de Nu:** en el celular, MacroDroid convierte cada notificación de Nu en un issue «Aviso Nu» del repo
  privado (cuerpo `título | texto`). `leerBuzon()` los lee con `entenderAviso()`, anota, y cierra los issues.
  - Formatos reales: «Compra aprobada por $X | Compra en COMERCIO con tu tarjeta débito…», «Enviaste $X | Le enviaste a
    NOM*** APE*** en su cuenta de Nequi…», «Recibiste X en tu cuenta | Te llegó dinero de NOMBRE…»,
    «Te hicimos una devolución por $X | Reversamos esta compra…», «Compra rechazada…», publicidad, y avisos vacíos « | ».
  - Publicidad (`RE_PROMO_NU`) se descarta; solo se anota lo que dice que la plata se movió (`RE_MOVIMIENTO_NU`); lo raro
    va a `avisosDudosos` (tarjeta «Avisos de Nu que no anoté»). Una devolución borra la compra igual (hasta 5 días antes)
    o queda en `reembolsos` y la cancela cuando aparezca. MacroDroid a veces manda el mismo aviso dos veces: se descarta
    el repetido en menos de 3 minutos. Lo que coincide con una regla «ignorar» se pregunta en vez de descartarse.
  - Nombres tapados (`nombreAviso`), comercios legibles (`limpiarComercio`), envíos a cuentas propias = retiro (`esTitular`).
- **Frases:** «26 mil en perros», «16 dólares en Minecraft», «saqué 50 mil», «3.500 de ida y me quedan 3.000»:
  `entenderFrase`, `partirFrase`, `anotarFrase`. «En Nu tengo X» cuadra el saldo (`cuadrarNu`).
- **Dólares:** tasa de mercado en vivo (`actualizarDolar`, guardada en `misFinanzas.dolar`); el cobro real de Nu reemplaza
  el estimado (`parDolar`, `ajustarCobro`).
- **Efectivo:** un retiro es gasto con `retiro: true`; un gasto en efectivo tiene `efectivo: true` y no se vuelve a restar.
  `bolsillo()` y `resumen()` hacen las cuentas.
- **Extracto:** pestaña Extracto, PDF de Nu con pdf.js (CDN) → `leerTexto` → vista previa → `guardarImportados`.
- **Consejos:** `consejos()` (reglas locales) y `textoParaClaude()` para copiar y pegar en un chat.

## Ciclo de un cambio

1. Editar. Para reemplazos grandes, un script Python con cadenas crudas (`r"""…"""`) en la carpeta temporal; nunca
   heredocs de Python con `\b` (se vuelve un retroceso).
2. `node --check app.js`.
3. Probar en el panel del navegador: `preview_start` con el nombre `finanzas` (`.claude/launch.json`, puerto 5173). Antes
   de recargar, borrar el service worker y las cachés (`navigator.serviceWorker.getRegistrations()` → `unregister`,
   `caches.delete`), si no se ve el código viejo. Probar con **datos inventados** en la consola (`db = dbVacia()…`); para
   el buzón, reemplazar `window.fetch` por uno falso que devuelva issues de ejemplo. Nunca copiar los datos reales aquí.
4. Subir la versión de la caché en `sw.js` (`mis-finanzas-vN`) en cada cambio publicado; si no, el celular sigue con lo viejo.
5. Commit en español y `git push` a `main`: GitHub Pages publica en uno o dos minutos.

## Corregir datos del dueño desde el PC

```
gh api repos/OmarCifuentes/mis-finanzas-datos/contents/datos.json --jq .content | base64 -d > datos.json
```
Cambiar el JSON, poner `actualizado = max(Date.now(), anterior + 1)` y hacer PUT con el `sha` actual
(`gh api -X PUT … --input put.json`). Todo en la carpeta temporal, nunca en este repo, y borrar los archivos al terminar.
El celular toma la versión nueva al abrir la app.

## Reglas fijas

- Nunca pedir, leer, imprimir ni escribir el token de GitHub ni la clave de MacroDroid; los pega el dueño.
- Nunca repetir cédula, dirección ni números de cuenta de los extractos. Nunca manejar la app del banco por el dueño.
- No publicar datos personales como artefactos ni en ningún sitio público.
- Todo texto visible en español de Colombia, con tuteo. Sin emojis en la interfaz.
