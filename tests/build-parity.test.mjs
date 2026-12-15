import { strict as assert } from 'node:assert'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { buildHtml, bundleModules, stagePagesSite } from '../scripts/build.mjs'
import { createAudioEngine } from '../src/engine/synth.mjs'
import { drawLandscapes, drawRibbon } from '../src/engine/piano-roll.mjs'

const rootDir = new URL('..', import.meta.url).pathname

test('scripts/build.mjs reproduces committed index.html byte-for-byte with zero external assets (KEYB-4 stage 4)', () => {
  const { html, modules } = buildHtml(rootDir)
  const committed = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

  assert.equal(committed, html, 'Committed index.html must match scripts/build.mjs output; run "npm run build".')
  assert.ok(modules.includes('src/engine/dsl.mjs'))
  assert.ok(modules.includes('src/engine/timing.mjs'))
  assert.ok(modules.includes('src/engine/score-io.mjs'))
  assert.ok(modules.includes('src/engine/midi-practice.mjs'))
  assert.ok(modules.includes('src/engine/synth.mjs'))
  assert.ok(modules.includes('src/engine/piano-roll.mjs'))
  assert.ok(modules.includes('src/scores/index.mjs'))
  assert.equal(modules.at(-1), 'src/ui/app.mjs')

  // Offline standalone guarantees: no external script/stylesheet tags, no type="module", no leftover placeholders.
  assert.doesNotMatch(html, /<script[^>]+src=/i)
  assert.doesNotMatch(html, /<script[^>]+type=["']module["']/i)
  assert.doesNotMatch(html, /<link[^>]+rel=["']stylesheet["']/i)
  assert.ok(!html.includes('/*__APP_CSS__*/'))
  assert.ok(!html.includes('/*__APP_JS__*/'))

  // Bundled script must parse cleanly as classic JS for file:// and offline usage.
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  assert.equal(scripts.length, 1)
  assert.doesNotThrow(() => new Script(scripts[0][1], { filename: 'index.html' }))
})

test('bundleModules rejects circular dependencies, non-relative imports, and unsafe script tags (KEYB-4 stage 4)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'keyboards-build-test-'))
  try {
    writeFileSync(join(dir, 'a.mjs'), 'import { b } from "./b.mjs"; export const a = b + 1;\n')
    writeFileSync(join(dir, 'b.mjs'), 'import { a } from "./a.mjs"; export const b = a + 1;\n')
    assert.throws(() => bundleModules(join(dir, 'a.mjs'), dir), /Circular module dependency/)

    writeFileSync(join(dir, 'ext.mjs'), 'import foo from "some-pkg"; export const x = foo;\n')
    assert.throws(() => bundleModules(join(dir, 'ext.mjs'), dir), /Non-relative import/)

    writeFileSync(join(dir, 'unsafe.mjs'), 'export const s = "</script>";\n')
    assert.throws(() => bundleModules(join(dir, 'unsafe.mjs'), dir), /Unsafe <\/script>/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('extracted synth and piano-roll modules work via direct ES module imports (KEYB-4 stage 4)', () => {
  let unavailableCalls = 0
  const audio = createAudioEngine({
    getMuted: () => false,
    onUnavailable: () => { unavailableCalls++ }
  })
  assert.equal(audio.isReady(), false)
  assert.equal(audio.hasBus(), false)
  assert.equal(typeof audio.now(), 'number')

  // In Node without AudioContext, unlock reports unavailability cleanly without throwing.
  audio.unlock()
  assert.equal(unavailableCalls, 1)
  assert.equal(audio.isReady(), false)

  // Procedural SVG artwork generators populate target elements deterministically.
  const curves = { innerHTML: '' }
  drawRibbon(curves)
  assert.equal((curves.innerHTML.match(/<path /g) || []).length, 62)

  const els = {
    fieldLines: { innerHTML: '' },
    stripes: { innerHTML: '' },
    distant: { innerHTML: '' },
    mills: { innerHTML: '' },
    near: { innerHTML: '' }
  }
  drawLandscapes(els)
  assert.equal((els.fieldLines.innerHTML.match(/<path /g) || []).length, 50)
  assert.ok(els.stripes.innerHTML.includes('<rect '))
  assert.ok(els.mills.innerHTML.includes('#3d2521'))
  assert.ok(els.near.innerHTML.includes('#18161a'))
})

test('stagePagesSite emits only index.html and .nojekyll matching committed index.html (KEYB-4 stage 6)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'keyboards-pages-test-'))
  try {
    const staged = stagePagesSite(dir, rootDir)
    const entries = readdirSync(dir).sort()
    assert.deepEqual(entries, ['.nojekyll', 'index.html'])
    assert.equal(readFileSync(join(dir, '.nojekyll'), 'utf8'), '')
    const committed = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    assert.equal(readFileSync(join(dir, 'index.html'), 'utf8'), committed)
    assert.equal(staged.bytes, Buffer.byteLength(committed, 'utf8'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
