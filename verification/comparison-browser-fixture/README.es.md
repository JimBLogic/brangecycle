# Fixture aislado del comparador en navegador

[English](README.md)

Utiliza los componentes reales Comparison, LocaleLink y DailyReadingPanel de un checkout suministrado de BrangeCycle, compilados con React y esbuild fijados e instalados allí. Las respuestas y los retrasos son sintéticos. No importa datos de proveedores ni despliega nada; fetch simulado solo permite la ruta local del comparador. Es renderizado real en navegador de un componente aislado, no una prueba del Site completo, un registro del router del framework ni una validación de datos operativos.

1. Prepara el checkout exacto revisado de BrangeCycle y sus dependencias fijadas según la guía raíz.
2. Ejecuta desde la raíz del espejo GitHub (el directorio de salida no debe existir):

```sh
node verification/comparison-browser-fixture/build.mjs sites-current ./comparison-fixture-local
```

El mismo comando funciona desde PowerShell o Bash con Node y dependencias ya instaladas. No instala automáticamente componentes. La compilación registra hashes de entradas y salida. Sirve `dist` con un servidor estático local de confianza que ya tengas, o la vista previa local gestionada de Sites (`sites-preview start <directorio-de-salida-absoluto>`, si está disponible). No registres ni publiques un Site para la prueba. Si no se puede acceder a la vista previa, registra la limitación.

3. En el navegador real, abre la vista previa local. La selección confirmada inicial es Edición anterior. Inyecta una restauración de servidor semanal obsoleta: la dirección no cambia. La candidata debe mostrar Edición anterior, ocultar temporalmente la referencia incorrecta y estabilizarse en el 30 de diciembre. Una restauración con SSR coincidente no debe crear una petición. Dispara el evento externo de ubicación semanal: selección y referencia deben estabilizarse en el 24 de diciembre. Simula pageshow hacia edición anterior: compara selección y enlace de idioma con la dirección.
4. Selecciona día, semana, edición anterior y atrás/adelante rápidamente. La respuesta semanal lenta simulada ignora deliberadamente la cancelación; solo puede renderizarse el último periodo. La edición anterior pendiente debe mostrar Comparando. Para una fecha personalizada inválida se mantiene la elección confirmada y no se envía petición. Una fecha válida se confirma, y pulsar de nuevo el mismo periodo válido revalida sin otra entrada idéntica en el historial.
5. La ruta local `/mobile.html` incrusta el componente aislado con anchos de 320 y 360 píxeles CSS. Comprueba únicamente el diseño estrecho en navegador, no un teléfono físico, el Site completo ni un navegador móvil real.

La interacción de historial en producción requiere verificación independiente. Conserva cada resultado y fallo observado; no infieras la causa de la incidencia en el framework ni la ausencia futura de carreras a partir de este fixture.
