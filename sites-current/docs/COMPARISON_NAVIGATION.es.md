# Navegación del comparador · la URL y la evidencia deben coincidir

[English](COMPARISON_NAVIGATION.md) · [Coherencia de la edición actual](CURRENT_EDITION_COHERENCE.es.md)

El comparador de portada elige una referencia histórica para la **edición actual ya mostrada**. No representa una nueva observación económica. En v87, una navegación rápida atrás/adelante en la portada inglesa podía seleccionar primero la edición anterior correctamente y, después, volver al periodo semanal mientras la dirección seguía siendo la misma. Se reprodujo en una sesión real de Chrome de escritorio; el índice y el peso actuales no cambiaron. La secuencia de control en español pasó. No se capturó el orden interno de los eventos del router, por lo que no se afirma que Vinext sea la causa.

```mermaid
flowchart TD
    A["URL / historial / restauración de página"] --> B["Comparación confirmada y permitida"]
    C["Fecha personalizada incompleta"] --> D["Borrador local; se mantiene el periodo confirmado"]
    D -->|Fecha anterior válida| B
    B --> E{"¿Lectura SSR o consultada coincide con selección y prueba actual?"}
    E -->|Sí| F["Mostrar referencia, fechas y comparación"]
    E -->|No| G["Ocultar referencia incompatible; consultar con no-store"]
    G --> H{"¿Sigue siendo última selección y prueba actual exacta?"}
    H -->|Sí| F
    H -->|No| I["Descartar respuesta antigua u ofrecer recargar"]
```

- La dirección del navegador es la autoridad para la comparación confirmada; SSR aporta su estado inicial. Un árbol de servidor restaurado con una comparación obsoleta debe reconciliarse con la dirección real. Se observan atrás/adelante, la restauración de página y el evento propio de ubicación del comparador sin modificar globalmente el historial.
- El control seleccionado y la referencia visible se vinculan a opción, fecha e identidad de edición/prueba/modelo actuales. Una respuesta o restauración antigua no puede mostrar otro periodo; una comparación pendiente oculta la referencia antigua. Cada petición tiene señal de cancelación y solo se acepta si coinciden generación y evidencia. Sin animación forzada, sondeo ni ingesta.
- Una fecha personalizada solo se confirma cuando es un día válido anterior a la edición. Mientras se edita una fecha incompleta o inválida, la opción anterior sigue seleccionada y su comparación no cambia. Edición anterior no necesita fecha y muestra «Comparando…» durante la espera.
- Pulsar un periodo válido ya seleccionado lo revalida explícitamente sin duplicar una entrada idéntica del historial. Los datos iniciales del servidor que coinciden no necesitan una segunda consulta del cliente. Si cambia la prueba actual, se debe recargar antes de mezclar evidencias.
- El enlace de idioma observa los mismos eventos de ubicación; no propaga parámetros ajenos al cambiar de idioma.

## Reproducir

Desde el checkout exacto con sus dependencias fijadas:

```sh
node --import ./tests/loader.mjs --test tests/comparison-controller.test.mjs tests/comparison-location.test.mjs tests/comparison-day.test.mjs tests/current-route-render.test.mjs
npm run release:check
```

La prueba del controlador utiliza los manejadores reales del componente con un dispatcher React aislado y servicios de navegador/fetch en memoria. Es un ensayo sintético de regresión, no un navegador. Verifica por separado atrás/adelante y respuestas tardías en un navegador real; comprueba que idioma, URL, control y referencia mostrada coinciden al estabilizarse. Prueba una fecha personalizada inválida, el control de edición anterior y evidencia ausente o cambiada. Un fixture CSS de ancho estrecho no equivale a un móvil físico ni a una prueba de todo el Site.

Esta corrección de navegación no implica ningún cambio en las fórmulas, los derechos de proveedores, los pesos, los informes históricos, los contratos de la API, los datos guardados, el horario de ingesta ni la fecha de un cierre natural.
