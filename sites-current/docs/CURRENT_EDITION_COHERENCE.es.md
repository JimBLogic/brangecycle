# Coherencia de la edición actual

[English](CURRENT_EDITION_COHERENCE.md) · [Control de publicación](RELEASE_GATE.md)

Una edición histórica es un registro fijo; su última verificación no. Una edición manual nueva no debe apropiarse de la comprobación de otra edición, una nueva comprobación de la misma edición no debe esperar por una caché anterior y perder el almacenamiento nativo no justifica mostrar un índice actual cacheado.

```mermaid
flowchart TD
    A["Petición actual"] --> B["Leer edición nativa persistida y prueba exacta"]
    B --> C{"¿Lectura nativa válida?"}
    C -->|Sí| D["Adaptar datos inmutables validados (caché por hash limitada)"]
    D --> E["Aplicar prueba y fecha de corte de esta petición"]
    E --> F["Portada / ciclo / monitor / comparación / API actual"]
    C -->|No| G["Respaldo histórico o no disponible"]
    G --> H["Retener índice y comprobación actuales"]
    F --> I["HTTP actual: no-store; validador exacto y actualizado"]
    J["Edición histórica fijada"] --> K["Política de archivo y caché sin cambios"]
```

| Transición | Comportamiento actual esperado |
|---|---|
| Nueva edición manual sin prueba exacta | Retener índice compuesto de la nueva edición; nunca reutilizar el anterior. |
| Llega una comprobación válida de la misma edición guardada | La siguiente lectura autoritativa usa esa evidencia sin una caché de vista de 300 segundos. |
| Un intento posterior falla | Puede mantenerse la prueba anterior exacta que siga vigente; el fallo no crea nueva comprobación. |
| La prueba exacta alcanza 36 horas y después las supera | Apta en el límite; índice retenido inmediatamente al superarlo. |
| Dos filas de edición distintas comparten una fecha exacta | No aceptar esa fecha como identificador único; retener índice, prueba y comparación actuales. |
| Datos nativos no disponibles o inválidos | Sin índice actual certificado. Las observaciones archivadas que se pueden publicar siguen disponibles; la API macro puede devolver 503. |

**Implementación.** Cada petición lleva su propia lectura nativa, prueba exacta y reloj de proyección; una página macro la usa tanto para el índice como para el monitor. La comparación histórica utiliza la prueba actual capturada, sin volver a consultarla. La caché de adaptación, limitada a cuatro entradas por conexión, se identifica por el contenido completo relevante para la validación; no contiene prueba ni vista actual mutable y no reutiliza una validación tras retroceder el reloj. La caché de identificadores de archivo es independiente y no autoriza índices. La optimización de fechas conserva únicamente marcas temporales canónicas y vuelve a comprobar el corte en cada llamada.

Los endpoints de datos actuales, macro nativo, comparación y señales sin fijar una edición usan `Cache-Control: no-store`. Los validadores JSON actuales se evalúan después de leer y proyectar datos frescos. Una etiqueta de contenido idéntica puede devolver 304; una etiqueta antigua recibe la nueva representación. El helper actual no considera un comodín como validador de identidad. Las rutas históricas fijadas conservan su política de caché y permisos.

La página ya renderizada no es una transmisión continua. La comparación revalida, rechaza una prueba o un índice actual incompatibles y ofrece recargar explícitamente en vez de mezclar lecturas. Una petición independiente durante una transición real de la base de datos puede observar un estado persistido distinto; no se garantiza atomicidad entre todas las peticiones simultáneas ni ausencia de caché de navegación atrás/adelante del navegador.

## Reproducir

Desde `sites-current/` con las dependencias fijadas:

```sh
node --import ./tests/loader.mjs --test \
  tests/cache-transition-coherence.test.mjs \
  tests/current-route-render.test.mjs \
  tests/native-adaptation-memo.test.mjs \
  tests/date-validation-cache.test.mjs
npm run release:check
```

Estas pruebas sintéticas con LocalD1 no inician la recogida de datos de proveedores. Los datos de prueba, las fechas, las observaciones y los pesos del modelo no se sustituyen. Se debe comparar el rendimiento en frío y caliente sobre los mismos datos, recuento de consultas y alcance de prueba; la caché anterior en caliente con cero lecturas era insegura y no es una referencia de corrección alcanzable por sí sola. Los tiempos son diagnósticos locales, no una garantía de latencia en producción.

Una fecha exacta debe coincidir con una sola fila de edición persistida. Es un control de ambigüedad, no una unión criptográfica entre la prueba y el contenido: la alteración externa de una única fila queda fuera del contrato de inserción del runtime y requeriría diseñar una prueba vinculada al contenido. Los recuentos de cierre diario siguen describiendo su propio registro persistido, no la elegibilidad del índice actual.

La [arquitectura transitoria ABCM anterior](ABCM_SHARED_SOURCE.md) es un registro histórico fechado.
