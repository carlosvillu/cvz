// Smoke test del marketplace cvz / plugin dev-tools.
//
// Filosofía: cero dependencias (node:test nativo), y diseñado como LOOP sobre
// los manifests y las carpetas de componentes — así, añadir la skill número 30
// no requiere tocar este archivo: se valida sola.
//
// Cubre el ~80% de los fallos de empaquetado de un marketplace que crece:
// manifest que apunta a una ruta inexistente, SKILL.md sin frontmatter válido,
// nombre de skill que no coincide con su carpeta, versión no pinneada.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SEMVER = /^\d+\.\d+\.\d+$/

const readJSON = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'))

// Parser de frontmatter YAML mínimo: extrae el bloque entre los primeros `---`
// y lee pares `clave: valor` de primer nivel. Soporta el estilo de bloque
// `description: >-` colapsando las líneas indentadas siguientes.
function parseFrontmatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---/)
  if (!m) return null
  const out = {}
  const lines = m[1].split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!kv) continue
    const key = kv[1]
    let val = kv[2].trim()
    // Escalar de bloque (>- o |): recoge las líneas indentadas siguientes.
    if (val === '>-' || val === '>' || val === '|' || val === '|-') {
      const buf = []
      while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) {
        buf.push(lines[++i].trim())
      }
      val = buf.join(' ')
    }
    out[key] = val.replace(/^["']|["']$/g, '')
  }
  return out
}

const listDirs = (rel) => {
  const abs = join(ROOT, rel)
  if (!existsSync(abs)) return []
  return readdirSync(abs).filter((n) => statSync(join(abs, n)).isDirectory())
}

// --- Manifiestos -----------------------------------------------------------

test('marketplace.json es JSON válido y bien formado', () => {
  const mk = readJSON('.claude-plugin/marketplace.json')
  assert.ok(mk.name, 'marketplace necesita name')
  assert.ok(Array.isArray(mk.plugins) && mk.plugins.length > 0, 'necesita plugins[]')
})

test('plugin.json es JSON válido y con versión pinneada (semver)', () => {
  const p = readJSON('.claude-plugin/plugin.json')
  assert.ok(p.name, 'plugin necesita name')
  assert.match(p.version, SEMVER, `version "${p.version}" no es X.Y.Z pinneada`)
})

test('cada plugin del marketplace apunta a un source existente', () => {
  const mk = readJSON('.claude-plugin/marketplace.json')
  for (const plugin of mk.plugins) {
    assert.ok(plugin.name, 'cada plugin necesita name')
    assert.match(plugin.version, SEMVER, `${plugin.name}: version no pinneada`)
    const src = join(ROOT, plugin.source || '.')
    assert.ok(existsSync(src), `${plugin.name}: source "${plugin.source}" no existe`)
  }
})

test('la versión del plugin coincide entre marketplace.json y plugin.json', () => {
  // plugin.json es la fuente de verdad; el marketplace no debe quedar desfasado.
  const p = readJSON('.claude-plugin/plugin.json')
  const mk = readJSON('.claude-plugin/marketplace.json')
  const entry = mk.plugins.find((pl) => pl.name === p.name)
  assert.ok(entry, `marketplace no lista el plugin "${p.name}"`)
  assert.equal(
    entry.version,
    p.version,
    `versión desfasada: marketplace=${entry.version} plugin.json=${p.version}`,
  )
})

// --- Skills (loop por convención de carpetas) ------------------------------

for (const skill of listDirs('skills')) {
  test(`skill "${skill}": SKILL.md con frontmatter válido y name == carpeta`, () => {
    const path = join('skills', skill, 'SKILL.md')
    assert.ok(existsSync(join(ROOT, path)), `falta ${path}`)
    const fm = parseFrontmatter(readFileSync(join(ROOT, path), 'utf8'))
    assert.ok(fm, `${path}: sin frontmatter`)
    assert.equal(fm.name, skill, `${path}: name "${fm.name}" != carpeta "${skill}"`)
    assert.ok(fm.description && fm.description.length > 0, `${path}: description vacía`)
  })
}

// --- Componentes referenciados existen en disco ----------------------------

test('hooks: si hooks.json existe, sus scripts referenciados existen', () => {
  const hooksJson = join(ROOT, 'hooks', 'hooks.json')
  if (!existsSync(hooksJson)) return // aún no hay hooks: nada que validar
  const raw = readFileSync(hooksJson, 'utf8')
  const refs = raw.match(/[\w./-]+\.(?:js|mjs|cjs|sh|ps1)/g) || []
  for (const ref of refs) {
    const candidate = ref.startsWith('hooks/') ? ref : join('hooks', ref)
    assert.ok(existsSync(join(ROOT, candidate)), `hook referenciado no existe: ${ref}`)
  }
})
