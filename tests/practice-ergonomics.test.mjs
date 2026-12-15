import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import {
  DYNAMIC_LEVELS,
  annotatePhraseFingering,
  clampPracticeRate,
  computeNextRampRate,
  countInBeatAt,
  createCountInPlan,
  detectPhraseChords,
  getActiveChord,
  getActivePedal,
  getPhraseBarCount,
  identifyChord,
  inferPhraseDynamic,
  normalizeLoopRange,
  resolveDamperRelease
} from '../src/engine/practice-ergonomics.mjs'
import { piano, tone } from '../src/engine/synth.mjs'
import { MIDI_STORAGE_KEY, createPracticeStore } from '../src/engine/midi-practice.mjs'
import { pieces } from '../src/scores/index.mjs'

function createMockAudioContext() {
  const oscCalls = []
  const gainNodes = []
  const filterFreqs = []
  const makeParam = list => ({
    value: 0,
    setValueAtTime(v, t) { list.push({ op: 'set', v, t }) },
    linearRampToValueAtTime(v, t) { list.push({ op: 'linear', v, t }) },
    setTargetAtTime(v, t, tc) { list.push({ op: 'target', v, t, tc }) }
  })
  return {
    sampleRate: 48000,
    oscCalls,
    gainNodes,
    filterFreqs,
    createGain() {
      const ops = []
      gainNodes.push(ops)
      return {
        gain: makeParam(ops),
        connect(dest) { return dest }
      }
    },
    createOscillator() {
      const rec = { startAt: null, stopAt: null }
      oscCalls.push(rec)
      return {
        type: 'sine',
        frequency: { value: 440 },
        detune: makeParam([]),
        connect(dest) { return dest },
        start(t) { rec.startAt = t },
        stop(t) { rec.stopAt = t }
      }
    },
    createBiquadFilter() {
      return {
        type: 'lowpass',
        Q: { value: 1 },
        frequency: makeParam(filterFreqs),
        connect(dest) { return dest }
      }
    }
  }
}

test('createCountInPlan builds 1-bar count-in for 7/8 Etude 16 and 4/4 Jarre phrases (KEYB-4 stage 5)', () => {
  const glassPhrase = pieces['etude-16'].sections[1].phrases[0] // Bars 18-21, 7/8
  const glassPlan = createCountInPlan(glassPhrase, 0.5, 0)
  assert.equal(glassPlan.beats, 7)
  assert.equal(glassPlan.times.length, 8)
  assert.equal(glassPlan.accents[0].downbeat, true)
  assert.deepEqual(
    glassPlan.accents.filter(a => a.group).map(a => a.beat),
    [0, 3, 5]
  )
  assert.equal(countInBeatAt(glassPlan, 0), 0)
  assert.equal(countInBeatAt(glassPlan, glassPlan.times[3] + 0.01), 3)
  assert.equal(countInBeatAt(glassPlan, glassPlan.totalDuration + 0.01), 7)

  const jarrePhrase = pieces['oxygene-2'].sections[0].phrases[0] // 4/4
  const jarrePlan = createCountInPlan(jarrePhrase, 1, 0)
  assert.equal(jarrePlan.beats, 4)
  assert.ok(Math.abs(jarrePlan.totalDuration - (4 * 60 / jarrePhrase.bpm)) < 1e-6)
  assert.equal(countInBeatAt(jarrePlan, jarrePlan.times[2] + 0.01), 2)
})

test('normalizeLoopRange clamps, swaps, and formats A-B bar loops including printed bar numbers (KEYB-4 stage 5)', () => {
  const glassPhrase = pieces['etude-16'].sections[1].phrases[0] // Bars 18-21 (4 bars, meter 7)
  assert.equal(getPhraseBarCount(glassPhrase), 4)

  const full = normalizeLoopRange(glassPhrase, null, null)
  assert.equal(full.active, false)
  assert.equal(full.startBeat, 0)
  assert.equal(full.endBeat, 28)

  // Reversed inputs swap cleanly and map to printed bar numbers 19-20
  const ab = normalizeLoopRange(glassPhrase, 2, 1)
  assert.equal(ab.active, true)
  assert.equal(ab.startBar, 1)
  assert.equal(ab.endBar, 2)
  assert.equal(ab.startBeat, 7)
  assert.equal(ab.endBeat, 21)
  assert.equal(ab.label, 'Bars 19–20')

  // Single-bar loop
  const single = normalizeLoopRange(glassPhrase, 0, 0)
  assert.equal(single.active, true)
  assert.equal(single.label, 'Bar 18')
  assert.equal(single.endBeat, 7)
})

test('computeNextRampRate advances speed on clean loops and stops at target (KEYB-4 stage 5)', () => {
  assert.equal(clampPracticeRate(0.52), 0.5)
  assert.equal(clampPracticeRate(0.53), 0.55)
  assert.equal(clampPracticeRate(0.1), 0.25)
  assert.equal(clampPracticeRate(2.0), 1.25)

  const step1 = computeNextRampRate(0.5, { enabled: true, step: 0.05, target: 1, clean: true })
  assert.deepEqual(step1, { changed: true, nextRate: 0.55, reachedTarget: false })

  // Dirty pass does not ramp
  const dirty = computeNextRampRate(0.55, { enabled: true, step: 0.05, target: 1, clean: false })
  assert.deepEqual(dirty, { changed: false, nextRate: 0.55, reachedTarget: false })

  // Caps cleanly at target
  const cap = computeNextRampRate(0.95, { enabled: true, step: 0.1, target: 1, clean: true })
  assert.deepEqual(cap, { changed: true, nextRate: 1, reachedTarget: true })

  // At target, no further change
  const done = computeNextRampRate(1, { enabled: true, step: 0.05, target: 1, clean: true })
  assert.deepEqual(done, { changed: false, nextRate: 1, reachedTarget: true })
})

test('Etude No. 16 pedal passages declare sustain spans and Web Audio damper modeling extends release (KEYB-4 stage 5)', () => {
  const bbThirds = pieces['etude-16'].sections[1].phrases[0] // "B♭ and thirds"
  const octThirds = pieces['etude-16'].sections[1].phrases[4] // "Octaves and thirds"
  const octTriads = pieces['etude-16'].sections[2].phrases[8] // "Octaves and triads"
  assert.ok(bbThirds.pedals.length >= 2)
  assert.ok(octThirds.pedals.length === 4)
  assert.ok(octTriads.pedals.length === 4)

  assert.ok(getActivePedal(bbThirds.pedals, 1.5))
  assert.equal(getActivePedal(bbThirds.pedals, 22), null)

  // A short note inside pedal span [0, 7] has its acoustic damper release extended to beat 7
  const shortNote = { start: 3, end: 5 }
  const damper = resolveDamperRelease(shortNote, bbThirds.pedals)
  assert.equal(damper.sustainedByPedal, true)
  assert.equal(damper.releaseBeat, 7)

  // Verify piano() stops oscillators later when pedalExtra > 0
  const dryCtx = createMockAudioContext()
  const wetCtx = createMockAudioContext()
  piano(dryCtx, 60, 1, 1.0, 0.5, {}, 0.85, 0)
  piano(wetCtx, 60, 1, 1.0, 0.5, {}, 0.85, 1.2)
  const dryStop = Math.max(...dryCtx.oscCalls.map(o => o.stopAt))
  const wetStop = Math.max(...wetCtx.oscCalls.map(o => o.stopAt))
  assert.ok(wetStop > dryStop + 1.0, `Expected pedaled stop (${wetStop}) > dry stop (${dryStop}) + 1.0s`)
})

test('structured fingering annotations assign valid 1-5 fingers across all 11 pieces and preserve explicit fingers (KEYB-4 stage 5)', () => {
  for (const [id, piece] of Object.entries(pieces)) {
    for (const sec of piece.sections) {
      for (const ph of sec.phrases) {
        for (const n of ph.notes) {
          assert.ok(Number.isInteger(n.finger) && n.finger >= 1 && n.finger <= 5, `${id} / ${ph.title}: invalid finger ${n.finger}`)
        }
      }
    }
  }

  // Octaves get 1 & 5 in RH, 5 & 1 in LH; explicit finger is never overwritten
  const sample = {
    notes: [
      { hand: 1, m: 60, start: 0, end: 1 },
      { hand: 1, m: 72, start: 0, end: 1 },
      { hand: 0, m: 36, start: 0, end: 1 },
      { hand: 0, m: 48, start: 0, end: 1 },
      { hand: 1, m: 64, start: 1, end: 2, finger: 2 }
    ]
  }
  annotatePhraseFingering(sample)
  assert.equal(sample.notes[0].finger, 1)
  assert.equal(sample.notes[1].finger, 5)
  assert.equal(sample.notes[2].finger, 5)
  assert.equal(sample.notes[3].finger, 1)
  assert.equal(sample.notes[4].finger, 2)
})

test('Jarre pieces carry per-phrase dynamics and synth tone() scales gain and filter brightness by dynamics (KEYB-4 stage 5)', () => {
  const ox2 = pieces['oxygene-2']
  const fading = ox2.sections[3].phrases.find(p => p.title === 'Fading pairs')
  const rv4 = pieces['rendez-vous-4']
  const brass = rv4.sections.flatMap(s => s.phrases).find(p => p.title === 'Brass refrain')

  assert.equal(fading.dynamic, 'pp')
  assert.equal(brass.dynamic, 'f')
  assert.ok(fading.dynamicLevel < brass.dynamicLevel)
  assert.ok(fading.notes.every(n => typeof n.level === 'number' && n.level <= DYNAMIC_LEVELS.pp))
  assert.ok(brass.notes.every(n => typeof n.level === 'number' && n.level >= DYNAMIC_LEVELS.f * 0.9))

  // Every phrase in every piece has a valid dynamic mark and note levels
  for (const piece of Object.values(pieces)) {
    for (const sec of piece.sections) {
      for (const ph of sec.phrases) {
        assert.ok(Object.hasOwn(DYNAMIC_LEVELS, ph.dynamic), `${piece.title} / ${ph.title}`)
        assert.ok(ph.notes.every(n => typeof n.level === 'number' && n.level > 0 && n.level <= 1.2))
      }
    }
  }

  // Synth tone() reflects dynamics in gain peak and filter brightness
  const softCtx = createMockAudioContext()
  const loudCtx = createMockAudioContext()
  tone(softCtx, 67, 1, 0, 1, {}, 'solo', false, 0.48)
  tone(loudCtx, 67, 1, 0, 1, {}, 'solo', false, 1.0)
  const softPeak = softCtx.gainNodes[0].find(g => g.op === 'linear').v
  const loudPeak = loudCtx.gainNodes[0].find(g => g.op === 'linear').v
  assert.ok(loudPeak > softPeak * 1.8, `Expected loud synth peak (${loudPeak}) > soft peak (${softPeak})`)
  assert.ok(loudCtx.filterFreqs[0].v > softCtx.filterFreqs[0].v)

  // inferPhraseDynamic respects explicit dynamic property
  assert.equal(inferPhraseDynamic({ dynamic: 'ff', notes: [] }).mark, 'ff')
})

test('chord-symbol analyzer identifies Jarre harmonies and tracks active chord at playhead (KEYB-4 stage 5)', () => {
  // Direct triad check: G minor over G bass
  const gm = identifyChord([
    { hand: 0, m: 43, start: 0, end: 4 },
    { hand: 1, m: 62, start: 0, end: 4 },
    { hand: 1, m: 67, start: 0, end: 4 },
    { hand: 1, m: 70, start: 0, end: 4 }
  ], false)
  assert.equal(gm, 'Gm')

  // Oxygène 2 "Three chords" moves Gm -> F/G -> Cm/G
  const threeChords = pieces['oxygene-2'].sections[0].phrases[2]
  const chords = detectPhraseChords(threeChords, false)
  assert.ok(chords.length >= 2, 'Expected multiple chord spans in Three chords')
  assert.equal(chords[0].symbol, 'Gm')
  assert.equal(getActiveChord(chords, 0.5), 'Gm')
  assert.ok(chords.some(c => c.symbol.startsWith('Cm')))

  // Sharp spelling preference for Industrial Revolution
  const fSharpMinor = identifyChord([
    { hand: 0, m: 42, start: 0, end: 4 },
    { hand: 1, m: 66, start: 0, end: 4 },
    { hand: 1, m: 69, start: 0, end: 4 },
    { hand: 1, m: 73, start: 0, end: 4 }
  ], true)
  assert.equal(fSharpMinor, 'F♯m')
})

test('createPracticeStore persists Stage 5 ergonomics preferences and 0.05x ramped rates (KEYB-4 stage 5)', () => {
  const map = new Map()
  const storage = {
    getItem: k => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => map.set(k, String(v))
  }
  const store = createPracticeStore(storage, MIDI_STORAGE_KEY)
  store.save({
    rate: 0.65,
    countIn: true,
    tempoRamp: true,
    rampStep: 0.1,
    rampTarget: 0.9,
    showFingering: false,
    showChords: false,
    pedalSound: false
  })
  const reloaded = createPracticeStore(storage, MIDI_STORAGE_KEY).getState()
  assert.equal(reloaded.rate, 0.65)
  assert.equal(reloaded.countIn, true)
  assert.equal(reloaded.tempoRamp, true)
  assert.equal(reloaded.rampStep, 0.1)
  assert.equal(reloaded.rampTarget, 0.9)
  assert.equal(reloaded.showFingering, false)
  assert.equal(reloaded.showChords, false)
  assert.equal(reloaded.pedalSound, false)
})
