# R93 · Prueba actual acotada y observaciones históricas paginadas

[English](SCALABLE_INTEGRITY_R93.md)

Investigación derivada de R92, commit 108f2d19. No se modifican rutas activas, migraciones, datos, modelo, algoritmos, puntuaciones, proveedores ni despliegue.

- Edición actual: hasta dos candidatos de metadatos de las últimas 48 horas, una captura atómica de fila/intento/recibo, segunda lectura de metadatos y último intento de cualquier modo (cuatro consultas en el caso válido). Se selecciona por inicio más reciente antes de verificar; no hay retorno a una prueba anterior si falla. Se mantiene la vigencia de 36 horas y la ventana Madrid. Recuperación solo como precondición.
- Prueba válida para los bytes capturados. Una vista construida por separado debe cotejar también el resumen interno mediante `visibleRowMatchesCapture`; una vista derivada no sirve. El resumen y cursor internos no son respuestas públicas ni firmas.
- Histórico: 28 ventanas Madrid con cambio horario, reloj de corte fijo; cuatro intentos y un quinto registro de metadatos para detectar continuación. Orden estable por inicio e identificador descendentes. Relee metadatos, comprueba filas repetidas dentro de la página. Estados separados de contenido verificado, temporal, retenido y desconocido. Completar la enumeración no certifica el contenido; los desconocidos hacen complete=false. Los recuentos se refieren a intentos de esa página, no a días ni porcentajes globales.
- SQL omite bytes de filas sobredimensionadas y duplicadas. 1,9 MB por intento y 7,6 MB admitidos por página como máximo; no garantiza tráfico, memoria, CPU o I/O. Una página descartada conserva contadores de trabajo observado, sin prueba aceptada.
- El corte fijo no impide inserciones retroactivas o modificaciones entre páginas. El cursor interno es navegación, no una prueba firmada ni una instantánea global.

Prueba Node/SQLite con 28 ediciones ficticias de ~582 KB y 65 fallos empatados: 93 intentos, 24 páginas; la edición actual sigue necesitando una lectura de bytes y cuatro consultas. También se comprobaron cambios, cursor inválido, recibo ausente, vista derivada, prueba desconocida con metadatos estables, edición repetida, reloj congelado y cambio horario. Miniflare/workerd D1 local con 28 recibos ficticios enlazados: 582.093 bytes admitidos actuales, 16.298.622 históricos en siete páginas; fila sobredimensionada retenida. Son mediciones sintéticas, no rendimiento ni datos reales.

Pendiente: cotejo de la rama original de Codex, integración de las superficies reales con el mismo contenido capturado, navegación pública sin datos internos, revisión de índices/migración y D1 alojado, cierre natural y navegador. No publicar ni fusionar sin revisión.
