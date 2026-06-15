# Cómo contribuir a `dev-tools`

Este repo es el marketplace **`cvz`** con el plugin **`dev-tools`**: una caja de
herramientas de desarrollo de propósito amplio para Claude Code. `handoff` es la
primera de muchas herramientas. Este documento fija las convenciones para que
añadir la herramienta número 30 sea tan barato como crear una carpeta.

## Regla rectora

> Los manifiestos (`marketplace.json`, `plugin.json`) solo llevan **metadatos**.
> **Nunca** enumeran componentes. Claude Code descubre skills, agentes, comandos
> y hooks por **convención de carpetas**.

Esto evita que cada herramienta nueva genere un conflicto de merge en un archivo
central y mantiene el repo escalable.

## Convención de carpetas

| Tipo | Ubicación | Convención |
|---|---|---|
| Skill | `skills/<nombre>/SKILL.md` | carpeta `kebab-case` **==** `name` del frontmatter |
| Subagente | `agents/<agente>.md` | un archivo por agente, `kebab-case` |
| Comando | `commands/<comando>.toml` | un slash-command por archivo |
| Hook | `hooks/hooks.json` + `hooks/<hook>.js` | entrypoints finos; lógica compartida en `hooks/lib/` |
| Ejemplo | `examples/<skill>-<caso>.md` | molde `Escenario / Invocación / Resultado` |

### Reglas de nombres

1. **Nombra por FUNCIÓN, no por prefijo de plugin.** La skill se llama `handoff`,
   no `dev-tools-handoff`. El namespacing lo da Claude Code (`/dev-tools:handoff`).
2. **Carpeta == `name` del frontmatter == `kebab-case`.** Sin excepciones; el test
   lo verifica.
3. **Una skill variante de otra se define por referencia** ("como `review` pero
   sobre todo el repo") y añade una sección `## Límites` que la separa de sus
   hermanas, evitando colisiones de triggers.
4. **Una sola carpeta por tipo de componente.** Sin subcarpetas por dominio dentro
   de `skills/` hasta que haya una necesidad real (YAGNI).

## Plantilla de `SKILL.md`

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

**Reglas duras del frontmatter:**

- Solo `name` + `description` (+ `license` opcional). La `description` es el motor
  de matching del modelo.
- **NO** inventes un campo `triggers:` aparte: el harness lo ignora. Los triggers
  van **dentro** de la `description`.
- El bloque "Fuera de alcance" evita que cada herramienta nueva reabra debates ya
  cerrados (anti-scope-creep).

## Checklist de PR

Todo PR que añada o cambie una herramienta debe:

- [ ] Seguir la convención de carpetas y la plantilla de `SKILL.md`.
- [ ] Pasar `npm test` (smoke test de manifests) en verde.
- [ ] Añadir/actualizar su fila en la tabla del `README.md`.
- [ ] Añadir/actualizar su fila en `skills/help/SKILL.md` (cuando esa skill exista).
- [ ] (Si aporta valor visual) añadir un `examples/<skill>-<caso>.md`.

## Versionado

Versión **por plugin** (no global del marketplace): la fuente de verdad es
`plugin.json`. El smoke test verifica que `marketplace.json` no quede desfasado.
Cada bump de versión → tag `vX.Y.Z` + GitHub Release.
