# Control reproducible de publicación

[English](RELEASE_GATE.md)

Desde sites-current en el repositorio espejo de GitHub, con dependencias bloqueadas instaladas y Python 3 disponible:

~~~sh
npm run release:check
~~~

El control completo comprende diez etapas:

| Etapa | Qué comprueba |
| --- | --- |
| test | Toda la batería de pruebas Node |
| typecheck | Coherencia de tipos TypeScript |
| lint | Análisis estático |
| history:check | Reconstrucción exacta, byte a byte, del laboratorio histórico fijado |
| build | Compilación de producción |
| independent-historical-arithmetic | Aritmética histórica independiente y evidencias fechadas |
| historical-window-sensitivity | Desfases del comparador congelado y escenarios hipotéticos |
| historical-verifier-adversarial | Rechazo de datos inválidos en Python normal y optimizado |
| independent-public-arithmetic | Aritmética pública independiente y casos inválidos |
| synthetic-unchanged-native-readback | Integración sintética SQLite de edición sin cambios |

El proceso se detiene ante el primer fallo, marca las etapas posteriores NOT_RUN y devuelve un código distinto de cero. La última línea JSON RELEASE_GATE identifica el alcance real, resultados, tiempos, versión de Node y huellas SHA-256 de los archivos de dependencias, datos de prueba y verificadores. Conserva el resultado con la evidencia de publicación. Los resultados históricos de ocho o nueve etapas mantienen su alcance original.

En una copia independiente de Sites sin los archivos de auditoría del espejo, npm run release:check -- --site-only ejecuta expresamente solo las cinco etapas del sitio, incluida la reconstrucción exacta del histórico. PASS_SITE_ONLY no equivale a pasar el control completo. Alternativamente, indica --verification-dir <directorio absoluto> donde el script de integración resuelva su directorio hermano ../sites-current a la misma copia auditada. BRANGE_PYTHON permite indicar otro ejecutable de Python. El comando no instala dependencias, inicia ingestas, activa automatizaciones ni publica.

La candidata R91 propone además un control GitHub Actions separado para pull requests, cambios en main y ejecución manual. No es una tarea diaria programada: instala dependencias fijadas y ejecuta el mismo control sin credenciales de proveedores. No puede desplegar Sites. Los resultados alojados se registran por separado.

## Verificador histórico: optimizar Python no debe desactivar las comprobaciones

El [verificador histórico](../scripts/verify-historical-lab.py) utiliza comprobaciones explícitas que fallan de forma segura, en lugar de assert de Python, que puede desaparecer bajo python -O. Un informe válido debe superar ambos modos; entradas mal formadas o inconsistentes deben fallar en ambos, sin resultado PASS.

~~~sh
python3 scripts/test-verify-historical-lab.py
python3 scripts/check-history-window-sensitivity.py
~~~

Los 21 métodos de prueba cubren 23 casos y ejecutan el verificador real dos veces en copias temporales aisladas: 46 procesos (dos válidos y 44 deliberadamente inválidos). Comprueban informes vacíos o mal formados, huellas nativas y archivadas, meses duplicados, fechas o valores inconsistentes, puntuaciones falsas, cobertura alterada, valores no numéricos incluso con huellas recalculadas, confusiones entre enteros y booleanos, claves JSON duplicadas y constantes numéricas no finitas.

El verificador establece la aritmética y los campos de evidencia comprobados, no todas las invariantes del esquema. La etapa history:check requiere regenerar el informe completo byte a byte. Los resultados válidos deben ser idénticos entre modos, y conservar 323 cortes mensuales, 131 puntuados, 3.230 comprobaciones de señales, 5.491 comprobaciones de evidencia, cero diferencias compuestas con Decimal y 56 diferencias declaradas de redondeo en empleo. El informe, archivo y datos de prueba originales no se modifican. El [estudio de sensibilidad R91](HISTORICAL_INTEGRITY_R91.es.md) añade incertidumbre del desfase sin cambiar la política vigente.

Superar el control offline es solo el primer requisito, no autorización para desplegar. Antes de publicar, verifica identidad y alcance del árbol fuente, versión de retorno y derechos de redistribución. Tras desplegar con autorización, comprueba rutas públicas, huellas de observaciones y modelo/cobertura, y el próximo cierre natural independientemente. Un resultado verde con datos de prueba no demuestra fiabilidad operativa; no inventes días ausentes ni actualices datos de prueba fechados alterando los resultados esperados. Cualquier cambio genuino de fórmula o política exige versionar el modelo y registrar ambos métodos antes de promoverlo.
