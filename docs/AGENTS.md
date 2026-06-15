# Decisiones de arquitectura — `cvz` / `dev-tools`

Memoria de los **porqués** del repo, para que las herramientas futuras no
reabran debates ya cerrados. No es un `AGENTS.md` always-on de comportamiento:
las herramientas de este repo son de **acción** (skills/comandos), no reglas de
estilo. Esto documenta decisiones, no instrucciones permanentes.

## Identidad

- **Marketplace:** `cvz` (iniciales de Carlos Villuendas Zambrana). Catálogo.
- **Plugin:** `dev-tools`. Caja de herramientas genérica y de propósito amplio.
- `handoff` es la **primera de muchas** herramientas, no el tema del repo.

## Decisiones

### Descubrimiento por convención, manifiestos solo-metadatos
Los componentes se descubren por carpetas (`skills/`, `agents/`, `commands/`,
`hooks/`). Los manifiestos nunca los enumeran. **Por qué:** añadir la herramienta
N+1 no debe tocar un archivo central ni provocar conflictos de merge. Es lo que
permite escalar a docenas de componentes.

### Nombres por función, no por prefijo
`handoff`, no `dev-tools-handoff`. **Por qué:** el namespacing lo da Claude Code
vía el plugin (`/dev-tools:handoff`); prefijar sería ruido porque `dev-tools` es
genérico, no un dominio.

### Versión por plugin, fuente de verdad en `plugin.json`
No una versión global del marketplace. **Por qué:** `cvz` puede crecer a varios
plugins con ciclos de vida distintos. El smoke test verifica que
`marketplace.json` no quede desfasado respecto a `plugin.json`.

### Testing con `node:test`, cero dependencias
`tests/marketplace.test.js` es un loop sobre los manifests y las carpetas.
**Por qué:** atrapa el ~80% de fallos de empaquetado (rutas rotas, frontmatter
ausente, nombre != carpeta, versión no pinneada) sin añadir `jest` ni un árbol de
dependencias a un repo que debe permanecer ligero.

### Solo-Claude-Code (de momento)
Se descarta la maquinaria multiplataforma de la referencia `ponytail` (copias de
reglas para Cursor/Windsurf/Cline/Kiro/Copilot, abstracción de salida de hooks
por plataforma, doc de portabilidad de 13 hosts, benchmarks con promptfoo).
**Por qué:** sin esos hosts no hay drift que vigilar; copiarlos sería plantilla
vacía y over-engineering. El *principio* anti-drift sí se reutiliza, vía el test.

## Patrones diferidos (adoptar cuando haga falta, no antes)

- **`skills/help/`** (índice de descubribilidad): al llegar la 2ª-3ª herramienta.
- **`hooks/lib/`** (fontanería compartida: rutas `~/.claude`/`CLAUDE_CONFIG_DIR`,
  flag-files de estado, saneado de stdin JSON, una única función de salida): solo
  cuando exista el primer hook real.
- **Resolución de config en cascada**: cuando una skill requiera config de usuario.

Ver el plan completo en [`PLAN-MIGRACION.md`](./PLAN-MIGRACION.md).
