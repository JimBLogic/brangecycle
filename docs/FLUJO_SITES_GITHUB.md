# Flujo de trabajo para Sites y GitHub

Aplica a cambios de producto, datos o código. No requiere instalar el paquete de Pocock, usar GitHub Actions ni crear automatizaciones.

## 1. Definir qué demostrar
- Cambio pequeño y reversible: redacta una frase de objetivo, qué debe quedar intacto y una comprobación observable. Empieza por la corrección mínima.
- Si afecta a datos, permisos, publicación o varias áreas: escribe una ficha antes de programar. Resuelve solo las dudas que cambien el resultado. Registra el motivo de una decisión difícil de revertir en la documentación que ya exista.
- Divide solo cuando haya piezas independientes y con propiedad clara. Una rama o worktree propio por pieza que toque código; no envíes dos personas o agentes a editar los mismos archivos.

## 2. Construir un trozo comprobable
Ubica el cambio mediante los documentos del proyecto y trabaja sobre su base correcta. Para un fallo, reproduce primero el síntoma con datos de prueba; luego corrige y prueba el comportamiento observable. Usa los comandos que declare ese repositorio. Prueba en el punto de entrada que usa la persona; si cambias la interfaz, comprueba el escenario original y el ancho afectado, y no atribuyas dispositivos que no probaste.

## 3. Revisar dos cosas distintas
- **Objetivo:** ¿el resultado hace lo que pediste? ¿Hay evidencia que cualquiera con acceso pueda comprobar?
- **Regresiones:** ¿rompió algo que debía quedar intacto? Comprueba los contratos afectados, privacidad, reversión y alcance. No incluyas secretos ni datos privados en el diff o la evidencia.

## 4. Separar revisión, publicación y verificación
- **GitHub:** rama y diff son una propuesta de código. No sustituyas la rama principal, no fuerces sincronizaciones y no presupongas que la rama del repo coincide con la fuente de Sites. Identifica la base de cada una. Si compartes el cambio, registra el commit y enlaza su diff. No actives Actions ni dependas de ellas.
- **Sites:** si se autoriza preparar una candidata, identifica la versión guardada y usa la privacidad existente. Guardar no publica. Antes de un despliegue autorizado, anota la versión anterior y cómo volver; después comprueba URL, acceso y comportamiento real. Un problema de datos no se da por resuelto porque una página responda.
- Cierra con **cambio, evidencia, pendiente**. Si un fallo se repite, añade una prueba o mejora una instrucción existente antes de añadir otro proceso.

## Ficha reutilizable
```text
Resultado que debe ver el usuario:
Fuera de alcance / qué queda intacto:
Base de trabajo (repo y commit / versión de Sites):
Prueba de aceptación y evidencia esperada:
Riesgo y forma de volver:
Estado: propuesta / probada / publicada / verificada.
Pendiente o decisión del propietario:
```

## Ejemplo ya aplicado: cierre macro de BrangeCycle
- Resultado: edición nativa persistida con compuesto finito y al menos 70 % de peso utilizable. Un 200 sin edición coincidente no verifica el cierre.
- Fuera de alcance: reactivar ABCM, forzar otra recuperación, importar históricos, cambiar acceso o publicar.
- Evidencia: estado nativo y lectura de la edición correspondiente. Casos de prueba: edición parcial, respuesta sin persistencia y recuperación sin duplicados. Si está disponible en este checkout, usar `$verificar-edicion-diaria`; si no, acudir a la documentación y pruebas de operación ya existentes. No instalar una skill externa para desbloquearlo.

Adaptación de [Matt Pocock: skills](https://github.com/mattpocock/skills) y [la entrevista con NetworkChuck](https://www.youtube.com/watch?v=mU8WKII1gpk).
