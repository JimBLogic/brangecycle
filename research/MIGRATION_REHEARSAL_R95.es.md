# R95 · Ensayo desechable de migración y reversión
[English](MIGRATION_REHEARSAL_R95.md)

Prototipo de investigación sobre R94 `9e476f8713cc8c4fdad0bef3c3622864dd52daab`. Sin migración automática ni acceso a base de producción. Reutiliza el esquema R92 exacto; no altera modelo, datos reales, rutas ni horario.

## Secuencia
1. Comparar esquema y datos nativos con referencia independiente conservada. Detener escritores activos, incluidos propietarios de lease sin resolver o caducados e intentos en ejecución de cualquier modo. Sin limpieza automática.
2. Avance: seis instrucciones DDL aditivas y una comprobación de quietud dentro de la transacción, sin inserción en caso válido. Sin IF NOT EXISTS ni reparación silenciosa. Los registros e índices nativos permanecen intactos.
3. Antes de activar, exigir fecha UTC canónica; rechazar intentos que alcancen o crucen la activación, relojes inválidos, propietario sin resolver, intentos en ejecución o recibos existentes. Registrar la **intención de activación antes de emitir** la transacción en un testigo independiente. La incertidumbre no permite revertir. El marcador de la base se crea de forma atómica; no se rellenan recibos históricos.
4. Solo un entorno independientemente acreditado como nunca activado puede intentar reversión de esquema: la condición de aborto en la transacción requiere ausencia de activación, recibos reservados o confirmados y quietud. Eliminar únicamente las tres estructuras de investigación (tablas e índice explícito; los índices de tabla desaparecen con ella). Verificar esquema y datos exactos frente a la referencia conservada.
5. Tras activación o intención incierta, detener escrituras automáticas y conservar evidencia; no borrar activación/recibos ni volver a un lector anterior que pueda tratar nuevas pruebas como legado temporal. Desactivar operación no equivale a revertir destructivamente el esquema. Resultado inesperado o acuse ausente exige investigación y lectura independiente, sin reintento ni afirmaciones.

`FixtureWitness` y el testigo del ensayo D1 simulan un estado local. **No son testigos externos persistentes ni autenticados**. Un plan real deberá vincular historial independiente de activación, huellas de esquema, copias, identidad exacta de cuenta y binding, autorización y procedimiento de recuperación. Los datos mutables por sí solos no prueban que nunca se hayan borrado activación y todos los recibos. Los fallos simulados no prueban cortes eléctricos ni comportamiento alojado.

## Resultados locales
- Python SQLite: 16/16 casos, interrupción de las siete instrucciones de avance y cuatro de reversión, ida y vuelta exacta preactivación, esquema parcial/avance duplicado, quietud, relojes inválidos o que alcanzan el límite, activación sola, recibos reservados y confirmados, testigo independiente incierto o con intención de activación. Comparación de esquema y tablas completas en rechazos.
- Workerd/Miniflare D1: 16 escenarios, 26 grupos comprobados; siete instrucciones de avance y cuatro de reversión. Batch D1 local real con DDL y errores dentro de la transacción; escritor R92 de cinco instrucciones confirmado y huella exacta leída. Registros nativos intactos en avance/activación; esquema y datos exactos en rechazos e ida/vuelta.
- Migración alojada, testigo externo, recuperación de copia y puesta en producción no validados.

Reproducir desde raíz:
```sh
(cd research/prospective-integrity/writer && python3 -B -m unittest -v test_migration_rehearsal)
(cd sites-current && node research/prospective-integrity/migration-workerd.mjs)
```
El segundo comando usa Wrangler fijado en esta copia del proyecto. Sin credenciales remotas.

Suplemento local de copia: dos pruebas en `test_backup_rehearsal.py` comparan volcados exactos y controles de integridad tras restaurar copias SQLite desechables, incluida la negativa a revertir una copia marcada y restaurada. La copia/restauración alojada sigue sin verificar.
