# R95 — revisión para publicar la integridad prospectiva

[English](RELEASE_REVIEW_R95.md)

**Decisión: NO PREPARADO PARA ACTIVACIÓN EN PRODUCCIÓN.** La candidata consolidada parte de v91 y [R92](PROSPECTIVE_INTEGRITY_R92.es.md), [R93](SCALABLE_INTEGRITY_R93.es.md) y [R94](REAL_SURFACES_R94.es.md). Son contratos de investigación, no una implementación productiva ni evidencia de integridad real. El servicio público v91 y su cierre diario natural permanecen intactos. SHA-256 describe los bytes almacenados, no constituye una firma ni prueba autenticidad del proveedor o acierto de una inversión.

## Controles de publicación

| Control | Evidencia exigida | Condición de parada |
|---|---|---|
| G0 Preparación | Fijar main y candidata, manifiesto de fuentes, reconciliar el entorno original de Codex cuando esté disponible, ensayo de copia y restauración | Diferencia inexplicada o evidencia ausente |
| G1 Cualificación local | 10 etapas existentes y ejecutor de integridad separado; recorridos móviles EN/ES; inventario de activos anteriores | Prueba fallida, función inaccesible, derechos o cambio de datos inesperado |
| G2 Ensayo aislado | Autorización explícita de D1 alojado separado; filas sintéticas/saneadas, esquema aditivo, límites representativos medidos y restauración | Escritura inesperada, recursos sin acotar o esquema parcial |
| G3 Escritor compatible con producción | Nueva integración revisada que vincule atómicamente intento, recibo y bloqueo de escritura; conservar el anclaje en comprobaciones sin cambios | Recibo ausente o ambiguo, actualización de cero filas, bloqueo inválido o recuperación no autorizada |
| G4 Promoción | Autorizaciones separadas para código, esquema y activación; publicar inicialmente desactivado; conservar activos exactos; observar siguiente cierre natural de Madrid | Cierre ausente, cambio de estado, fórmula/derechos alterados, evidencia ausente o pestaña antigua inaccesible |
| G5 Recuperación | Lectura de evidencia conservada y recuperación compatible; sin resellados ni degradación a solo fechas | Estado exacto desconocido: detener y corregir hacia delante |

**No activar `BRANGE_R94_MODE=local-read-only` en producción.** Este modo impide deliberadamente la recogida de datos y las mutaciones de recuperación; no equivale a integrar el escritor definitivo. El escritor de recibos sigue siendo un prototipo aislado. R95 no incluye cambios de horarios, peticiones a proveedores ni mutación de la base productiva.

## Ensayo local

Desde la raíz del repositorio, instalar herramientas y dependencias fijadas según las instrucciones existentes para Linux/WSL. Después:

```sh
(cd sites-current && npm run release:check)
node research/prospective-integrity/run-r95-gates.mjs
```

El segundo ejecutor verifica lector estricto, escritor SQLite, vectores de huellas entre lenguajes y pruebas locales Miniflare/workerd D1 de escritura, escalabilidad y superficies HTTP reales. No admite seleccionar una base ni desplegar. Un resultado verde local no acredita D1 alojado, continuidad real del navegador, dispositivo físico ni preparación para producción.

## Reversión condicionada, no destructiva

Antes de la activación o cualquier reserva/recibo prospectivo: puede ser posible volver, con autorización, a la última aplicación compatible tras ensayar una restauración verificada, conservando los datos. Tras cualquier reserva, recibo o activación, nunca borrar pruebas, regenerar recibos históricos ni volver a un lector v91 como si certificase contenidos marcados. Pausar la vía prospectiva mediante mantenimiento autorizado por separado, conservar evidencias y recuperar código compatible que rechace la verificación ante dudas, o corregir hacia delante. Reanudar solo tras lectura y revisión independiente. Las observaciones históricas temporales seguirán siendo temporales.

## Continuidad en el navegador

Registrar las URL y los bytes exactos de los activos del despliegue actual *antes* de cualquier promoción posterior. Reconstruir bajo la misma URL no basta. Verificar una pestaña recién abierta y otra realmente abierta antes del cambio, con al menos una función de carga diferida aún sin abrir. Probar idioma, Monitor, Comparación/simulador, consola, estado HTTP y MIME. Si no puede conservarse un activo antiguo, exigir una actualización/caducidad explícita, probada; no servir nuevos bytes bajo una ruta antigua. Referencia: [Next.js y diferencias de versión](https://nextjs.org/docs/app/guides/self-hosting#version-skew).

### Referencia registrada, 2 de enero de 2027

Repetición independiente de GET públicos de solo lectura: 12/12 rutas EN/ES y 40/40 recursos JS/CSS actuales registrados devolvieron HTTP 200, MIME esperado y SHA-256 idéntico al registro anterior. El [manifiesto congelado](../verification/r95-v91-static-inventory-2027-01-02.json) es la referencia de la **próxima** comparación, no prueba de un cambio de versión. Las ocho rutas ausentes en la transición anterior v90→v91 se conservan aparte. No había ejecutable de navegador local; no se ensayó la pestaña mantenida. El comparador sin red rechaza recursos no capturados, errores HTTP, MIME, longitud, huella y manifiestos inválidos o duplicados:

```sh
node --test research/prospective-integrity/asset-retention.test.mjs
node research/prospective-integrity/asset-retention.mjs verification/r95-v91-static-inventory-2027-01-02.json AFTER_CAPTURE.json
```

Una comparación satisfactoria solo cubre los activos capturados, no la exhaustividad de carga diferida ni el funcionamiento de pestañas antiguas.

### Nuevo ensayo de migración

16 pruebas SQLite y 16 escenarios D1 locales reales (26 grupos comprobados) superados: siete sentencias de avance y cuatro de reversión comprobadas con interrupciones, ida y vuelta exacta de esquema y tablas, esquema incompleto, escritor sin resolver, frontera de activación y evidencia reservada/confirmada. El testigo separado es una **simulación en memoria**, no un control externo persistente de producción. Su persistencia real y la autorización del operador siguen bloqueando la publicación. No se ha rellenado el histórico ni añadido un esquema a las migraciones automáticas.

Véase [ensayo de migración](MIGRATION_REHEARSAL_R95.es.md).

Dos pruebas adicionales de la API de copia de SQLite restauran copias sintéticas previas a la activación y marcadas en conexiones nuevas en memoria; coinciden los volcados SQL, `integrity_check` pasa y la copia restaurada activada sigue rechazando la reversión destructiva. Son copias desechables locales, no una evaluación de copia/restauración en D1 alojado.
