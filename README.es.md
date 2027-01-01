# BrangeCycle
Repositorio público de desarrollo del proyecto de investigación sobre Bitcoin y los ciclos macroeconómicos de JimBLogic. [English](README.md) · [Beta pública (ES)](https://brange.jimblogic.chatgpt.site/es/) · [Inglés](https://brange.jimblogic.chatgpt.site/en/).

[Fuentes y atribución a terceros](THIRD_PARTY_NOTICES.md#español) · [Plan de revisión de derechos y fuentes de datos](research/PRODUCER_NATIVE_MIGRATION_20261228.md).

## Empieza aquí

BrangeCycle es un proyecto de investigación educativa, no una recomendación financiera ni una probabilidad de recesión calibrada. Puedes consultar el panel sin conocer cómo se construye el modelo.

![Ejemplo fechado de la beta pública: índice 51/100, peso nominal elegible del 87 %, 16/20 series del catálogo públicas y 24/28 ventanas diarias verificadas (21 puntuales).](verification/visuals/four-readings-es.svg)

*Cuatro medidas independientes, a 31 de diciembre de 2026. [Registro de verificación](verification/release-v84-2026-12-31.json).*

| Tu pregunta | En qué fijarte |
|---|---|
| ¿Qué significa el índice? | El [ciclo](https://brange.jimblogic.chatgpt.site/es/ciclo) combina hasta diez señales macroeconómicas ponderadas en una puntuación de 0 a 100. Resume la lectura del modelo, no la probabilidad de una recesión ni una instrucción de inversión. |
| ¿Cuántas evidencias utiliza? | La cobertura representa la proporción de los pesos nominales del modelo correspondiente a las señales aptas para el cálculo, no la precisión ni el número de observaciones. El máximo de la beta pública es el **87 %**, porque la señal de riesgo crediticio, cuyo peso es del 13 %, queda excluida. El mínimo de cobertura es el **70 %**; por debajo no se calcula el índice compuesto. Los datos ausentes no equivalen a cero. Consulta el [desglose de señales](https://brange.jimblogic.chatgpt.site/es/ciclo). |
| ¿De cuándo son las evidencias? | El período de observación económica, la última comprobación de las fuentes y la edición guardada son conceptos distintos. Una comprobación correcta sin cambios puede verificar la misma edición sin sustituirla. Una media mensual sigue siendo mensual aunque se compruebe hoy. Consulta el [estado de datos y el calendario de fiabilidad](https://brange.jimblogic.chatgpt.site/es/estado-datos#reliability). |
| ¿Por qué faltan cifras? | La [política de datos públicos](sites-current/docs/PUBLIC_BETA.md) excluye las series del S&P 500, VIX, diferencial Baa e histórico de BTC mientras se revisan sus derechos de redistribución. La [referencia de Bitcoin](https://brange.jimblogic.chatgpt.site/es/bitcoin), guardada por separado, no sustituye al histórico de BTC. Los índices históricos no calculados no equivalen a cero. |

**Explora:** [Portada](https://brange.jimblogic.chatgpt.site/es/) · [Laboratorio histórico](https://brange.jimblogic.chatgpt.site/es/laboratorio-historico) · [Aprende](https://brange.jimblogic.chatgpt.site/es/aprender).

**Avanzado:** [Metodología](https://brange.jimblogic.chatgpt.site/es/metodo) · [Evidencias y aritmética independiente](verification/README.md) · [Criterios de fiabilidad](sites-current/docs/RELIABILITY_REVIEW_20261228.md) · [Límites de la reconstrucción histórica](sites-current/docs/HISTORICAL_LAB_20261228.md) · [Reproducir las comprobaciones](sites-current/README.md#reproduce-checks).

## Historial de publicaciones y verificaciones

Los registros fechados que siguen describen los resultados observados y las comprobaciones pendientes en el momento de cada publicación, no necesariamente el estado de hoy.

### Sites v91 · Integridad y continuidad histórica (producción actual)

[Evidencia y reproducción](sites-current/docs/HISTORICAL_INTEGRITY_R91.es.md). Entradas decimales estrictas, coherencia temporal de registros históricos, comparaciones de fechas y periodos no ambiguas y alcance de prueba pública claro. El control de sensibilidad histórica conserva el modelo y el informe congelados. [Relectura publicada](verification/post-release-v91-readback-2027-01-01.json): 526/526 pruebas y 10/10 etapas alojadas; 815 blobs y modos exactos. Edición pública, índice, calendario y comparación sin cambios. Rutas y recursos nuevos pasan; 8 URL de recursos anteriores ya no sirven, por lo que las pestañas antiguas pueden requerir recarga. Pendiente el primer cierre natural v91.

### Sites v90 · Metadatos de fuentes (publicación histórica)

[Guía de metadatos de fuentes](sites-current/docs/SOURCE_METADATA.es.md) · [Relectura de producción](verification/post-release-v90-readback-2026-12-31.json). Publicada el 31 de diciembre de 2026; 805 blobs y modos de fuente comunes verificados, 495 pruebas Node y 9 etapas de control superadas. Sin cambios en el modelo ni en el histórico numérico. El cierre natural del 1 de enero de 2027 se observó después, a las 05:02 de Madrid; véase la relectura fechada R91.

### Sites v89 · Ventanas de cálculo reales

[Guía de ventanas de cálculo](sites-current/docs/TRANSFORMATION_PERIODS.es.md). El objetivo nominal y las fechas/duración realmente seleccionadas son distintos. El estudio de sensibilidad de R91 prueba posibles límites por separado, sin modificar retroactivamente la política.

### Sites v88 · La comparación seleccionada debe coincidir con la dirección

[Registro de publicación y verificación](verification/release-v88-2026-12-31.json) · [Contrato de navegación (ES)](sites-current/docs/COMPARISON_NAVIGATION.es.md) · [Fixture reproducible de navegador](verification/comparison-browser-fixture/README.es.md).

La portada inglesa de v87 podía seleccionar correctamente la edición anterior tras pulsar atrás/adelante rápidamente y, varios segundos después, mostrar la comparación semanal sin que la URL cambiase. La [reproducción en producción](verification/production-v87-navigation-2026-12-31.json) registra la discrepancia observada y el índice actual sin cambios (51/100, 87%). No se capturó el orden interno de los eventos del router.

| Comportamiento anterior | v88 |
|---|---|
| Un componente restaurado obsoleto podía mostrar otro periodo histórico. | La URL es la selección confirmada; las props SSR y respuestas antiguas no pueden mostrar una referencia incompatible. |
| Edición anterior podía pedir una fecha durante la carga. | No requiere fecha; el mensaje bilingüe indica Comparando. |
| Una entrada personalizada incompleta podía aparentar seleccionar un periodo no confirmado. | El último periodo válido sigue seleccionado; la entrada es un borrador hasta elegir una fecha anterior válida. |
| Atrás/adelante o restaurar página podía desincronizar el enlace de idioma. | Los eventos de ubicación reconcilian controles y enlace de idioma sin modificar globalmente el historial. |

**Pruebas:** las mismas 13 regresiones dieron 5 éxitos/8 fallos en v87 y 13/13 en v88. Ambos controles completos sin conexión pasaron con 445 pruebas Node, 21 métodos del verificador histórico y 8 comprobaciones aritméticas públicas independientes cada uno. Los fixtures de componentes en Chromium real superaron 18 interacciones y dos anchos de 320/360 píxeles CSS en iframes (no equivalen al Site completo ni a un móvil físico). El [fixture reproducible](verification/comparison-browser-fixture/README.es.md) usa exclusivamente respuestas sintéticas.

**Producción:** 14/14 rutas localizadas y 17/17 controles HTTP, cabeceras y acceso superados; ocho cuerpos de datos correctos y el 404 restringido fueron idénticos antes y después; el calendario solo cambió la hora de consulta. Los 18 casos SSR adicionales de consulta seleccionaron el periodo previsto, incluidas fechas inválidas o futuras, con el índice actual sin cambios. Las cinco secuencias rápidas de historial completadas en Chrome real de producción (tres EN, dos ES) mantuvieron la coherencia tras 6,784–10,759 segundos; un intento adicional en español fue inconcluso porque no se observaron los controles intermedios, y se repitió. Seis superficies de escritorio también pasaron. [Relectura final del espejo fusionado y estabilidad tras cinco minutos](verification/post-release-v88-readback-2026-12-31.json): 790/790 archivos fuente. Es evidencia acotada, no una garantía de ausencia futura de carreras.

La edición actual permanece fijada, las comparaciones revalidan explícitamente y no se modificaron modelo, informe histórico guardado, derechos de proveedores, acceso público, contratos de API ni horario de ingesta. Primer cierre natural con esta versión y comprobación completa en móvil pendientes. Reversión: restaurar v87 sin reiniciar datos.

### Sites v87 · Cada lectura debe usar su propia evidencia

[Registro de publicación y verificación](verification/release-v87-2026-12-31.json) · [Coherencia de la edición actual (ES)](sites-current/docs/CURRENT_EDITION_COHERENCE.es.md) · [Portada pública](https://brange.jimblogic.chatgpt.site/es/)

Antes de esta publicación, una caché mutable de cinco minutos podía hacer discrepar portada y monitor macro cuando llegaba una edición manual nueva, cuando la misma edición recibía nueva prueba o cuando dejaba de estar disponible la instantánea nativa. La [reproducción de v86](verification/v86-cache-regression-readback-2026-12-31.json) recoge esas tres transiciones sintéticas; no se afirma que ocurriera un incidente en producción.

| Antes | Ahora |
|---|---|
| Una vista actual cacheada podía sobrevivir a una edición nueva o a la pérdida de evidencia. | Cada petición actual lee la autoridad nativa persistida. Si falta prueba, se retiene el índice. |
| Dos lecturas nativas independientes podían alimentar la página macro. | El índice y el monitor comparten instantánea, prueba exacta y reloj de proyección de una petición. |
| Una fecha exacta podía coincidir con dos filas guardadas distintas. | La prueba exacta requiere una fecha única de instantánea. Un duplicado retiene ambos índices; no cambia el calendario de ventanas diarias registradas por separado. |
| Las comparaciones cacheadas podían mezclar la página actual con evidencia distinta. | Las comparaciones explícitas revalidan; si la evidencia es incompatible, se solicita recargar. Una página ya abierta queda fijada, no es una transmisión continua. |

Solo se reutilizan adaptaciones inmutables identificadas por contenido y marcas temporales de fechas canónicas; la caché histórica sigue separada. Las lecturas HTTP actuales usan no-store; las históricas fijadas conservan su política. No cambian el modelo, los derechos de fuentes, las observaciones, informes históricos, esquema de datos ni horario de ingesta. No se ha provocado una nueva ingesta.

**Rendimiento local, fixture público fijo de 16.241 observaciones** (mediana, no garantía de latencia real):

| GET | v86 | v87 |
|---|---:|---:|
| Portada en frío | 143,50 ms | 103,98 ms |
| Portada en caliente | 21,00 ms | 32,32 ms |
| Macro en frío | 73,46 ms | 98,20 ms |
| Macro en caliente | 73,26 ms | 39,69 ms |

La portada en caliente ahora realiza una lectura autoritativa de prueba, en vez de la caché insegura de cero consultas. La primera adaptación macro tiene un coste adicional medido; macro en caliente mejora. [Benchmark reproducible y recuentos de consultas](verification/cache-performance-benchmark-v87.json). Las peticiones medidas no consultan proveedores reales ni escriben en las tablas nativas.

Tras publicar: 14/14 páginas localizadas SSR y 17/17 comprobaciones de cabeceras, validadores y límites de acceso superadas; los ocho cuerpos de datos comparados fueron idénticos y el calendario diario solo cambió la hora de consulta. Seis superficies reales de Chrome de escritorio pasaron. Una segunda [lectura transcurridos los cinco minutos de la caché anterior](verification/post-release-v87-readback-2026-12-31.json) pasó y verificó el espejo del código fusionado (787/787 archivos). La interacción del comparador quedó DEGRADED (14/15): una navegación intermitente hacia delante en inglés dejó un periodo histórico seleccionado distinto de la URL; una repetición acotada pasó y el índice/cobertura actuales no cambiaron. Móvil pendiente de prueba.

Verificación completa: 432 pruebas Node + 21 métodos de prueba Python (46 ejecuciones) + aritmética independiente; las nueve etapas sin conexión. El primer cierre natural con esta versión sigue pendiente de observación. Vincular criptográficamente la prueba a una única fila sobrescrita externamente queda fuera del esquema basado en fecha; no se promete atomicidad entre peticiones. Reversión: restaurar v86 sin reiniciar los datos guardados.

### Sites v86 · La ausencia de evidencia no autoriza volver a recopilar datos

[Registro de publicación y verificación](verification/release-v86-2026-12-31.json) · [Estabilidad y pruebas de escritorio tras publicar](verification/post-release-v86-readback-2026-12-31.json) · [Estado de datos](https://brange.jimblogic.chatgpt.site/es/estado-datos)

31 de diciembre, durante la misma revisión de fiabilidad: las pruebas sintéticas reprodujeron tres fallos restantes de validación JSON estricta en v85 y un riesgo independiente en la recuperación. El verificador independiente en Python admitía un booleano donde un campo aritmético esperaba el número 1, y aceptaba claves duplicadas. La lectura separada de la prueba de una edición exacta podía fallar aunque constara el cierre diario; v85 podía confundir la falta de verificación con un modelo parcial y autorizar una recuperación. No se lanzó ninguna recuperación real para reproducirlo. [Diagnóstico reproducible de recuperación en v85](verification/v85-recovery-proof-fault-probe.json) · [Auditoría adversarial histórica](verification/v85-extended-historical-adversarial-audit.json).

| Evidencia | Lectura pública | Política de recuperación |
|---|---|---|
| Edición exacta verificada; modelo completo y suficiente | Índice y cobertura medida | No necesaria |
| Prueba verificada de la ventana vigente; modelo realmente incompleto | Cobertura medida, índice solo si es apto | Una recuperación elegible según la política existente |
| Prueba anterior válida de la misma edición dentro de 36 horas; ventana de hoy pendiente | Se conserva el índice elegible con sus fechas | Comprobación programada habitual, sin recuperación extra |
| Cierre registrado pero prueba exacta ilegible, inválida o no coincidente | Índice retenido si falta prueba actual; observaciones conservadas | UNVERIFIED; no consumir la recuperación |

El recuento de cierres diarios representa comprobaciones satisfactorias persistidas, no la elegibilidad automática de la edición exacta mostrada. v86 exige una lectura de prueba exacta coincidente antes de autorizar una recuperación y rechaza JSON ambiguo o no finito y booleanos en campos numéricos antes de comparar los cálculos. La regeneración completa, independiente, sigue comparando el informe byte a byte; el verificador aislado no certifica todos los campos de metadatos. No se modifican fuentes, fórmulas, datos históricos de prueba, esquema de base de datos, dependencias fijadas, horario de recogida ni política de publicación.

Los dos entornos independientes con dependencias fijadas superaron las nueve etapas sin conexión: 411/411 pruebas de Node, 21 métodos de prueba en Python con 46 ejecuciones (44 rechazos y dos válidas) y ocho comprobaciones aritméticas independientes. Las cuatro nuevas pruebas de recuperación usan LocalD1 y contadores simulados; no contactaron con proveedores. El informe histórico permanece idéntico byte a byte.

Más tarde, sobre la misma edición guardada, la lectura pública seguía superando el control transcurrido el intervalo de caché y seis recorridos reales en Chrome de escritorio coincidieron en 51/100 y 87 %. Las cuatro series restringidas devolvieron HTTP 404 y la exportación privada anónima devolvió HTTP 403. El fallo inicial del navegador permanece registrado; esta verificación posterior es independiente. No se ha probado móvil.

El [diagnóstico de transición de caché de v85](verification/cache-transition-probe-v85.json) sigue pendiente de solución en una ronda separada. Primer cierre natural con v86 pendiente. Reversión: restaurar v85 sin reiniciar los datos guardados.

### Sites v85 · Verificar la edición antes de mostrar el índice

[Registro de publicación y verificación](verification/release-v85-2026-12-31.json) · [Portada](https://brange.jimblogic.chatgpt.site/es/) · [Estado de datos](https://brange.jimblogic.chatgpt.site/es/estado-datos)

31 de diciembre: se corrigieron dos defectos reproducibles de v84. El verificador histórico independiente podía mostrar un PASS falso con un informe vacío cuando la optimización de Python desactivaba las aserciones. Y el endpoint macro actual podía mostrar un índice sin verificar esa edición guardada exacta mientras la portada lo retenía.

| Evidencia de la edición actual | Resultado público |
|---|---|
| Comprobación válida de esa edición hace 36 horas o menos | El modelo existente puede publicar el índice si el peso apto alcanza el 70 %. |
| Comprobación válida pero peso medido inferior al 70 % | Sin índice compuesto; se conserva la cobertura parcial medida. |
| Prueba ausente, inválida, futura o caducada | Sin índice actual; cobertura no verificable, no un cero medido. |

La misma edición guardada puede conservar una comprobación anterior válida sin acreditar el cierre diario de hoy. Una fecha guardada no basta como prueba. El informe histórico de 323 meses, los datos de entrada, las fórmulas, las restricciones de publicación y los horarios no cambian. El control completo consta de nueve etapas; 407 pruebas de Node, 13 pruebas adversariales en Python (26 ejecuciones), ocho comprobaciones aritméticas independientes y una lectura sintética de edición sin cambios. Aún no se ha demostrado el primer cierre natural con esta versión.

**Limitación pendiente:** la caché preexistente de 300 segundos del servidor y 30 segundos del cliente puede mostrar temporalmente revisiones distintas en portada y monitor macro durante una transición. La coherencia de una misma edición no demuestra sincronización instantánea. Es un diagnóstico separado y reproducible; véase la [prueba de transición de caché](verification/cache-transition-probe-v85.json). No se solicitó ingesta real ni migración de esquema. Reversión: restaurar v84 sin reiniciar los datos guardados.

### Sites v84 · Leer las evidencias, no solo el índice

[Registro de publicación y verificación](verification/release-v84-2026-12-31.json) · [Portada](https://brange.jimblogic.chatgpt.site/es/) · [Estado de datos](https://brange.jimblogic.chatgpt.site/es/estado-datos)

31 de diciembre: el índice público, el peso nominal, las series visibles y los cierres diarios registrados se explican por separado en ambos idiomas. Una puntuación retenida o no verificable ya no implica una cobertura medida de cero; se explicita el máximo de la política pública, los valores restringidos siguen excluidos y se distingue el periodo observado, la comprobación de la fuente y la edición guardada. El cierre natural del mismo día con v83 precedió a esta publicación: 51/100, 87 % de peso, 9/10 señales aptas, 12/14 entradas del modelo y 24/28 ventanas diarias verificadas (21 puntuales). No se solicitó una nueva ingesta.

El control completo sin conexión pasó tanto en Sites como en el espejo público (394 pruebas, ocho etapas). Ocho respuestas públicas, incluida la instantánea inmutable y las comparaciones, fueron idénticas byte a byte; el calendario solo cambió la hora de consulta y la serie restringida siguió devolviendo su HTTP 404 previsto. El registro recoge las rutas y los hashes exactos. Los 778 archivos del código fuente permitido coinciden con el commit desplegado; los 261 excluidos del espejo público siguen intactos. No se cambiaron fórmulas, esquema de base de datos, política de publicación, datos históricos de prueba, dependencias ni horarios. Reversión: restaurar v83 sin reiniciar los datos guardados.

### Sites v83 · Privacidad y metadatos de la beta

[Registro de publicación y verificación](verification/release-v83-2026-12-30.json) · [Privacidad (ES)](https://brange.jimblogic.chatgpt.site/es/privacidad) · [Privacidad (EN)](https://brange.jimblogic.chatgpt.site/en/privacy)

30 de diciembre: política bilingüe corregida (analítica automática del alojamiento y cookie de seguridad observada de Cloudflare). Metadatos de beta educativa y etiquetas de idioma comprobados; se mantiene el bloqueo de indexación mientras se revisan los derechos de redistribución. 372/372 pruebas, las ocho etapas del control sin conexión y el histórico de 323 meses permanecen sin cambios. Cuatro interfaces de datos idénticas y calendario sin cambios salvo la hora de consulta. No se ha forzado ninguna ingesta; primer cierre natural bajo v83 pendiente. Reversión: v82 sin modificar D1.

### Sites v82 (publicación histórica)

[Registro de publicación · 29 dic](verification/release-v82.json) · [Primer cierre natural · 30 dic 2026](verification/observation-v82-2026-12-30.json) · [Instantánea pública](https://brange.jimblogic.chatgpt.site/api/snapshots/bc-c0226c08acad3ca7f54dcf6b)

El 30 de diciembre la edición se guardó a las 05:01:56 de Madrid en un intento, sin recuperación. El estado nativo, el registro y la edición pública coinciden en la hora. El índice público provisional muestra 51/100 con un 87 % de cobertura. El dato de oro corresponde a la media de noviembre del Banco Mundial. La comprobación de diciembre no lo convierte en precio diario. El calendario verifica resultados guardados, sin atribuirlos a un disparador concreto.

Se comprobaron portada y calendario en español e inglés, temas claro y oscuro, teclado y cinco tamaños en Chromium. Quedan fuera los dispositivos físicos. El registro original de v82 aconsejaba mantener el repositorio privado; actualmente es público, pero es necesario revisar los [derechos de cada fuente](research/PRODUCER_NATIVE_MIGRATION_20261228.md) antes de redistribuir. Para volver atrás, restaura la versión guardada v81 sin modificar D1.

La aplicación desplegada de referencia se refleja en [sites-current](sites-current/); el [manifiesto de sincronización de código fuente](sites-current/SOURCE_SYNC_MANIFEST.json) enumera ahora 790 archivos mediante hashes de objetos Git (v88; v87 tenía 787). Que el repositorio sea público no otorga derechos de redistribución de datos; se mantienen el bloqueo de indexación de la beta y las restricciones de publicación. Las versiones anteriores se conservan en Git y Sites. No se ha habilitado la ingesta ni el despliegue mediante GitHub Actions.

- [Calendario de fiabilidad](https://brange.jimblogic.chatgpt.site/es/estado-datos#reliability): el 30 de diciembre, 23/28 ventanas verificadas, 20 antes de las 06:00, 5 consecutivas y 5 registros ausentes.
- [Comparación semanal histórica](https://brange.jimblogic.chatgpt.site/es/?compare=week#daily-brief-title): reconstrucción con el mismo método del 21 de diciembre = 50/100 al 87 %, y del 28 de diciembre = 51/100 al 87 %; variación exacta de +1,08046 puntos. Cambia de idioma o utiliza atrás/adelante sin perder la comparación.
- [Reproducción aritmética independiente](verification/README.md): 16/16 resultados del índice coincidentes, 8/8 pruebas independientes en Python y conjunto de prueba de datos públicos almacenado.
- [Revisión de fuentes](sites-current/docs/RELIABILITY_REVIEW_20261228.md) y [carencias operativas](verification/operational-gaps-2026-12-28.md). La [referencia pública de Bitcoin](https://brange.jimblogic.chatgpt.site/es/bitcoin) es distinta de los datos históricos de BTC cuya publicación está restringida.

- [Laboratorio histórico (ES)](https://brange.jimblogic.chatgpt.site/es/laboratorio-historico) · [EN](https://brange.jimblogic.chatgpt.site/en/historical-lab): 323 cortes mensuales retrospectivos, 131 puntuables y 192 sin puntuación. Nueve archivos de ABCM y las observaciones nativas suman 60.154. Sin dependencia de ABCM en tiempo de ejecución ni cambios en las ediciones reales o el modelo activo.
- [Metodología del laboratorio histórico, procedencia de datos y límites](sites-current/docs/HISTORICAL_LAB_20261228.md). El [verificador independiente](sites-current/scripts/verify-historical-lab.py) comprobó las 3.230 entradas de señales y los 5.491 pares fecha/valor; los índices compuestos con aritmética decimal exacta coinciden. Se mantienen documentadas 56 diferencias históricas de un punto por el redondeo laboral. La presentación de INDPRO distingue ahora las bases de referencia.
- [Control completo de publicación sin conexión de v81](sites-current/evidence/history-lab/release-gate.json): 335/335 pruebas de Sites, ocho pruebas independientes del índice público, los 323 resultados mensuales, regeneración determinista de informes, comprobación de tipos, análisis estático y compilación correctos, y relectura sintética sin cambios de estado. [Evidencia de navegador](sites-current/evidence/history-lab/browser-qa.json): escritorio de 1363 píxeles CSS y ventanas integradas locales de 320/390/768 píxeles CSS; ES/EN, claro/oscuro, CSV y comparación directa.
- [Comprobaciones en producción de v81](verification/live-v81-checks.json): 16 HTTP 200 y un 503 restringido previsto; las series originales, los valores derivados, el modelo público y su cobertura coinciden con la edición anterior (51/100, 87 %, 16.241 observaciones). La siguiente comprobación diaria ordinaria estaba pendiente.

### Investigación separada (no desplegada)

- [Piloto de versiones históricas ALFRED 2008–2009](research/ALFRED_VINTAGE_PILOT_20261228.md): cuatro fechas, cuatro variantes de cobertura y 16 resultados de investigación coincidentes de forma independiente; hasta el 81 % utilizando equivalentes derivados explícitos. No se almacenaron ni importaron datos en bruto del proveedor.
- [Plan de resiliencia y derechos de fuentes de productores originales](research/PRODUCER_NATIVE_MIGRATION_20261228.md): inventaría las dieciséis series públicas, señala la retirada de DDP, los controles de migración y la validación histórica prevista. Esta investigación no modifica ninguna fuente ni política de licencias.

- [Revisión sintética del redondeo laboral](research/LABOUR_ROUNDING_REVIEW_20261228.md): contraejemplo aritmético exhaustivo y propuesta de solución versionada, sin cambios en la fórmula de producción.
- [Separación de los derechos del archivo](research/ARCHIVE_RIGHTS_REVIEW_NOTE_20261228.md): la diferencia entre las políticas de publicación de ambos proyectos requiere revisión y no justifica modificar el archivo silenciosamente.

### Registro de publicaciones

| Versión de Sites | Commit de origen | Alcance |
|---|---|---|
| 73 | `a81be5f6c858f764220eacc827c2af685a973d17` | Referencia independiente de Bitcoin |
| 74 | `2ae38a768613530c87eecc8c83f1197be5784449` | Paneles de lectura bilingües y desglose del índice |
| 75 | `d43851b00a91d1e0738d919413e64af58d9fcadc` | Comparación de ediciones según la fecha de Madrid y navegación móvil |
| 76 | `098f887aca5a66a88e9b8945eedefcb7f8af25cf` | Ventana de verificación diaria y catálogo |
| 77 | `787f33e6631cf1599eb3c2aa83dbc2677fc561fe` | Fiabilidad durante 28 días y reconstrucción histórica pública |
| 78 | `d492e0162ed6fa757845c27c677c27d096b07def` | URL persistente de comparación, atribución ponderada y calendario refinado |
| 79 | `49cfd933f18a43d5970131b3879e65ed56c2bb93` | Actualidad de la encuesta CFSEC y corrección de salud de una edición sin cambios |
| 80 | `0fdc12372019949e16a8318394770c64418c5b42` | Paridad de verificación persistente, equivalencia estricta de fuentes alternativas, independencia del archivo previo y control reproducible de publicación |
| 81 | `3b9b30af9830162ae7b8f78132a4d52a5e0a7a95` | Laboratorio histórico retrospectivo, aritmética independiente y control de desviaciones en la publicación; sin cambios en el índice activo |
| 82 | `8ffe4d0979b98426bdddd9216357e650bfa09386` | Separación entre cierre diario y verificación de la edición actual. Sin cambios en proveedores, histórico ni programación. |
| 83 | `9b0c81737d73d2c5414aea04a3523a39a8e8c413` | Información bilingüe de privacidad y metadatos de la beta; sin cambios en datos, modelo, programación ni política de indexación. |
| 84 | `6ae164c3992dd28aebd2140eb501b5ab10ebd994` | Claridad de datos e interpretación de estados retenidos en ambos idiomas; sin cambios de fórmulas, datos ni horarios. |
| 85 | `ce67886831fcd19f3aa10be7161587b744b11df7` | Prueba de la edición exacta y verificación histórica estricta, conservando la cobertura parcial medida. |
| 86 | `5d80e1ac8c37b8b983ffd7b9ac463fec0823bd7a` | Aislamiento de recuperación ante fallo de prueba exacta y validación aritmética JSON estricta. |
| 87 | `7a68e39f9ac8b13d41ff32be769e12b4011207dd` | Edición y prueba autoritativas por petición, caché de adaptación/fechas inmutables e interfaces actuales sin almacenamiento. |
| 88 | `5646fa5392e059ecdedea4a8ef7f04829ae10f8b` | Selección según URL, respuestas vinculadas a la generación, borradores de fecha explícitos y reconciliación bilingüe del historial. |

### v80: resiliencia y control de publicación

- [Mesa redonda y controles persistentes](sites-current/docs/LONG_TERM_RESILIENCE_20261228.md): validación común de pruebas para el calendario público, el banner y el estado del propietario; actualidad de la edición exacta; solapamiento estricto para fuentes de mercado alternativas equivalentes; sin dependencia de ABCM ante una interrupción nativa. Se mantienen los identificadores de gráficos derivados y el archivo histórico.
- [Control reproducible de publicación](sites-current/docs/RELEASE_GATE.es.md): `cd sites-current && npm run release:check` con dependencias bloqueadas. **322/322 pruebas + 8/8 comprobaciones aritméticas independientes**, comprobación de tipos, análisis estático, compilación de producción y relectura sintética sin cambios en SQLite (0 llamadas a proveedores, 0 escrituras). [Registro del control](verification/release-gate-v80-2026-12-28.json).
- [Relectura en producción de v80](verification/live-v80-checks.json): 20 HTTP 200 y un 503 previsto para el precio restringido; las 16.241 observaciones y los resultados coinciden con v79, índice público 51/100 al 87 %, 21/28 ventanas verificadas. Se mantiene verificado el cierre nativo del propietario a las 05:02:40 de Madrid. Sin nuevas ingestas ni cambios de programación. El primer cierre real en v80 estaba pendiente.

### Verificación de v79, 28 de diciembre de 2026

306/306 pruebas del código fuente, TypeScript, análisis estático y compilación del Worker superados. 20 rutas públicas devolvieron HTTP 200; el antiguo precio restringido devolvió el 503 de indisponibilidad previsto. En un escritorio de 1363 píxeles se verificaron ambos idiomas, claro/oscuro, ausencia de desbordamiento del documento, calendario y evidencia subyacente; comparación relativa y personalizada, enlaces directos, navegación atrás/adelante y conservación del idioma. No se verificaron dispositivos físicos ni anchos de navegador móvil en esta fase. La carga útil pública de v78 coincidía byte por byte con v76. v79 corrigió la salud contextual sin modificar ninguna observación original ni puntuación: coinciden las 16.241 observaciones y los 16 resultados, 51/100 al 87 %, y el SHA-256 canónico de series coincide con `b804a11f1520df281c02a95f65711a3067d5dea05e6e65dd4039ddb556dc53ef`. La salud pública muestra ahora 16/16 series disponibles en lugar de 15/16; la [encuesta oficial CFSEC de FRED](https://fred.stlouisfed.org/series/CFSBCACTIVITYMFG) confirma que el dato de diciembre se publicó el 22 de diciembre. Las cuatro series restringidas del catálogo siguen excluidas. No se inició una nueva ingesta.

Reproduce desde `sites-current/` con Node 24, archivo de bloqueo de pnpm y `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. El [README del código fuente de Sites](sites-current/README.md) explica los límites de los datos. El [control de calidad final de v79 en producción](verification/live-v79-checks.json), el [control de interfaz de v78](verification/live-v78-checks.json) y la [aritmética independiente de v79](verification/arithmetic-v79-2026-12-28.json) constituyen evidencias separadas conservadas solo en el repositorio.

Exclusivamente para la publicación histórica de v79, los objetivos de reversión eran v79, v78, v77 o v76, sin reiniciar los datos guardados. Se conservan las copias anteriores a la importación y de v73. La primera comprobación posterior a la publicación estaba pendiente cuando se redactó este registro de v79. El estado nativo privado notificaba S&P/VIX degradados y una cotización al contado de Bitcoin persistente desactualizada (SLO de 15 minutos); el BTC histórico es una métrica distinta y queda por verificar su recuperación. Las restricciones de redistribución no cambian.
