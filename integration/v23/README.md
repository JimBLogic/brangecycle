# BrangeCycle v23 — kit de integración selectiva

**Entrega de contingencia: parche preparado; v22 permanece desplegada. No existe una integración v23 validada ni una nueva versión de Sites creada por este kit.**

Se utiliza la opción de terminar con un parche preparado porque no hay recuperación comprobada de aplicación y D1 ni un entorno candidato ejecutable. El inventario completo de v22 no es un requisito de esta preparación. La limitación de inventario no se presenta como una equivalencia de código ni se solicita repetir la auditoría.

## Qué contiene

| Parche | Alcance | Dependencia |
| --- | --- | --- |
| 01-charts-and-csv.patch | 8 archivos: ejes, unidades, periodos, corte bisiesto, comparación anual trimestral, minigráficas constantes, procedencia y modelo compartido gráfica/tabla/CSV | Primero |
| 02-presentation-and-attempt-history.patch | 5 archivos: presentación sobria, contraste, SVG discretos y estados veraces de intentos fallidos | Después del 01; SVG y CSS se portan juntos |
| 03-regression-tests.patch | 6 archivos de pruebas existentes en la candidata validada | Adaptar a los contratos realmente conservados en v22 |

Los parches contienen hunks con contexto e índices de blobs Git. Sus rutas son relativas a la raíz de un checkout independiente de Sites (app/, components/, lib/…), no a la raíz del monorepositorio GitHub.

La fuente de referencia es PR #6, commit d819adecb8a40f8637a9e9ecb5faaf95d423c9ed. La base textual de los hunks es el espejo histórico de Git en 4b6acca4a4aa2183672ad05405be9664bd63c2f1: **esa base no es v22**. PORT_MANIFEST.json registra ambos hashes de cada archivo y las comprobaciones de construcción del parche.

## Conservar v22 como base funcional

1. Abrir el checkout real de v22 en un entorno candidato aislado, conservando su identidad/configuración y su comportamiento observable. No sustituirlo por sites-current/.
2. Revisar únicamente los 19 archivos seleccionados y sus dependencias. Si una mejora ya existe, conservarla. Si el archivo coincide con el blob final de referencia, ese port no hace falta.
3. Cuando coincida con el blob histórico anterior, el contexto del parche es directamente comprobable. Ante diferencias, portar solo la función o el hunk pertinente sobre el código actual; preservar implementaciones más recientes. No usar sobrescritura forzada ni sustitución de archivos completos.
4. Para un checkout aislado que ya haya sido revisado, git apply --check --index permite comprobar el contexto antes de aplicar cada parche. Este comando **no se ha ejecutado** en esta sesión y no certifica integración funcional. Las comprobaciones registradas aquí solo reconstruyeron los textos de referencia de Git.
5. Mantener los archivos de tema y layout de v22. Este kit excluye la antigua conversión de preferencia del sistema a oscuro por defecto: v22 ya debe conservar su oscuro por defecto y la elección clara persistente. Las pruebas de tema se adaptan al contrato preservado, no justifican reescribirlo.
6. El cambio de la página localizada es una referencia visual de Radar. Conservar navegación ES/EN, metadatos privados, autenticación y lecturas actuales.
7. El modelo, pesos, metodología, adaptadores, trabajos, esquema/migraciones, DB, autenticación, imágenes existentes, dependencias y workflows están fuera del port. La ruta GET de señales incluida no añade ingesta.

## Recuperación y aislamiento comprobados

V22_RECOVERY_REFERENCE.json guarda una referencia redactada: versión y fuente de v22, ID de versión/despliegue, hash del paquete, revisión de configuración, audiencia y metadatos operativos mínimos. No contiene credenciales, valores económicos, payloads D1 ni un volcado de base.

Sites ofrece historial de versiones guardadas y despliegue privado de una versión guardada, además de guardado sin despliegue de una fuente previamente enviada al remoto del Site. Existe un paquete de v22. Las capacidades expuestas no ofrecen clonación de un Site/D1 ni restauración D1. Crear un Site nuevo no constituye una copia de v22 ni de sus datos.

La restauración de aplicación no se ha ensayado y no demuestra recuperación de D1. Las migraciones alojadas pueden aplicarse antes de cargar el Worker, incluso si luego falla el despliegue. No se ha hecho ningún despliegue para probar el rollback. El registro es una referencia operativa, **no un backup completo ni una garantía de restauración**.

Por ese motivo, esta entrega utiliza aislamiento en GitHub y no modifica el Site existente. No se ha solicitado credencial de escritura del Site ni se ha abierto una ventana de publicación automática.

## Verificación necesaria tras el port

La candidata completa original ya pasó Node 24 / pnpm 11.25.0, frozen install, typecheck, lint, 118/118 tests y build; también 48/48 combinaciones Playwright en el Worker compilado local, según los runs 38874560919 y 38876331963. Esos resultados se reutilizan como evidencia de la referencia; no certifican este futuro port ni las observaciones reales de producción. No se han repetido.

En el checkout candidato ejecutable, con dependencias congeladas, ejecutar typecheck, lint, suite completa y build tras adaptar el código. Registrar SHA, comandos, salidas y exit codes reales. Usar el workflow existente y sus controles de facturación si procede; este kit no crea ni activa workflows.

Comprobar con la misma edición real leída de forma autorizada:
- navegación ES/EN, oscuro inicial y claro persistente;
- unidades/frecuencias/fechas/fuentes/valores originales, normalización y coherencia gráfica/tabla/CSV con permisos de descarga;
- estado de datos, intentos fallidos, última comprobación, ediciones y cambios auténticos;
- lecturas sin ingesta/escrituras y comprobaciones sin novedades sin eventos inventados ni retirada indebida del índice;
- audiencia privada, noindex y autorización de escritores /api/jobs/check y /mcp;
- regresiones observables frente a v22, navegador, capturas, errores de consola/red y rendimiento cuando exista herramienta compatible.

Los fixtures de pruebas no deben presentarse como observaciones económicas de producción. La automatización adjunta al Site observada está desactivada; no se afirma ingesta autónoma. La configuración existente de producción se conserva.

## Cierre de una candidata privada v23

Solo tras recuperación y verificación satisfactorias, preparar y enviar la fuente integrada al remoto del mismo Site mediante el flujo soportado. El SHA para save_site_version debe ser el HEAD real enviado a ese remoto; un SHA GitHub no se presume válido allí. Guardar esa candidata sin despliegue cuando corresponda y conservar el ID y paquete de v22.

Este kit no autoriza ni ejecuta merge a main, cambio de audiencia, indexación pública ni modificación de D1. PR #6 y PR #8 permanecen DRAFT. Los pendientes de seguridad de los escritores antes de exposición pública siguen vigentes.
