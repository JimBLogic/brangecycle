# R94 · Integración de rutas reales (candidata aislada)
[English](REAL_SURFACES_R94.md)

Este borrador continúa R93 #44 (b21e0e11). El comportamiento predeterminado sigue siendo compatible con v91. No autoriza base de datos alojada, despliegue, consulta a proveedores, migración automática ni cambio del modelo. La variable local explícita `BRANGE_R94_MODE=local-read-only` está desactivada por defecto; no proviene de entradas públicas.

## Un contrato, no una captura global
Portada y Monitor comparten el lector persistido real y un observador privado con evidencia, reloj congelado y fila exacta. La misma lectura sirve salud e inspección de recuperación. Cada petición captura su propia evidencia; solo se garantiza coherencia para la misma edición capturada. La proyección pública puede sanear, normalizar y recalcular elementos visuales: la prueba de contenido se limita a la fila guardada. Si recuperar observaciones anteriores altera la vista, no se hereda la prueba. La comparación diaria de portada usa la fila privada recibida, no otra consulta por fecha. Una prueba ausente, inválida, ambigua, caducada o modificada no hereda comprobaciones antiguas. Los registros anteriores a la activación solo prueban coherencia temporal.

El modo local evita escrituras de archivo y creación de respaldos y bloquea la recogida y recuperación nativas. La condición de prueba para recuperación no autoriza ejecutarla; el modo experimental siempre indica recuperación real no elegible. `temporalDayClosed` distingue el cierre temporal de `dayClosed`, referido a la prueba actual. El horario normal sigue basado en el cierre temporal; no es autorización para recoger datos. Una comprobación del día anterior puede seguir vigente durante 36 horas sin acreditar el cierre de hoy. Salud y recuperación exponen estado saneado, nunca fila, credenciales ni huella interna. El calendario histórico sigue siendo un registro temporal independiente.

## Dos presupuestos separados
El lector R93 captura una fila exacta; la vista real conserva la ventana de recuperación existente de hasta ocho filas. R94 no afirma que la petición entera lea una sola fila. El SQL suprime las filas que superan presupuesto antes de proyectarlas (1,9 MB por fila, 7,6 MB agregados, sin recurrir a una fila anterior al excederlo). La prueba R93 tiene presupuesto separado. Son límites sobre campos proyectados/admitidos, no sobre E/S, red, CPU o memoria completa. Un control ficticio válido midió una fila de 26.764 bytes UTF-8 por petición; siete peticiones independientes.

## Validación local
- Portada/Monitor SSR reales EN/ES, salud pública, inspección de recuperación, planificación de solo lectura y bloqueo directo: 11/11 casos SQLite. Válida, alterada con mismo reloj, recibo ausente, esquema ausente, temporal legado, derivada, día anterior vigente, caducada, límite por fila y total, y fallo de adaptación pública (sin prueba atribuida a una vista ausente). Cero escrituras y consultas a proveedores.
- Workerd/D1 real local: cuatro casos, 24 llamadas a funciones de API (datos/salud/inspección/check/recuperación/POST). Estado completo de tablas conservado. Válida, alterada, recibo ausente y esquema ausente.
- Typecheck verde. UI alojada, geometría móvil, D1 alojado y despliegue **no comprobados**. No promover sin reconciliar rama original de Codex, controles completos y revisión separada de esquema y despliegue.

Reproducir en `sites-current`: `node --import ./tests/loader.mjs --test tests/prospective-real-surfaces.test.mjs`, `node research/prospective-integrity/real-surfaces-workerd.mjs`.
