import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const scoresMatch = html.match(/<script id="scores">([\s\S]*?)<\/script>/)
const midiMatch = html.match(/<script id="midi-practice">([\s\S]*?)<\/script>/)
assert.ok(scoresMatch, 'index.html must contain <script id="scores">')
assert.ok(midiMatch, 'index.html must contain <script id="midi-practice">')

const env = runInNewContext(
  scoresMatch[1] + '\n' + midiMatch[1] + '\n' +
  '({ pieces, MIDI_STORAGE_KEY, VALID_PRACTICE_RATES, MIDI_BROWSER_MATRIX, ' +
  'isMidiSecureContext, getMidiEnvironmentStatus, parseMidiMessage, ' +
  'createMidiInputState, createWaitController, createMidiManager, createPracticeStore })',
  {}
)

const {
  pieces,
  MIDI_STORAGE_KEY,
  MIDI_BROWSER_MATRIX,
  isMidiSecureContext,
  getMidiEnvironmentStatus,
  parseMidiMessage,
  createMidiInputState,
  createWaitController,
  createMidiManager,
  createPracticeStore
} = env

const plain = value => structuredClone(value)

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null },
    setItem(k, v) { map.set(k, String(v)) },
    removeItem(k) { map.delete(k) }
  }
}

test('parseMidiMessage decodes Note On, vel=0 Note Off, Note Off, CC64 sustain, and All Notes Off (KEYB-4 stage 3)', () => {
  assert.deepEqual(plain(parseMidiMessage(new Uint8Array([0x90, 60, 100]))), {
    type: 'noteon', channel: 0, midi: 60, velocity: 100
  })
  assert.deepEqual(plain(parseMidiMessage(new Uint8Array([0x92, 64, 0]))), {
    type: 'noteoff', channel: 2, midi: 64, velocity: 0
  })
  assert.deepEqual(plain(parseMidiMessage(new Uint8Array([0x81, 60, 64]))), {
    type: 'noteoff', channel: 1, midi: 60, velocity: 64
  })
  assert.deepEqual(plain(parseMidiMessage(new Uint8Array([0xb0, 64, 127]))), {
    type: 'sustain', channel: 0, controller: 64, value: 127, down: true
  })
  assert.deepEqual(plain(parseMidiMessage(new Uint8Array([0xb0, 64, 63]))), {
    type: 'sustain', channel: 0, controller: 64, value: 63, down: false
  })
  assert.deepEqual(plain(parseMidiMessage(new Uint8Array([0xb0, 123, 0]))), {
    type: 'allnotesoff', channel: 0, controller: 123
  })
  assert.equal(parseMidiMessage(new Uint8Array([])), null)
  assert.equal(parseMidiMessage(new Uint8Array([0x90, 60])), null)
  assert.equal(parseMidiMessage(null), null)
})

test('createMidiInputState tracks live keys and CC64 sustain pedal damper hold/release (KEYB-4 stage 3)', () => {
  const state = createMidiInputState()

  // Press D3 (50) and G3 (55)
  state.handleMessage([0x90, 50, 90])
  state.handleMessage([0x90, 55, 84])
  assert.deepEqual([...state.pressed].sort((a, b) => a - b), [50, 55])
  assert.equal(state.sustainDown, false)

  // Press sustain pedal (CC64 = 127), then lift D3
  const pedDown = state.handleMessage([0xb0, 64, 127])
  assert.equal(pedDown.sustainChanged, true)
  assert.equal(state.sustainDown, true)

  state.handleMessage([0x80, 50, 0])
  assert.deepEqual([...state.pressed], [55])
  assert.deepEqual([...state.sustained], [50])
  assert.deepEqual([...state.sounding()].sort((a, b) => a - b), [50, 55])

  // Release sustain pedal (CC64 = 0) -> D3 releases, G3 stays pressed
  const pedUp = state.handleMessage([0xb0, 64, 0])
  assert.equal(state.sustainDown, false)
  assert.deepEqual(plain(pedUp.releasedByPedal), [50])
  assert.deepEqual([...state.sustained], [])
  assert.deepEqual([...state.sounding()], [55])

  // All Notes Off clears everything
  state.handleMessage([0xb0, 123, 0])
  assert.equal(state.sounding().size, 0)
})

test('createWaitController holds at each attack until target chord notes are played accurately (KEYB-4 stage 3)', () => {
  const phrase = pieces['etude-16'].sections[0].phrases[0]
  const stops = [...new Set(phrase.notes.map(n => n.start))]
  const wait = createWaitController()
  wait.setEnabled(true)

  // First stop at beat 0 in Crossing hands requires D3 (50) and G3 (55)
  const firstStop = wait.findPendingStop(stops, 0, 0.2)
  assert.equal(firstStop, 0)
  const required = wait.targetNotesAt(phrase.notes, firstStop)
  assert.deepEqual(plain(required), [50, 55])

  assert.equal(wait.enterStop(firstStop, required), true)
  assert.equal(wait.waiting, true)

  // Wrong note (C4 = 60) is flagged and does not advance
  const wrongRes = wait.onNoteOn(60)
  assert.equal(wrongRes.wrong, true)
  assert.equal(wrongRes.completed, false)
  assert.equal(wait.mistakes, 1)
  assert.ok(wait.wrong.has(60))
  wait.onNoteOff(60)
  assert.equal(wait.wrong.has(60), false)

  // First target note (D3 = 50) matches partially
  const partial = wait.onNoteOn(50)
  assert.equal(partial.matched, true)
  assert.equal(partial.completed, false)
  assert.deepEqual(plain(wait.remaining()), [55])

  // Second target note (G3 = 55) completes the chord stop
  const done = wait.onNoteOn(55)
  assert.equal(done.matched, true)
  assert.equal(done.completed, true)
  assert.equal(done.stop, 0)
  assert.equal(wait.waiting, false)
  assert.equal(wait.satisfiedCount, 1)

  // Completed stop is not re-triggered; next stop is beat 1
  assert.equal(wait.findPendingStop(stops, 0, 0.5), null)
  assert.equal(wait.findPendingStop(stops, 0.5, 1.1), 1)

  // Seeking forward marks earlier stops completed
  wait.resetPhrase(3, stops)
  assert.equal(wait.findPendingStop(stops, 0, 2.9), null)
  assert.equal(wait.findPendingStop(stops, 3, 3.1), 3)
})

test('createMidiManager connects, filters inputs, handles hot-plugging, and disconnects cleanly (KEYB-4 stage 3)', async () => {
  const inputA = { id: 'dev-a', name: 'Roland FP-30X', manufacturer: 'Roland', state: 'connected', onmidimessage: null }
  const inputB = { id: 'dev-b', name: 'Arturia KeyStep', manufacturer: 'Arturia', state: 'connected', onmidimessage: null }
  const inputsMap = new Map([['dev-a', inputA], ['dev-b', inputB]])
  const fakeAccess = { inputs: inputsMap, onstatechange: null }

  const received = []
  const states = []
  let requestedOpts = null
  const manager = createMidiManager({
    requestMIDIAccess: async opts => { requestedOpts = opts; return fakeAccess },
    onMessage: (data, input) => received.push({ data: [...data], id: input.id }),
    onStateChange: st => states.push(st)
  })

  const listed = await manager.connect()
  assert.deepEqual(plain(requestedOpts), { sysex: false })
  assert.equal(manager.connected, true)
  assert.equal(listed.length, 2)

  // Both inputs deliver messages when selectedInputId is ''
  inputA.onmidimessage({ data: new Uint8Array([0x90, 60, 100]) })
  inputB.onmidimessage({ data: new Uint8Array([0x90, 62, 95]) })
  assert.equal(received.length, 2)

  // Selecting only dev-a detaches dev-b
  manager.selectInput('dev-a')
  assert.equal(typeof inputA.onmidimessage, 'function')
  assert.equal(inputB.onmidimessage, null)

  // Hot-plug disconnect of dev-a falls back to all remaining inputs
  inputA.state = 'disconnected'
  fakeAccess.onstatechange()
  assert.equal(manager.selectedInputId, '')
  assert.equal(typeof inputB.onmidimessage, 'function')
  assert.equal(states.at(-1).inputs.length, 1)

  // Disconnect cleans up handlers
  manager.disconnect()
  assert.equal(manager.connected, false)
  assert.equal(inputB.onmidimessage, null)
  assert.equal(fakeAccess.onstatechange, null)
})

test('createPracticeStore persists practice state and milestones and guards corrupt or blocked storage (KEYB-4 stage 3)', () => {
  const storage = createMemoryStorage()
  const store = createPracticeStore(storage, MIDI_STORAGE_KEY)

  store.save({
    lastPiece: 'oxygene-4',
    chapter: 1,
    part: 2,
    rate: 0.75,
    left: true,
    right: false,
    loop: true,
    metronome: true,
    waitMode: true,
    midiMonitor: false,
    midiInputId: 'dev-a'
  })
  const m1 = store.recordCompletion('oxygene-4', 1, 2, { rate: 0.75, waitMode: true, timestamp: 1700000000000 })
  assert.equal(m1.completions, 1)
  assert.equal(m1.waitCompletions, 1)
  assert.equal(m1.bestRate, 0.75)

  // Reload from same storage verifies persistence
  const reloaded = createPracticeStore(storage, MIDI_STORAGE_KEY)
  const s = reloaded.getState()
  assert.equal(s.lastPiece, 'oxygene-4')
  assert.equal(s.chapter, 1)
  assert.equal(s.part, 2)
  assert.equal(s.rate, 0.75)
  assert.equal(s.left, true)
  assert.equal(s.right, false)
  assert.equal(s.loop, true)
  assert.equal(s.metronome, true)
  assert.equal(s.waitMode, true)
  assert.equal(s.midiMonitor, false)
  assert.equal(s.midiInputId, 'dev-a')
  assert.deepEqual(plain(reloaded.getPieceStats('oxygene-4')), {
    practicedPhrases: 1,
    totalCompletions: 1,
    waitCompletions: 1
  })

  // Corrupt JSON falls back cleanly to safe defaults
  const corruptStorage = createMemoryStorage({ [MIDI_STORAGE_KEY]: '{not valid json' })
  const safeStore = createPracticeStore(corruptStorage, MIDI_STORAGE_KEY)
  assert.equal(safeStore.getState().lastPiece, 'etude-16')
  assert.equal(safeStore.getState().rate, 1)

  // Storage throwing SecurityError degrades to in-memory without crashing
  const blockedStorage = {
    getItem() { throw Error('SecurityError') },
    setItem() { throw Error('QuotaExceededError') }
  }
  const memStore = createPracticeStore(blockedStorage, MIDI_STORAGE_KEY)
  memStore.save({ rate: 0.5 })
  assert.equal(memStore.getState().rate, 0.5)
  assert.equal(memStore.persistent, false)
})

test('getMidiEnvironmentStatus returns verified browser and secure-context guidance (KEYB-4 stage 3)', () => {
  assert.equal(isMidiSecureContext({ protocol: 'https:', hostname: 'example.com' }), true)
  assert.equal(isMidiSecureContext({ protocol: 'http:', hostname: '127.0.0.1' }), true)
  assert.equal(isMidiSecureContext({ protocol: 'http:', hostname: 'localhost' }), true)
  assert.equal(isMidiSecureContext({ protocol: 'file:', hostname: '' }), false)
  assert.equal(isMidiSecureContext({ protocol: 'http:', hostname: 'example.com' }), false)

  const chromeOk = getMidiEnvironmentStatus(
    { userAgent: 'Mozilla/5.0 Chrome/126.0.0.0 Safari/537.36', requestMIDIAccess: () => {} },
    { protocol: 'https:', hostname: 'vitojph.github.io' },
    true
  )
  assert.equal(chromeOk.supported, true)
  assert.equal(chromeOk.reason, 'ok')

  const insecure = getMidiEnvironmentStatus(
    { userAgent: 'Mozilla/5.0 Chrome/126.0.0.0 Safari/537.36', requestMIDIAccess: () => {} },
    { protocol: 'file:', hostname: '' },
    false
  )
  assert.equal(insecure.supported, false)
  assert.equal(insecure.reason, 'insecure-context')
  assert.match(insecure.guidance, /HTTPS|localhost/i)

  const safari = getMidiEnvironmentStatus(
    { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' },
    { protocol: 'https:', hostname: 'vitojph.github.io' },
    true
  )
  assert.equal(safari.supported, false)
  assert.equal(safari.reason, 'unsupported-safari')
  assert.match(safari.guidance, /Safari/i)
  assert.match(safari.guidance, /Chrome|Firefox/i)
  assert.match(safari.guidance, /CoreMIDI|Web MIDI/i)

  assert.ok(MIDI_BROWSER_MATRIX.length >= 4)
})
