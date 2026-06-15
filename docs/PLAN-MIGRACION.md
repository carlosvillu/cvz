# Plan de migración: `cvz` / `dev-tools` — de una skill a un marketplace que escala

> Referencia de calidad: `DietrichGebert/ponytail`. Objetivo: igualar su solidez estructural, **adaptada a un repo solo-Claude-Code** y diseñada para crecer a docenas de componentes.

---

## 1. Visión

Este repositorio es **el repositorio de DevTools de Carlos Villuendas Zambrana**.

- **Marketplace:** `cvz` (iniciales de Carlos). Es el catálogo público.
- **Plugin:** `dev-tools`. Es una **caja de herramientas de desarrollo genérica y de propósito amplio** — NO está atada a ningún dominio ni a ninguna skill concreta.
- **Estado hoy:** una sola skill, `handoff`. Pero `handoff` es **la primera de muchas**. Vendrán más skills, subagentes (`agents/`), comandos (`commands/`) y hooks (`hooks/`).

La consecuencia de diseño es la regla rectora de todo este plan:

> **El repo debe escalar a docenas de componentes sin tocar ningún manifiesto central.** Todo se descubre por convención de carpetas. `plugin.json` y `marketplace.json` solo llevan **metadatos**, nunca enumeran componentes.

Cualquier decisión que viole esa regla (enumerar skills en un manifiesto, prefijos redundantes, un workflow por componente) se rechaza, aunque ponytail la haga, porque ponytail es **un único plugin de dominio** y `dev-tools` es **una caja de herramientas multi-skill**.

---

## 2. Estructura de carpetas objetivo

Claude Code descubre componentes por convención. Fijamos esta convención **ahora** (con una sola skill) para que la skill número 30 sea "crear una carpeta", sin merges conflictivos en un archivo único.

```
cvz/  (repo)
├── .claude-plugin/
│   ├── marketplace.json        # metadatos del marketplace cvz + lista de plugins
│   └── plugin.json             # metadatos del plugin dev-tools (SOLO metadatos)
├── skills/
│   └── <nombre>/SKILL.md       # una carpeta por skill, kebab-case == name del frontmatter
│       └── examples/           # (opcional) recursos propios de la skill
├── agents/
│   └── <agente>.md             # un subagente por archivo, kebab-case
├── commands/
│   └── <comando>.toml          # un slash-command por archivo (formato Claude Code)
├── hooks/
│   ├── hooks.json              # declaración de hooks (cuando exista el primero)
│   ├── <hook>.js               # entrypoints FINOS
│   └── lib/                    # fontanería compartida (ver Fase 3, NO crear hoy)
├── docs/
│   ├── CONTRIBUTING.md         # fija la convención + plantilla de cada componente
│   └── AGENTS.md               # decisiones de arquitectura del repo (ver §6)
├── examples/
│   └── <skill>-<caso>.md       # casos de uso reales, molde uniforme
├── tests/
│   └── marketplace.test.js     # smoke test de manifests (node:test, cero deps)
├── scripts/                    # utilidades de mantenimiento (release, validación local)
├── .github/
│   └── workflows/test.yml      # un único job de CI
├── README.md                   # gancho + tabla de skills + instalación
├── LICENSE
└── package.json                # solo para `npm test` (sin publicar a npm)
```

### Convenciones de nombres (pensadas para docenas de componentes)

1. **Nombres por FUNCIÓN, no por prefijo de plugin.** La skill se llama `handoff`, no `dev-tools-handoff`. El namespacing real lo da Claude Code vía el plugin (`/dev-tools:handoff`). Prefijar sería ruido, porque `dev-tools` es genérico, no un dominio.
2. **Carpeta == `name` del frontmatter == kebab-case.** Sin excepciones. El test lo verifica.
3. **Skills variantes se definen por referencia.** Si una skill futura es "como `review` pero sobre todo el repo", se describe así explícitamente y se añade una sección `## Límites` que la separa de sus hermanas, evitando colisiones de triggers.
4. **Una sola carpeta por tipo de componente.** Nada de subcarpetas por dominio dentro de `skills/` hasta que haya una necesidad real (YAGNI).

---

## 3. Plantilla estándar de `SKILL.md`

`handoff` **ya es el modelo a seguir** (description con `Triggers:`, voz en 2ª persona, `Notas de diseño` con "fuera de alcance"). Lo elevamos a plantilla de referencia del repo, documentada en `docs/CONTRIBUTING.md`:

```markdown
---
name: <kebab-case, == carpeta>
description: <propósito en 1-2 frases>. Triggers: "<frase literal>", "<frase literal>", … (5-10 frases que el usuario diría, incluyendo el comando slash).
license: MIT        # opcional
---

# <Nombre>

<Rol/objetivo en 2ª persona: "Capturas…", "Generas…">

## Procedimiento
1. …
2. …
(o una tabla de modos)

## Formato de salida
<Salida fija y citable>

## Notas de diseño
### Fuera de alcance / opt-in
- …
```

**Reglas duras:**
- El frontmatter lleva **solo** `name` + `description` (+ `license` opcional). La `description` es el motor de matching del modelo.
- **NO** inventar un campo `triggers:` aparte: el harness lo ignora. Los triggers van **dentro** de la `description`.
- El bloque "Fuera de alcance" evita que cada skill nueva reabra debates ya cerrados (anti-scope-creep).

---

## 4. La skill de descubribilidad: `help` (patrón `ponytail-help`)

El problema central de un marketplace que escala es el **descubrimiento**: sin un índice, una skill solo se invoca si el usuario ya sabe el trigger exacto.

**Componente:** `skills/help/SKILL.md`, invocable como `/dev-tools:help`.

- Tarjeta **one-shot, sin estado**, en español.
- Contenido: una **tabla `Skill | Trigger | Qué hace`** de TODAS las herramientas del plugin, más un bloque corto de "cómo instalar/actualizar el marketplace `cvz`".
- **Regla de mantenimiento (documentada en `CONTRIBUTING.md`):** todo PR que añada una skill/comando/agente **DEBE** añadir su fila a esta tabla y a la del README.

> **Cuándo crearla:** es **prematura con una sola skill**. Se crea en cuanto llegue la **2ª–3ª** herramienta. Por eso vive en la Fase 2, no en la 1.

---

## 5. Fases incrementales

### Hito 1 — Cimientos mínimos (escalabilidad garantizada por test)

Objetivo: que añadir la skill N+1 sea trivial y que un manifiesto roto nunca llegue a `main`.

| Tarea | Archivos | Acción |
|---|---|---|
| Crear esqueleto de carpetas vacías con `.gitkeep` | `agents/`, `commands/`, `hooks/`, `docs/`, `examples/`, `tests/`, `scripts/` | crear |
| Documentar la convención y la plantilla de `SKILL.md` | `docs/CONTRIBUTING.md` | crear |
| **Smoke test de manifests** (ver abajo) | `tests/marketplace.test.js` | crear |
| Script de test sin dependencias | `package.json` (`"test": "node --test"`) | crear |
| Afinar manifiestos (ver §7) | `.claude-plugin/marketplace.json`, `plugin.json` | editar |

**`tests/marketplace.test.js`** (con `node:test` nativo, cero dependencias — `jest` sería over-engineering). Diseñado como **loop** sobre los manifests, así que la skill 30 se valida sola:

- `JSON.parse` de `marketplace.json` y `plugin.json` (válidos).
- Cada `plugins[].source` apunta a una ruta que **existe** (`fs.existsSync`).
- Cada `skills/*/SKILL.md` tiene frontmatter con `name` **== nombre de la carpeta** y `description` **no vacía**.
- Toda ruta de `commands/`, `hooks/hooks.json` y `agents/` referenciada **existe en disco**.
- `version` de cada `plugin.json` cumple `^\d+\.\d+\.\d+$` (sin refs flotantes).

> ROI máximo desde el día 1: atrapa el ~80% de fallos de empaquetado (manifiesto que apunta a archivo renombrado, `SKILL.md` sin frontmatter) con `fs.existsSync` + `JSON.parse` + parseo de frontmatter.

### Hito 2 — Calidad (CI, descubribilidad, docs vendedoras)

| Tarea | Archivos | Acción |
|---|---|---|
| **CI con GitHub Actions** (un único job) | `.github/workflows/test.yml` | crear |
| Skill **`help`** (cuando haya ≥2-3 skills) | `skills/help/SKILL.md` | crear |
| README con gancho + tabla de skills + antes/después | `README.md` | editar |
| `AGENTS.md` / doc de decisiones de arquitectura | `docs/AGENTS.md` | crear |
| Primer ejemplo real de handoff | `examples/handoff-feature-a-medias.md` | crear |

**`.github/workflows/test.yml`** — un solo job, trigger en push a `main` + PRs, `setup-node` pinneado:
1. `claude plugin validate` (fail-fast — ya documentado en el README de Carlos, ahora automatizado).
2. `npm test` (el smoke test).

Sin matriz, sin `setup-python`, sin `pip install pandas`. Al crecer solo se añaden **pasos**, nunca workflows nuevos.

**README** — mantiene su buena estructura, añade: gancho de apertura que vende `dev-tools` como **caja de herramientas** (no como una skill), tabla `Skill | Trigger | Qué hace`, un bloque antes/después, y **un único** bloque de instalación Claude Code copy-paste. Sin badges de "N agentes", sin secciones de otros hosts.

**`examples/`** — molde uniforme `Escenario / Invocación / Resultado`, un fichero por caso. Convierte el README en índice ligero; cada skill futura aporta `examples/<skill>-<caso>.md` con el mismo molde.

### Hito 3 — Escalado (versionado, release y fontanería de hooks)

| Tarea | Archivos | Acción |
|---|---|---|
| Versionado **SemVer por plugin** + tags `vX.Y.Z` + GitHub Release por bump | `scripts/release.sh` (opcional) | crear |
| `hooks/lib/` con utilidades compartidas **— solo cuando aparezca el primer hook real** | `hooks/lib/*.js` | crear (diferido) |
| Adoptar `examples/` y la fila de `help` como checklist de PR | `docs/CONTRIBUTING.md` | editar |

**Versionado:** decisión de diseño explícita → **versión POR PLUGIN**, no global del marketplace (ponytail usa una sola versión porque es 1 plugin; `cvz` crecerá a varios). El test ya valida el patrón semver de cada `plugin.json`, evitando bumpear un manifiesto y olvidar otro. Cada bump → tag `vX.Y.Z` + GitHub Release.

**`hooks/lib/` (DIFERIDO, opt-in):** cuando la primera skill necesite un hook, factorizar la fontanería en módulos finos reutilizables:
- resolución de rutas `~/.claude` respetando `CLAUDE_CONFIG_DIR`;
- lectura/escritura de flag-files de estado;
- saneado de stdin JSON (quitar BOM + `try/catch` silencioso);
- **una única función de salida** por la que pase TODA emisión de contexto (solo soporte Claude Code, sin ramas por plataforma).

Entrypoints finos que importan las libs. **No construir hoy** (`handoff` no tiene hook) — sería YAGNI puro. Es un patrón a adoptar, no una tarea de arranque.

---

## 6. Documentación: README + `AGENTS.md`

- **README** = escaparate (gancho, tabla de skills, instalación). Índice ligero que crece **una fila por herramienta**.
- **`docs/AGENTS.md`** = memoria de arquitectura del repo: registra las decisiones de diseño (descubrimiento por convención, nombres por función, versión por plugin, una función de salida de hooks). NO es un `AGENTS.md` always-on de comportamiento — `handoff` es una skill de **acción**, no una regla de estilo. Su valor aquí es documentar el **porqué** para que las herramientas futuras no reabran debates.
- **`docs/CONTRIBUTING.md`** = el contrato operativo: convención de carpetas, plantilla de `SKILL.md`, y la regla "todo PR que añada una herramienta actualiza la tabla de `help` y del README".

---

## 7. Afinado de manifiestos (Fase 1)

`marketplace.json` y `plugin.json` ya tienen `$schema`, `license` y semver pinneado. Cambios concretos:

- **`marketplace.json` → entrada `dev-tools`:**
  - `description`: reescribir para que **venda `dev-tools` como caja de herramientas genérica**, no como handoff (la actual describe solo handoff y envejecerá mal en cuanto lleguen más skills).
  - añadir `"category": "developer-tools"` (o `"productivity"`) → catálogo navegable.
  - añadir `owner.url` al GitHub de Carlos.
- **`plugin.json`:**
  - `description`: misma idea, caja de herramientas; mencionar handoff como "incluye" pero sin que la frase principal dependa de ella.
  - mantener `version` pinneada (validada por el test).
- Resolver la **duplicación de `version 1.0.0`** entre ambos manifiestos: el test valida cada `plugin.json` individualmente; la versión del plugin es la fuente de verdad.

---

## 8. Qué se DESCARTA de ponytail (y por qué)

Carlos es **solo-Claude-Code**. Copiar la maquinaria multiplataforma de ponytail sería over-engineering.

| Descartado de ponytail | Por qué no |
|---|---|
| Copias de reglas multiplataforma (`.cursor/rules`, `.windsurf/rules`, `.clinerules`, `.github/copilot-instructions.md`, `.kiro/steering`) + `check-rule-copies.js` | Sin copias que sincronizar no hay drift que vigilar. El *principio* anti-drift se reutiliza (el smoke test); la implementación de copias no aplica. |
| Abstracción de salida de hooks por plataforma (`writeHookOutput` con ramas Claude/Codex/Copilot) + `copilot-hooks.json` | Solo se conserva la idea de **una** función de salida; internamente solo soporta Claude Code. |
| `docs/agent-portability.md` con 13 hosts y la "Adapter Rule" | `cvz` no tiene 13 adaptadores. Sería plantilla vacía. |
| `AGENTS.md` compacto always-on reutilizado por múltiples hosts | `handoff` es skill de acción, no regla always-on. (Nuestro `docs/AGENTS.md` es de *decisiones*, no always-on.) |
| Doble `package.json` (plugin + subpaquete tipo extensión) y versionados independientes | Solo tiene sentido publicando a npm. Un segundo manifiesto añade confusión. |
| Benchmarks con `promptfoo` (`promptfooconfig.yaml`, cifras "80-94% menos código") | `handoff` no es medible en LOC ni coste. La validación estructural en CI cubre la necesidad real. |
| Statusline con badge ANSI + flag-file + nudge "STATUSLINE SETUP NEEDED" | Tiene sentido para un **modo persistente**; `handoff` no es un modo con estado visible. |
| Resolución de config en cascada (env > XDG/APPDATA > default) desde el día 1 | `handoff` no necesita config de usuario. Prematuro; se adopta cuando una skill lo requiera. |
| `UserPromptSubmit` dispatcher que preactiva skills por triggers | Con una skill sin hook es maquinaria sin uso; las descriptions con `Triggers:` ya bastan. Añade fragilidad en el arranque. |
| `setup-python` + `pip install pandas` en CI | Específico del grader CSV de ponytail. Copiar ciegamente CI ajeno. |

---

## 9. Checklist de primeros pasos (accionable)

**Hacer ahora (Hito 1):**
- [ ] Crear carpetas `agents/ commands/ hooks/ docs/ examples/ tests/ scripts/` (con `.gitkeep`).
- [ ] Escribir `docs/CONTRIBUTING.md` con la convención de carpetas y la plantilla de `SKILL.md`.
- [ ] Crear `tests/marketplace.test.js` (loop sobre manifests, `node:test`, cero deps).
- [ ] Crear `package.json` con `"test": "node --test"`.
- [ ] Editar `marketplace.json`: description de caja-de-herramientas + `category` + `owner.url`.
- [ ] Editar `plugin.json`: description de caja-de-herramientas; resolver duplicación de versión.
- [ ] Ejecutar `npm test` en verde con la skill `handoff` actual.

**Siguiente (Hito 2, en cuanto haya CI o ≥2 skills):**
- [ ] Crear `.github/workflows/test.yml` (un job: `claude plugin validate` + `npm test`).
- [ ] Reescribir `README.md`: gancho + tabla `Skill | Trigger | Qué hace` + antes/después + instalación.
- [ ] Crear `docs/AGENTS.md` con las decisiones de arquitectura.
- [ ] Crear `examples/handoff-feature-a-medias.md`.
- [ ] **Al llegar la 2ª-3ª skill:** crear `skills/help/SKILL.md` y fijar la regla "cada PR actualiza la tabla".

**Cuando proceda (Hito 3):**
- [ ] Adoptar tags `vX.Y.Z` + GitHub Release por bump; confirmar que el test valida semver por plugin.
- [ ] **Solo al aparecer el primer hook real:** crear `hooks/lib/` (rutas, estado, stdin, una función de salida).
