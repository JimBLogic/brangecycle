# BrangeCycle — integridad prospectiva de ediciones (candidata R92)

[English](PROSPECTIVE_INTEGRITY_R92.md)

**Estado:** prototipo de investigación aislado; no es una publicación ni una migración automática. Base: GitHub main `ed36143d3172fd1b12329f261d1aa9b1779458ed` / Sites v91 publicada. Codex informó de un contrato local `74a8738` que no estaba disponible en el repositorio remoto; esta es una continuación independiente, no una copia de ese commit ni una afirmación de haber repetido sus 1.260 aserciones de navegador y 16 controles de D1.

## Qué cambia y por qué

R91 verifica la referencia única a la edición nativa y la coherencia de los relojes. No autentica el contenido guardado: dos filas pueden tener las mismas horas sin contener los mismos bytes. La propuesta liga un recibo a la fila original, sin acreditar retrospectivamente los recibos R91 ni modificar puntuaciones, series, pesos, histórico o planificación.

```mermaid
flowchart TD
  A[Consulta nueva a proveedores] --> B[Fila exacta guardada]
  B --> C[Huella SHA-256 versionada]
  C --> D[Recibo transaccional]
  D --> E{Leer la fila exacta}
  E -->|Coinciden recibo y relojes| F[Edición almacenada ligada al contenido]
  E -->|No coincide o se desconoce| G[No acreditar]
  H[Recibo anterior a activación] --> I[Solo evidencia temporal]
  I -->|Edición con marca prospectiva| G
```

| Evidencia | Qué acredita | Qué no acredita |
|---|---|---|
| Temporal histórica | Referencia única y relojes válidos | Integridad exacta del contenido |
| Prospectiva ligada al contenido | Coinciden ocho campos originales y el recibo | Autenticidad independiente del proveedor o corrección del modelo económico |
| No verificada | Evidencia ausente, inválida, ilegible o incompleta | Puntuación cero, señal negativa o petición de recopilar |
| Vista derivada/recuperada | Transformación de entradas documentadas | Identidad con la fila original cuyo contenido tiene huella |

## Contrato de contenido exacto

El dominio versionado y la tupla en orden fijo incluyen identificador nativo, relojes UTC de solicitud y creación, modo, régimen y textos JSON originales de puntuaciones, métricas y procedencia. No analizar y serializar otra vez esos textos antes de calcular la huella. SHA-256 es una huella de integridad, no una firma. Limitar tamaño, validar texto y rechazar Unicode malformado y relojes no canónicos. No exportar las series originales privadas como parte de una prueba pública.

Al publicar, guardar y releer la fila exacta. En una comprobación sin cambios, mantener su anclaje existente: no emitir otra huella para la misma edición marcada. Tras la activación explícita de la vía prospectiva, los intentos exitosos nuevos requieren prueba; una prueba ausente, inválida o en reserva no permite volver silenciosamente a un recibo temporal. Los recibos anteriores conservan la etiqueta de evidencia temporal.

## Requisitos transaccionales y de lectura

- Recibo final, estado exitoso del intento y liberación de la reserva requieren una única transacción con guardas. Actualizar cero filas no es éxito. Comprobar las precondiciones dentro de la misma transacción; no solo en el código de aplicación. La fila o el recibo anterior no pueden cambiar entre verificación y confirmación.
- Sin relleno retrospectivo ni reversión de esquema tras la primera reserva/activación sin una migración revisada por separado. El prototipo queda fuera del directorio automático de Drizzle.
- Los lectores públicos deben compartir la identidad exacta capturada: calendario, frescura, edición actual, recuperación y salud, también Portada/Monitor y comparaciones/exportaciones. Un recibo histórico anterior no puede acreditar una edición marcada. Consulta acotada sin completitud acreditada devuelve no verificado.
- La recuperación puede añadir observaciones anteriores; un recibo de una fila no acredita la vista combinada. Etiquetar como derivada o no acreditar contenido.
- Sin cambios significa comprobar más tarde la misma edición almacenada, no publicar una observación nueva. La frescura conserva la regla de 36 horas, independiente de la coherencia de la huella.

## Puertas de promoción

Antes de activar: vectores deterministas del contrato; transacciones en SQLite y workerd/D1 local; controles positivos de publicación y sin cambios; rechazo seguro de evidencia ausente/incoherente; regresión de decimales y fórmulas/histórico; coherencia de rutas/SSR EN/ES y en móvil; ninguna ingesta en producción durante QA; verificación de despliegue y retención de recursos; aprobación separada para migrar D1 alojado y desplegar. Un cierre natural posterior aportará evidencia real; las pruebas locales por sí solas no bastan.

Referencia local: [límite de prueba R91](../sites-current/lib/durable-refresh-proof.ts) · [pruebas de coherencia histórica](../sites-current/tests/legacy-receipt-consistency.test.mjs). Semántica de transacciones: [documentación Cloudflare D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch).

## Límite del relevo

Este prototipo no activa el nuevo esquema, sustituye la vía de pruebas v91 desplegada ni acredita el contenido nativo previo. Comparar con el árbol original de Codex cuando esté accesible y fusionar la mejor implementación protegida solo tras las pruebas independientes y la revisión versionada del esquema.

## Resultados locales — 2 de enero de 2027

| Control | Resultado |
|---|---:|
| Base R91 intacta (Node) | 526/526 |
| Batería Node candidata | 553/553 (27 nuevas: 12 React SSR + 15 de proyección) |
| Contrato estricto de lectura (Node/SQLite aparte) | 14/14 |
| Transacción de escritura (SQLite Python) | 34/34 |
| Workerd/D1 local (batch y lector/proyección reales) | 15/15 |
| Contrato SHA-256 entre entornos | Coinciden 120 casos válidos + 10 inválidos |
| Geometría de navegador móvil, rutas reales y D1 alojado | NO COMPROBADO |

La primera ejecución D1 falló sus controles positivos por **profundidad máxima de expresión 100**. No contamos como éxito un caso negativo que pasaba porque su consulta no podía ejecutarse. Equilibramos los subárboles AND conservando cada condición; la ejecución final en D1 local exige una reversión por restricción y compara todo el estado de la base ficticia tras cada rechazo. Máximo de parámetros por sentencia SQL: 66. Las pruebas D1 incluyen primera comprobación prospectiva de una fila histórica, dos transacciones competidoras, cambio del recibo anterior, simulación de actualización de cero filas y lectura/proyección exacta. Sin consultas a proveedores ni escrituras en producción.

El seguimiento captura relojes del intento, fila exacta y marcas de recibo/activación en **una sentencia SQL acotada por intento**, vuelve a comprobar la lista de intentos, rechaza filas repetidas incoherentes y conserva por separado el número de recibos históricos temporales sin permitir que acrediten una edición marcada. Un intento manual posterior anula la precondición simulada de recuperación. No es una lectura única de toda la base ni una autorización real de recuperación. El umbral de 1,9 MB UTF-8 por fila deja margen frente al límite D1 de 2.000.000 bytes; el umbral acumulado de 8 MB limita el procesamiento admitido (una fila adicional rechazada ya puede haberse leído, por lo que no es un límite de tráfico). Ver [límites de D1](https://developers.cloudflare.com/d1/platform/limits/). El recibo original puede seguir acreditando los bytes capturados anteriormente; hace falta una captura nueva para una afirmación presente.

El prototipo también rechaza claves JSON duplicadas tras decodificar, Unicode inválido escapado y números decodificados no finitos antes de sellar. La geometría del navegador no pudo comprobarse aquí: no estaba disponible el binario Chromium y la descarga oficial de Playwright devolvió HTTP 403. Pasaron React SSR y los controles de accesibilidad en código, no QA móvil físico ni en producción.

**Integración pendiente:** integrar la captura atómica por intento y establecer una lectura globalmente consistente de D1 para todo el calendario; afinar los límites de coste alojado; conectar escritura y reserva al flujo real con esquema aprobado aparte; distinguir evidencia temporal histórica de elegibilidad actual ligada al contenido; comprobar la fila nativa antes de cualquier reconstrucción; comparar esta candidata independiente con los archivos locales originales de Codex cuando estén accesibles. Se comprobaron los cuatro estados proyectados en el adaptador aislado, no sus rutas reales de Portada/Monitor/salud/recuperación.

Reproducir desde la raíz del repositorio:

```sh
node --test research/prospective-integrity/reader/tests/prospective-snapshot-proof.test.mjs
(cd research/prospective-integrity/writer && python3 -B -m unittest -v)
node research/prospective-integrity/cross-language.mjs
(cd sites-current && npm run install:ci && npm test && npm run typecheck)
(cd sites-current && node research/prospective-integrity/d1-workerd.mjs)
```

El ensayo D1 usa Wrangler/Miniflare/esbuild fijados en el repositorio y un Worker desechable; todos los datos son ficticios. `zoneinfo` de la biblioteca estándar de Python requiere la base de husos horarios Europe/Madrid (en Windows, instalar el paquete estándar `tzdata` si falta). Utilizar WSL/Debian para el instalador fijado de dependencias de Sites. Ver [evidencia de validación](../verification/r92-prospective-research-2027-01-02.json).
