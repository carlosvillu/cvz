# Ejemplo: `handoff` con una feature a medias

## Escenario

Estás implementando paginación en un endpoint y el contexto de la sesión se está
llenando. La lógica del caso normal funciona, pero la última página parcial aún
no se maneja. Quieres cerrar la sesión sin perder el hilo para retomarla mañana
con un agente fresco.

## Invocación

```
/dev-tools:handoff
```

o simplemente: *"guarda el contexto, lo retomo luego"*.

## Resultado

La skill reúne el estado real con git (solo lectura) y escribe un documento en
`.claude/handoffs/handoff-<timestamp>.md`. Su única salida en el chat es la ruta
del archivo. El documento generado tiene esta forma (abreviado):

```markdown
# Handoff: Paginación del endpoint /items — 2026-06-15 18:40

> ⚠️ Trabajo sin commitear en src/api/items.ts. Revisa antes de continuar.

## Objetivo
Añadir paginación por cursor al endpoint /items para que el cliente móvil deje
de cargar la lista completa.

## Estado actual
El caso normal (página llena → cursor al siguiente bloque) funciona y tiene test
verde. Se cortó en el manejo de la ÚLTIMA página parcial: en `items.ts:88` el
cursor se calcula asumiendo bloque completo, devuelve un cursor que apunta a
vacío.

## Decisiones tomadas
- **Cursor opaco (base64 del id+timestamp)** en vez de offset numérico.
  Por qué: el offset se desincroniza si se inserta mientras paginas.
  Descartado: paginación por número de página (mismo problema de inserción).

## Archivos relevantes
- `src/api/items.ts:L40-L88` — lógica de cursor; falta el caso de página parcial.
- `src/api/items.test.ts:L24` — test del caso normal (verde).

## Próximos pasos
- La última página parcial aún devuelve un cursor no-nulo; debería ser null
  cuando el bloque devuelto es menor que el tamaño de página.

## Prompt para retomar
Estás retomando la paginación del endpoint /items. […]
Antes de actuar, lee con la herramienta Read todos los archivos de la sección
'Archivos relevantes'. Después espera mis instrucciones.
```

El sucesor abre ese archivo en una sesión nueva, lee los punteros, y continúa
sin redescubrir nada.
