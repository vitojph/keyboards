import { strict as assert } from 'node:assert'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const INDEX_HTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

function findChromeBinary() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const candidates = [
    'chromium',
    'chromium-browser',
    'google-chrome',
    'google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ]
  for (const bin of candidates) {
    if (bin.startsWith('/')) {
      try {
        execFileSync(bin, ['--version'], { stdio: 'ignore' })
        return bin
      } catch {}
    } else {
      try {
        const resolved = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
        if (resolved) return resolved
      } catch {}
    }
  }
  throw new Error('No Chromium/Chrome binary found. Install chromium or set CHROME_PATH.')
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const path = (req.url || '/').split('?')[0]
      if (path === '/' || path === '/index.html') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        res.end(INDEX_HTML)
      } else {
        res.writeHead(404)
        res.end('Not found')
      }
    })
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      resolve({ server, baseUrl: `http://127.0.0.1:${port}/` })
    })
  })
}

async function launchBrowser() {
  const chromeBin = findChromeBinary()
  const userDataDir = mkdtempSync(join(tmpdir(), 'keyboards-smoke-'))
  const proc = spawn(chromeBin, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--mute-audio',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] })

  const port = await new Promise((resolve, reject) => {
    let stderr = ''
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for Chromium CDP port. stderr:\n${stderr}`)), 15000)
    proc.on('exit', code => {
      clearTimeout(timer)
      reject(new Error(`Chromium exited early (${code}). stderr:\n${stderr}`))
    })
    proc.stderr.on('data', chunk => {
      stderr += chunk.toString('utf8')
      const match = stderr.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//)
      if (match) {
        clearTimeout(timer)
        resolve(Number(match[1]))
      }
    })
  })

  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json())
  const pageTarget = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl)
  if (!pageTarget) {
    proc.kill('SIGKILL')
    throw new Error('Could not find Chromium page target in /json/list')
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })

  let nextId = 1
  const pending = new Map()
  const listeners = new Map()

  ws.addEventListener('message', ev => {
    const msg = JSON.parse(String(ev.data))
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`))
      else resolve(msg.result)
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) fn(msg.params)
    }
  })

  function send(method, params = {}) {
    const id = nextId++
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  }

  function on(method, fn) {
    if (!listeners.has(method)) listeners.set(method, [])
    listeners.get(method).push(fn)
  }

  async function evaluate(expression) {
    const res = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    })
    if (res.exceptionDetails) {
      throw new Error(`Page evaluation error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`)
    }
    return res.result?.value
  }

  async function navigate(url) {
    const loaded = new Promise(resolve => {
      const handler = () => {
        const list = listeners.get('Page.loadEventFired') || []
        const idx = list.indexOf(handler)
        if (idx >= 0) list.splice(idx, 1)
        resolve()
      }
      on('Page.loadEventFired', handler)
    })
    await send('Page.navigate', { url })
    await loaded
    await evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
  }

  async function setViewport(width, height, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile
    })
  }

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Log.enable')

  const errors = []
  on('Runtime.exceptionThrown', params => {
    const detail = params.exceptionDetails
    errors.push(`exception: ${detail?.exception?.description || detail?.text || 'unknown'}`)
  })
  on('Runtime.consoleAPICalled', params => {
    if (params.type === 'error') {
      const text = (params.args || []).map(a => a.value ?? a.description ?? a.type).join(' ')
      errors.push(`console.error: ${text}`)
    }
  })
  on('Log.entryAdded', params => {
    if (params.entry?.level === 'error') {
      errors.push(`log.error: ${params.entry.text}`)
    }
  })

  async function close() {
    try { ws.close() } catch {}
    if (!proc.killed) {
      proc.kill('SIGTERM')
      await new Promise(resolve => {
        const t = setTimeout(() => { try { proc.kill('SIGKILL') } catch {} resolve() }, 2000)
        proc.once('exit', () => { clearTimeout(t); resolve() })
      })
    }
    rmSync(userDataDir, { recursive: true, force: true })
  }

  return { send, evaluate, navigate, setViewport, errors, close }
}

test('headless browser DOM and zero-console-error smoke checks across representative pieces and viewports (KEYB-4 stage 6)', async () => {
  const { server, baseUrl } = await startStaticServer()
  const browser = await launchBrowser()

  try {
    // 1. Desktop 1280x900: Étude No. 16
    await browser.setViewport(1280, 900, false)
    await browser.navigate(`${baseUrl}#etude-16`)

    const etudeState = await browser.evaluate(`(() => {
      const roll = document.getElementById('roll');
      const meter = document.getElementById('meter');
      const keys = document.querySelectorAll('#keys button');
      const sections = document.querySelectorAll('#parts button');
      return {
        title: document.getElementById('pieceTitle')?.textContent,
        artist: document.getElementById('artist')?.textContent,
        bodyClass: document.body.className,
        meterHidden: meter?.hidden,
        meterLabel: meter?.getAttribute('aria-label'),
        keyCount: keys.length,
        sectionCount: sections.length,
        rollWidth: roll?.width,
        rollHeight: roll?.height,
        exportDisabled: document.getElementById('exportBtn')?.disabled,
        beatBefore: document.getElementById('beat')?.textContent,
        overflowX: document.documentElement.scrollWidth - window.innerWidth
      };
    })()`)

    assert.equal(etudeState.title, 'Étude No. 16')
    assert.equal(etudeState.artist, 'Philip Glass')
    assert.ok(etudeState.bodyClass.includes('glass'))
    assert.equal(etudeState.meterHidden, false)
    assert.match(etudeState.meterLabel || '', /7\/8/)
    assert.ok(etudeState.keyCount >= 30, `expected >=30 keys, got ${etudeState.keyCount}`)
    assert.equal(etudeState.sectionCount, 4)
    assert.ok(etudeState.rollWidth > 0 && etudeState.rollHeight > 0)
    assert.equal(etudeState.exportDisabled, true)
    assert.ok(etudeState.overflowX <= 1, `desktop overflowX=${etudeState.overflowX}`)

    // Step forward and exercise dialogs
    const interactionState = await browser.evaluate(`(() => {
      document.getElementById('forward').click();
      const beatAfter = document.getElementById('beat').textContent;
      document.getElementById('help').click();
      const guideOpen = document.getElementById('guide').open;
      document.getElementById('dismiss').click();
      const guideClosed = !document.getElementById('guide').open;
      document.getElementById('themes').click();
      const themesOpen = document.getElementById('themesDialog').open;
      const themeItems = document.querySelectorAll('#themeList button').length;
      document.getElementById('closeThemes').click();
      return { beatAfter, guideOpen, guideClosed, themesOpen, themeItems };
    })()`)

    assert.notEqual(interactionState.beatAfter, etudeState.beatBefore)
    assert.equal(interactionState.guideOpen, true)
    assert.equal(interactionState.guideClosed, true)
    assert.equal(interactionState.themesOpen, true)
    assert.ok(interactionState.themeItems >= 38)

    // 2. Desktop 1280x900: Oxygène 4 (Jean-Michel Jarre)
    await browser.evaluate(`(() => {
      const sel = document.getElementById('piece');
      sel.value = 'oxygene-4';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    })()`)
    await browser.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')

    const oxygeneState = await browser.evaluate(`(() => ({
      title: document.getElementById('pieceTitle')?.textContent,
      artist: document.getElementById('artist')?.textContent,
      bodyClass: document.body.className,
      artworkHref: document.getElementById('artwork')?.getAttribute('href'),
      meterHidden: document.getElementById('meter')?.hidden,
      exportDisabled: document.getElementById('exportBtn')?.disabled,
      sectionCount: document.querySelectorAll('#parts button').length,
      hasPracticeBar: Boolean(document.getElementById('countIn') && document.getElementById('loopStart') && document.getElementById('tempoRamp'))
    }))()`)

    assert.equal(oxygeneState.title, 'Oxygène 4')
    assert.equal(oxygeneState.artist, 'Jean-Michel Jarre')
    assert.equal(oxygeneState.bodyClass.includes('glass'), false)
    assert.equal(oxygeneState.artworkHref, '#art-oxygene')
    assert.equal(oxygeneState.meterHidden, true)
    assert.equal(oxygeneState.exportDisabled, true)
    assert.equal(oxygeneState.sectionCount, 4)
    assert.equal(oxygeneState.hasPracticeBar, true)

    // 3. Desktop 1280x900: Original Technique Drills (exportable, mixed meter)
    await browser.evaluate(`(() => {
      const sel = document.getElementById('piece');
      sel.value = 'technique-drills';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    })()`)
    await browser.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')

    const drillsState = await browser.evaluate(`(() => {
      const firstMeterHidden = document.getElementById('meter')?.hidden;
      const exportDisabled = document.getElementById('exportBtn')?.disabled;
      const recordingHidden = document.getElementById('recording')?.hidden;
      const phraseSel = document.getElementById('phrases');
      phraseSel.value = '1';
      phraseSel.dispatchEvent(new Event('change', { bubbles: true }));
      const secondMeterHidden = document.getElementById('meter')?.hidden;
      const secondTitle = document.getElementById('title')?.textContent;
      return {
        title: document.getElementById('pieceTitle')?.textContent,
        artist: document.getElementById('artist')?.textContent,
        sectionCount: document.querySelectorAll('#parts button').length,
        firstMeterHidden,
        secondMeterHidden,
        secondTitle,
        exportDisabled,
        recordingHidden
      };
    })()`)

    assert.equal(drillsState.title, 'Technique Drills')
    assert.equal(drillsState.artist, 'Original Technique Drills')
    assert.equal(drillsState.sectionCount, 2)
    assert.equal(drillsState.firstMeterHidden, false)
    assert.equal(drillsState.secondMeterHidden, true)
    assert.equal(drillsState.secondTitle, '3-against-2 polyrhythm')
    assert.equal(drillsState.exportDisabled, false)
    assert.equal(drillsState.recordingHidden, true)

    // 4. Mobile 390x844: Étude No. 16 & Industrial Revolution
    await browser.setViewport(390, 844, true)
    await browser.navigate(`${baseUrl}?viewport=mobile#etude-16`)

    const mobileEtude = await browser.evaluate(`(() => ({
      title: document.getElementById('pieceTitle')?.textContent,
      keyCount: document.querySelectorAll('#keys button').length,
      rollWidth: document.getElementById('roll')?.width,
      rollHeight: document.getElementById('roll')?.height,
      overflowX: document.documentElement.scrollWidth - window.innerWidth
    }))()`)

    assert.equal(mobileEtude.title, 'Étude No. 16')
    assert.ok(mobileEtude.keyCount >= 12)
    assert.ok(mobileEtude.rollWidth > 0 && mobileEtude.rollHeight > 0)
    assert.ok(mobileEtude.overflowX <= 1, `mobile etude overflowX=${mobileEtude.overflowX}`)

    await browser.evaluate(`(() => { location.hash = '#industrial-revolution'; })()`)
    await browser.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
    const mobileIR = await browser.evaluate(`(() => ({
      title: document.getElementById('pieceTitle')?.textContent,
      sectionCount: document.querySelectorAll('#parts button').length,
      overflowX: document.documentElement.scrollWidth - window.innerWidth
    }))()`)

    assert.equal(mobileIR.title, 'Industrial Revolution')
    assert.equal(mobileIR.sectionCount, 4)
    assert.ok(mobileIR.overflowX <= 1, `mobile IR overflowX=${mobileIR.overflowX}`)

    assert.deepEqual(browser.errors, [], `Unexpected browser errors:\n${browser.errors.join('\n')}`)
  } finally {
    await browser.close()
    server.close()
  }
})
