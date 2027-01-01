# Integridad y continuidad histórica · revisión candidata

[English](HISTORICAL_INTEGRITY_R91.md)

**Estado: candidata aislada, no desplegada.** Esta ronda refuerza las afirmaciones y los límites de la evidencia sin modificar el modelo, los pesos, las observaciones archivadas, la política de fuentes, la programación ni el alcance de redistribución. No acredita la autenticidad criptográfica de las ediciones nativas existentes.


![Comprobación de registros y sensibilidad hipotética del desfase en 323 cortes congelados](visuals/historical-integrity-r91.es.svg)

[Evidencia candidata legible por máquina](../../verification/r91-integrity-candidate-2027-01-01.json).

## Qué mostraba realmente la edición pública

Lectura el 1 de enero de 2027 a las 22:32 UTC mediante la [API pública](https://brange.jimblogic.chatgpt.site/api/data), [datos macro](https://brange.jimblogic.chatgpt.site/api/macro/data), [salud](https://brange.jimblogic.chatgpt.site/api/health) y [fiabilidad](https://brange.jimblogic.chatgpt.site/api/reliability). Ambas API de datos son proyecciones públicas filtradas por derechos, no salidas nativas sin filtrar.

- Edición del 01/01/2027 04:02:07.729 UTC; cierre registrado 04:02:08.158 UTC, 05:02 de Madrid. v90 registra 24/28 ventanas verificadas, 22 puntuales, 2 tardías y racha de 7. Sin registro: 18, 19, 24 y 25 de diciembre. Son lecturas de v90, no una reproducción de los registros nativos con v91.
- 16.263 observaciones en 16 series permitidas; 12/14 entradas; nueve de diez señales ponderadas; 87% del peso original. El riesgo de crédito se excluye, no se puntúa como cero. Aritmética independiente: 4.443 / 87 = 51,0689655… → **51/100**. El 100% nativo (si lo muestran las herramientas privadas) tiene un alcance distinto.
- El oro es una media mensual, no una cotización al contado. Las 16 observaciones no proporcionan fechas de publicación oficial. Una etiqueta de fuente o un registro de consulta no acreditan de forma independiente su autenticidad.

## Contraejemplos y salvaguardas

| Problema reproducido en v90 | Comportamiento candidato |
| --- | --- |
| Cadenas FRED `0x100`, `0b11`, `0o10` o `1e-999` aceptadas como observaciones, incluido un cero ficticio | Decimal estricto; el cero real sigue distinguiéndose de valores ausentes o mal formados. Se conservan exponentes decimales para los adaptadores compartidos; no se puede detectar retrospectivamente una pérdida de precisión en números JSON ya interpretados. |
| Filas de edición contradictorias con la misma fecha: el calendario y salud podían acreditar el cierre aunque fallara la comprobación de la edición exacta | Todos los lectores exigen una sola fila y fecha canónica de creación entre la edición guardada y el cierre; si no hubo cambios, la fila debe existir al comprobar el proveedor. Sin fila o con referencia ambigua no se acredita el cierre. |
| Misma fecha con valores distintos daba una puntuación anterior de 46 o 55 según el orden de inserción | Rechazo de la fecha anterior ambigua en lugar de escoger arbitrariamente los datos. La lectura actual se evalúa por separado. |
| Dos etiquetas del mismo mes de referencia aparentaban una variación secuencial de +36,36% | Comparación de periodos distintos; los valores contradictorios impiden la comparación y los duplicados idénticos se agrupan. La comparación visual también retiene periodos anuales contradictorios; la política anual del modelo permanece intacta. |
| La proyección pública mostraba SHA-256 vacío junto a la afirmación de JSON inmutable | Identifica la reconstrucción pública, no la carga nativa. Etiqueta el peso original utilizable y el subconjunto comparado, sin implicar verificación completa. |

```mermaid
flowchart LR
 A[Intento de actualización registrado] --> B{¿Una fila conservada<br/>en la fecha de edición?}
 B -- No --> X[Evidencia no verificada]
 B -- Sí --> C{¿Fecha canónica de creación<br/>entre edición y cierre?}
 C -- No --> X
 C -- Sí --> D[Registro histórico coherente]
 D --> E[No es prueba criptográfica del contenido]
 E --> F[Futuro registro versionado con ID y huella]
```

El registro histórico contiene una fecha, no el identificador de la fila nativa y la huella de su contenido. Sustituir una fila por datos distintos conservando la misma fecha y creación sigue siendo indistinguible mediante este control. La regresión demuestra expresamente esa limitación. No se convierte ningún registro pasado en prueba criptográfica retroactiva. Hace falta una migración prospectiva de ID/huella revisada por separado, con recuperación ante fallos y tratamiento de registros antiguos. No se inspeccionaron las filas de la base nativa de producción: registros antiguos no canónicos podrían quedar sin verificar en vez de normalizarse.

## Sensibilidad del comparador congelado de 90 días

Ejecutar desde `sites-current/`:

```sh
python3 scripts/check-history-window-sensitivity.py
npm run release:check
```

El diagnóstico reproduce independientemente la captura del 28 de diciembre y el archivo del 4 de diciembre. Coinciden los 323 cortes mensuales, incluidas 248 señales de recursos y divisas elegibles y 131 puntuaciones compuestas. El mayor desfase del objetivo nominal de 90 días fue de tres días (93 reales), tanto para petróleo como dólar en febrero de 2021; los desfases de 0/1/2/3 días en petróleo se dieron 138/103/6/1 veces; en dólar 137/110/0/1 veces. Ambas ventanas públicas del 1 de enero fueron exactamente de 90 días. Los escenarios sintéticos de desfases largos evidencian un riesgo metodológico futuro, no un error observado del índice publicado.

| Límite hipotético de desfase | Señales de recursos/divisas modificadas | Índices compuestos modificados | Nuevos índices retenidos |
| ---: | ---: | ---: | ---: |
| 0 días | 118 | 42 | 1 |
| 1 día | 7 | 2 | 0 |
| 2 días | 1 | 1 | 0 |
| 3 días | 0 | 0 | 0 |
| 7 días | 0 | 0 | 0 |

Un límite de siete días conserva esta muestra congelada; no garantiza lo mismo en datos futuros. La política vigente admite un comparador anterior y muestra el intervalo real. Un nuevo límite requiere una revisión versionada de la metodología y estudiar los festivos/disponibilidad por fuente, no reescribir el histórico de forma silenciosa. Son datos retrospectivos revisados, no conocimiento disponible en la fecha, asesoramiento de inversión o prueba predictiva.

Fuentes: [API de observaciones FRED](https://fred.stlouisfed.org/docs/api/fred/series_observations.html), [contrato de valores en FRED v2](https://fred.stlouisfed.org/docs/api/fred/v2/release_observations.html), [formato de fechas FRED](https://fred.stlouisfed.org/help/data/understanding-the-data/date-format/), [vintages históricos ALFRED](https://alfred.stlouisfed.org/).
