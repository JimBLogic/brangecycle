# Lee el periodo de la transformación, no solo su etiqueta

[English](TRANSFORMATION_PERIODS.md) · [Derechos de datos (EN)](PUBLIC_BETA.md) · [Límites de reconstrucción histórica (EN)](HISTORICAL_LAB_20261228.md)

## Lectura simple · un minuto

BrangeCycle transforma observaciones en entradas del modelo. La fecha del último dato de la fuente, la fecha utilizada como base de la transformación, la comprobación de la fuente y el guardado de la edición son hechos diferentes. Una etiqueta como «interanual» o «90 días» define una regla de selección; no acredita que los extremos estén separados exactamente por 365 o 90 días naturales.

![Referencia nominal ficticia de 90 días con intervalo real de 182 días; si falta el mes del año anterior, no hay comparación interanual, no es cero](visuals/transformation-periods.es.svg)

| Transformación | Qué significa la etiqueta |
| --- | --- |
| Interanual mensual o trimestral (YoY) | Comparar el mes de referencia con el mismo mes del año anterior. Una observación trimestral utiliza el mes inicial de su trimestre de referencia. |
| Interanual diaria del Tesoro | Comparar con el aniversario anterior, admitiendo un cierre válido hasta siete días antes. |
| Referencia de 90 días para petróleo y dólar | Utilizar el último dato en la fecha de corte nominal o anterior. Si el dato disponible más cercano es más antiguo, el intervalo real es mayor, no una variación exacta de 90 días. |
| Aproximación al tipo real | Tipo nominal menos variación interanual del IPC del último mes común, no una estimación del tipo de interés natural. |
| Evidencia ausente, ambigua o retenida | No inferir una comparación, un cero ni calma económica. |

## Avanzado · selección, unidades y límites

No se modifican silenciosamente fórmulas ni ponderaciones del modelo existente. La selección de 90 días conserva deliberadamente la regla anterior; la etiqueta no implica un límite máximo de antigüedad de la base. Un intervalo sin límite puede ser económicamente inadecuado aunque se pueda reproducir la aritmética. Una revisión posterior del modelo podría exigir un intervalo máximo, pero necesitaría pruebas con una versión explícita y una comparación con los resultados históricos.

Las variaciones mensuales y trimestrales utilizan el mismo mes de referencia del año anterior. Si la etiqueta de día de la fuente difiere, puede utilizarse la observación única de ese mes; si hay más de una, se prefiere la que coincide exactamente en el día, de lo contrario la comparación es ambigua y no está disponible. La deuda diaria del Tesoro utiliza el aniversario anterior (el 29 de febrero pasa al 28 de febrero si no es año bisiesto) con el margen existente de siete días hacia atrás; si no hay una observación compatible, no está disponible. La regla de 90 días selecciona el último dato en `fin − 90 días` o anterior, no la primera observación posterior. Una fecha observada no es una fecha de publicación.

La variación relativa `100 × (fin / base − 1)` es un **porcentaje (%)**; la diferencia `fin − base` entre dos tipos se expresa en **puntos porcentuales (pp)**. Por ejemplo, una variación hipotética de un tipo del 2% al 3% es +1 pp, no +1%. La aproximación al tipo real se alinea en un mes común y resta la variación del IPC de ese mes respecto a su mes de referencia del año anterior; las tres observaciones subyacentes tienen papeles distintos. El límite existente de actualidad del mes común es de 75 días. Son ejemplos conceptuales, no mediciones de proveedores ni un cambio del modelo.

Dos revisiones sintéticas de la versión anterior detectaron que reconstruir una traza por separado podía seleccionar una observación o una fuente del Tesoro distinta aunque el componente redondease a la misma puntuación. En la presentación revisada, los detalles avanzados utilizan los operandos elegidos por el cálculo admitido del modelo y su reloj de evaluación, no una segunda selección basada en la fecha más reciente o una coincidencia de puntuación redondeada. Si no puede acreditarse la evidencia exacta, se retiene el detalle numérico. No se reescribe ninguna edición guardada.

Solo las trazas verificadas y admitidas deben mostrar la evidencia utilizada por una fórmula. Las fechas exactas de una transformación no afirman que estuvieran disponibles todas las observaciones del intervalo. Cuando la beta pública retiene entradas de fuentes, esta explicación no añade valores, fechas ni cifras derivadas reconstruibles de datos restringidos. La regla y el peso original del componente de crédito ausente se pueden consultar sin publicar sus entradas. Esta documentación no amplía la política de series públicas.

El gráfico anterior es una ilustración sintética, no datos de mercado observados. El laboratorio histórico sigue siendo retrospectivo; estas explicaciones de fechas no recuperan las versiones históricas que faltan ni reconstruyen lo que se sabía en ese momento. Consulta la [metodología histórica (EN)](HISTORICAL_LAB_20261228.md) y la [política de la beta pública (EN)](PUBLIC_BETA.md).

### Casos comprobados · 31 de diciembre de 2026

- Un caso de prueba público autorizado y fechado el **28 de diciembre** contenía un intervalo real del dólar de 91 días y uno del petróleo de 90 días. El ejemplo independiente de 182 días del diagrama es sintético.
- El comprobador independiente y finito de selección de fechas verificó **13.332 ventanas sintéticas de diagnóstico**: 7.672 referencias nominales de 90 días, 5.480 comparaciones interanuales diarias del Tesoro y 180 comparaciones mensuales de referencia, con cero discrepancias, consultas a proveedores o consultas a la base de datos. Reproduce desde el directorio del código con `node --import ./tests/loader.mjs tests/check-model-window-oracle.mjs`. Comprueba la selección de diagnóstico sobre datos de prueba, no la admisión pública ni la historia real del proveedor.
- Ocho casos de prueba locales de componentes en Chromium (EN oscuro y ES claro, a 320, 360, 768 y 1440 píxeles CSS) no mostraron desbordamiento horizontal de documento ni de tarjeta. Al abrirlos por teclado se mantuvo el foco y su contorno visible. Eran tarjetas SSR estáticas aisladas con el CSS existente, no pruebas del sitio completo ni de dispositivos físicos.
