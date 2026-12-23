# BrangeCycle · mobile-first, panoramas y OrangePulse

29 de octubre de 2026. **DEGRADED: candidata implementada y validada en el alcance indicado; pendiente de autorización de publicación, métricas de campo y pruebas físicas.**

## Referencia y problemas detectados

Base Sites 31, fuente `5abc98538f727616996df0ed859a497f44b761df`. React 19, Vinext/Vite, Worker y D1; se conservan ABCM, modelos, unidades, endpoints, idiomas y acceso privado. La limpieza del entorno eliminó el borrador no guardado del día 28; los cambios se reconstruyeron sobre la fuente canónica.

- `Privacidad` construía un enlace con la clave inexistente `scene-cycle`. La referencia HTTP productiva devolvió 500; la página local corregida renderiza y enlaza al Radar real en ES/EN.
- Las panorámicas originales habían perdido protagonismo y su contraste de día/noche.
- Los chips tenían mínimo de 38px; faltaba tratamiento explícito de safe areas y viewport-fit.
- La gráfica densa generaba un círculo DOM por observación; las lecturas de comparación/Radar carecían de cancelación al desmontar.
- La primera aproximación a OrangePulse era un punto expansivo. Se sustituye por un halo periférico según la definición final del usuario.

## Implementación

1. Montañas originales `summit` en portada y planeta original `bitcoin-world` en Bitcoin. Se conservan ambos pares claro/oscuro y las ilustraciones nuevas del resto de secciones. No se generan nuevos rasters.
2. CSS nuevo separado y mobile-first: texto sobre la escena en móvil vertical, panorámica detrás de copy con velo contrastado en pantallas mayores, composición compacta en horizontal. Srcsets AVIF/JPEG 480/960/1440, geometría reservada y carga diferida donde ya correspondía.
3. Márgenes fluidos desde 320px, safe areas, viewport-fit=cover sin bloquear zoom, controles de 44px, menús con dvh y fallback vh, scrollbar móvil oculto manteniendo swipe/teclado, foco de importación de archivos y wrapping de textos largos.
4. Gráficas densas mantienen todos los puntos en trazados, selección por fecha, tabla y API. Por encima de 90 puntos solo se omiten círculos decorativos; la observación seleccionada permanece marcada. AbortController cancela comparaciones al desmontar y consultas Radar obsoletas.
5. OrangePulse compartido: capa transparente que copia el rectángulo y radio del control, sombra cálida #F7931A, subida aproximada de 129ms y salida de 251ms. Opacidad animada únicamente; centro sin relleno, sin escalado ni ripple. Se mantiene un solo halo y se cancela al hacer scroll, resize, pointercancel, cambiar visibilidad o preferencia de movimiento. Mouse/pointer y activación de teclado no duplican pulsos. Reduced-motion usa señal estática de 140ms con un único timer cancelable: funciona aunque el CSS global suprima animaciones con !important. Foco accesible independiente. Sin dependencias nuevas, telemetría, sonido, vibración ni retrasos de navegación.
6. AGENTS.md conserva los criterios de diseño y la prohibición de publicar sin autorización explícita.

## Archivos

- `app/layout.tsx`, `app/globals.css`: viewport y sistema compartido.
- `components/orange-pulse.tsx`, `lib/orange-pulse.ts`: ciclo de vida y feedback delegado.
- `styles/interaction-landscapes.css`: tokens, panoramas y adaptación.
- `components/pages.tsx`, `components/brand-art.tsx`, `lib/art-policy.ts`: reutilización de imágenes y corrección de privacidad.
- `components/chart.tsx`, `components/local-radar.tsx`: reducción DOM y cancelación de lecturas.
- `tests/overview-render.test.mjs`, `tests/ux-stability.test.mjs`: regresiones afectadas.
- `evidence/ux-20261029/`: resultados, benchmark, referencia HTTP y harness de QA fuera de public.

## Evidencia y resultados

- **116/116 pruebas PASS**, TypeScript PASS y build de producción PASS.
- Chrome de escritorio, iframes del mismo origen como viewports CSS: **36 casos** para portada/Bitcoin, dos temas y 320×740, 390×844, 568×320, 844×390, 768×1024, 1024×768, 1440×900, 2560×1440 y 3840×2160. Se verificó el tema efectivo, un h1 y ausencia de scroll horizontal de documento; copy dentro del hero.
- **18 casos** adicionales: nueve páginas a 320 y 768px, sin overflow de documento y con un h1. Portada, ciclo, señales, academia, Radar, estado, privacidad, metodología y fuentes.
- Filtro M2: 1 resultado tras activación de teclado, menú Más abierto con Enter y cerrado con Escape. Se observó creación y limpieza del halo; geometría de un control real de 44×44px y radio de 8px. La primera interacción se verificó después de completar hidratación, no solo sobre HTML SSR.
- Unit tests de teclado/pointer sin duplicación, disabled, un solo halo en interacción rápida, scroll, limpieza y timer estático de reduced-motion.
- Benchmark local Node 24, SSR, 1200 observaciones sintéticas y ventana inicial de un año, warm-up y 15 renders: círculos **367→1**, HTML **52.102→19.267 bytes (-63,0%)**, mediana SSR **14,18→5,14ms**. Trazados conservados. No equivale a FPS, INP ni rapidez de un dispositivo real.

## Límites y pendientes

No se han medido LCP, INP ni CLS de campo. No se afirma alcanzar 2,5s / 200ms / 0,1 ni 60FPS. La referencia GET remota sin normalización tardó 16.261ms en portada y 9.986ms en señales; incluye red y lectura completa, una muestra por ruta. No prueba por sí sola la causa ni permite trasladar el benchmark de SSR a producción. Debe investigarse el tiempo de servidor/caché antes de certificar carga inicial.

No se han usado dispositivos físicos Android/iOS, Safari/WebKit, consolas, gamepad, hardware modesto ni lectores de pantalla. Reduced-motion se valida mediante pruebas de ciclo de vida y CSS; no mediante una preferencia de sistema emulada en el navegador. Safe areas y teclado virtual requieren comprobación física. El objetivo WCAG 2.2 AA no constituye una certificación.

La vista previa usa D1 local vacía y presenta estados de ausencia honestos; no se rellenan datos ficticios. La validación de gráficos con datos corresponde a fixtures/pruebas. No se modificaron fórmulas, políticas de fuentes, contratos de datos ni dependencias. Solo se hicieron GET de referencia productiva, que conservan el comportamiento de caché existente del Site; no se ejecutó ningún POST ni job de ingesta. No hay cambios en ABCM, CyberDailyLog o GitHub.

La candidata se debe guardar sin deploy. Producción permanece en v31 y su fallo de privacidad sigue pendiente de publicar la corrección. La publicación por push está desactivada. El harness de QA no forma parte de los recursos públicos de la candidata.
