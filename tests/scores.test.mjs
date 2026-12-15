import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isBlack, makePhrase, pitch, rise, validVoices } from '../src/engine/dsl.mjs'
import { beatAt, computeKeyRange, delayedEntryText, groupStart, noteRange, timeAt } from '../src/engine/timing.mjs'
import { etude16, industrialRevolution, pieces } from '../src/scores/index.mjs'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const phrases = Array.from(etude16).flatMap(section => section.phrases)

test('the printed bars play in video order, including both endings', () => {
  const bars = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const repeat = first => [...bars(first, first + 7), ...bars(first, first + 6), first + 8]
  assert.deepEqual(phrases.flatMap(p => p.numbers), [
    ...bars(1, 8), ...repeat(9), ...repeat(18), ...repeat(27),
    ...bars(36, 43), ...bars(36, 43), ...repeat(44), ...repeat(53),
    ...bars(62, 69), ...repeat(70), ...bars(79, 86), ...bars(79, 86), ...bars(87, 95)
  ])
  assert.equal(phrases.length, 38)
  assert.deepEqual(Array.from(industrialRevolution, s => s.phrases.length), [13, 13, 8, 13])
})

test('the metronome, roll and video timestamps agree through the tempo changes', () => {
  let end = 5.1
  for (const ph of phrases) {
    assert.equal(ph.meter, 7)
    assert.equal(ph.length, ph.numbers.length * 7)
    assert.ok(Math.abs(ph.at - end) < 1e-6)
    for (let b = 0; b < ph.length; b += .5) {
      assert.equal(groupStart(ph, b), [0, 3, 5].includes(b % 7))
      assert.ok(timeAt(ph, b + .5) > timeAt(ph, b))
      assert.ok(Math.abs(beatAt(ph, timeAt(ph, b)) - b) < 1e-6)
    }
    end += timeAt(ph, ph.length)
  }
  for (const [bar, seconds] of [[36, 132.93], [44, 167.93], [62, 240.97], [91, 341.69]]) {
    assert.ok(Math.abs(phrases.find(p => p.numbers[0] === bar).at - seconds) < .02)
  }
  assert.ok(Math.abs(end - 357.78) < .02)
})

test('all notes fit the piano and each hand can step through every phrase', () => {
  const all = Object.values(pieces).flatMap(p => p.sections.flatMap(s => s.phrases))
  for (const ph of all) {
    const ends = new Map()
    for (const hand of [0, 1]) assert.ok(ph.notes.some(n => n.hand === hand), ph.title)
    for (const n of ph.notes) {
      assert.ok(n.m >= 21 && n.m <= 108, ph.title)
      assert.ok(n.start >= 0 && n.start < n.end && n.end <= ph.length, ph.title)
      assert.ok((ends.get(n.m) ?? 0) <= n.start, ph.title)
      ends.set(n.m, n.end)
    }
  }
})

// Times in seconds. Each opening figure comes from the right hand of the named phrase.
const recordings = [
  ['oxygene-2', 'Pq9syWwgSEA', 466, 'First sequence', 20.05, 'G4 D5 G5 A5 B♭5'],
  ['oxygene-4', 'KEZjFfk6fIQ', 246, 'Main theme', 25.04, 'C5 G4 E♭4 G4'],
  ['equinoxe-4', 'JqZs3i0QOr4', 423, 'Main theme', 63.31, 'D5 F5 D5 F5 E5 G5 F5 A5'],
  ['equinoxe-5', '7BtWhkk42wc', 235, 'Main theme', 28.28, 'D5 C5 D5 C5 D5 C5 B4 A4'],
  ['magnetic-fields-1', 'ZdCCPVt-tOI', 1078, 'G minor theme', 729.01, 'B♭4 C5 A4 F4'],
  ['magnetic-fields-2', '6GplAHmMNoA', 238, 'Main theme', 10.02, 'E♭5 F5 G5 F5 E♭5 G5'],
  ['souvenir-de-chine', 'JLNS_xE_OyM', 239, 'Main theme', 21.03, 'E♭4 G4 E♭4 F4 D4 F4'],
  ['rendez-vous-2', '-5LkP8Q8lH8', 657, 'Laser harp', 353.23, 'G5 F♯5 E5 D5 C5 B♭4 G4'],
  ['rendez-vous-4', 'i6JajLLJUtU', 231, 'Main theme', 9.80, 'C4 F4 A4 C4 B♭4']
]

test('each Jarre theme opens at its cue in the correct recording', () => {
  for (const [id, video, , name, at, opening] of recordings) {
    const piece = pieces[id]
    assert.equal(piece.artist, 'Jean-Michel Jarre', id)
    assert.equal(piece.video, video, id)
    const ph = piece.sections.flatMap(s => s.phrases).find(p => p.title === name)
    assert.ok(ph && Math.abs(ph.at - at) < .02, id)
    const melody = ph.notes.filter(n => n.hand === 1).map(n => n.label)
    assert.equal(melody.slice(0, opening.split(' ').length).join(' '), opening, id)
  }
  assert.equal(pieces['souvenir-de-chine'].english, 'Souvenir of China')
})

test('triplets and sixteenths keep exact attack times', () => {
  const starts = (id, count) => Array.from(pieces[id].sections[0].phrases[1].notes)
    .filter(n => n.hand === 1).slice(0, count).map(n => n.start)
  assert.deepEqual(starts('oxygene-4', 5), [0, 5 / 3, 2, 8 / 3, 8])
  assert.deepEqual(starts('magnetic-fields-2', 7), [0, .25, .5, .75, 1, 1.25, 2])
})

test('Jarre sections link to playable phrases in recording order', () => {
  for (const [id, , duration] of recordings) {
    const { title, sections } = pieces[id]
    assert.equal(sections.length, 4, title)
    let end = 0
    const titles = new Set()
    for (const section of sections) {
      assert.equal(section.at, section.phrases[0].at, title)
      for (const ph of section.phrases) {
        const where = `${title} / ${section.name} / ${ph.title}`
        assert.ok(ph.tip && ph.title && !titles.has(ph.title), where)
        titles.add(ph.title)
        assert.ok(ph.at >= end - .1, where)
        assert.equal(ph.meter, 4, where)
        assert.equal(ph.length % ph.meter, 0, where)
        assert.ok(ph.notes.length && ph.notes[0].start === 0, where)
        end = ph.at + timeAt(ph, ph.length)
        const lowest = []
        for (const n of ph.notes) {
          if (lowest[n.hand]?.start !== n.start) lowest[n.hand] = n
          assert.ok(n.m - lowest[n.hand].m <= 12, where)
          assert.ok(Math.abs(beatAt(ph, timeAt(ph, n.start)) - n.start) < 1e-6, where)
          assert.equal(groupStart(ph, n.start), n.start % ph.meter === 0, where)
        }
      }
    }
    assert.ok(end <= duration, title)
  }
})

test('the right hand crosses below the left, then reaches the high octaves', () => {
  const notes = (ph, t, hand) => Array.from(ph.notes)
    .filter(n => n.start === t && n.hand === hand).map(n => n.label)
  assert.deepEqual(notes(phrases[0], 0, 0), ['D3', 'G3'])
  assert.deepEqual(notes(phrases[0], 0, 1), [])
  assert.deepEqual([12, 12.5, 13, 13.5].flatMap(t => notes(phrases[0], t, 1)), ['G2', 'A2', 'G2', 'F♯2'])
  assert.deepEqual(notes(phrases[1], 0, 1), ['G5', 'G6'])
  assert.deepEqual(notes(phrases.at(-1), 28, 0), ['G1', 'G2'])
  assert.deepEqual(notes(phrases.at(-1), 28, 1), ['D6', 'B♭6', 'D7'])
})

test('all 11 built-in pieces keep full repertoire counts, Industrial Revolution structure, and Etude 16 hand spans', () => {
  const builtinPieces = Object.values(pieces).filter(p => p.origin === 'builtin')
  const allSections = builtinPieces.flatMap(p => p.sections)
  const allPhrases = allSections.flatMap(s => s.phrases)
  const allNotes = allPhrases.flatMap(ph => ph.notes)
  assert.equal(builtinPieces.length, 11)
  assert.equal(allSections.length, 44)
  assert.equal(allPhrases.length, 327)
  assert.equal(allNotes.length, 19483)

  const ir = pieces['industrial-revolution']
  assert.equal(ir.sections.length, 4)
  assert.equal(ir.sections.flatMap(s => s.phrases).length, 47)
  assert.equal(ir.sections.flatMap(s => s.phrases.flatMap(ph => ph.notes)).length, 3656)
  let prevAt = -1
  for (const [i, section] of ir.sections.entries()) {
    assert.ok(section.at >= 0, section.name)
    const sectionTitles = new Set(section.phrases.map(ph => ph.title))
    for (const highlight of ir.highlights[i]) {
      assert.ok(sectionTitles.has(highlight), `${section.name}: missing highlight ${highlight}`)
    }
    for (const ph of section.phrases) {
      const where = `${ir.title} / ${section.name} / ${ph.title}`
      assert.ok(ph.tip && ph.title, where)
      assert.ok(ph.at >= prevAt, where)
      prevAt = ph.at
      assert.ok(ph.meter === 3 || ph.meter === 4, where)
      assert.ok(ph.notes.length > 0, where)
      const lowest = []
      for (const n of ph.notes) {
        if (lowest[n.hand]?.start !== n.start) lowest[n.hand] = n
        assert.ok(n.m - lowest[n.hand].m <= 12, where)
        assert.ok(Math.abs(beatAt(ph, timeAt(ph, n.start)) - n.start) < 1e-6, where)
        assert.equal(groupStart(ph, n.start), n.start % ph.meter === 0, where)
      }
    }
  }

  for (const ph of phrases) {
    const lowest = []
    for (const n of ph.notes) {
      if (lowest[n.hand]?.start !== n.start) lowest[n.hand] = n
      assert.ok(n.m - lowest[n.hand].m <= 12, ph.title)
    }
  }
})

test('original technique drills pack provides 6 copyright-safe exportable exercises with valid spans and meters (KEYB-4 stage 6)', () => {
  const drills = pieces['technique-drills']
  assert.ok(drills)
  assert.equal(drills.origin, 'original')
  assert.equal(drills.exportable, true)
  assert.equal(drills.video, null)
  assert.equal(drills.sections.length, 2)
  const drillPhrases = drills.sections.flatMap(s => s.phrases)
  assert.equal(drillPhrases.length, 6)

  // Verify 7/8 rocking drill beatGroups and 3-against-2 polyrhythm attack alignment
  const sevenEight = drillPhrases[0]
  assert.equal(sevenEight.meter, 7)
  assert.deepEqual(sevenEight.beatGroups, [3, 2, 2])
  assert.equal(groupStart(sevenEight, 0), true)
  assert.equal(groupStart(sevenEight, 3), true)
  assert.equal(groupStart(sevenEight, 5), true)

  const poly = drillPhrases[1]
  const lhStarts = poly.notes.filter(n => n.hand === 0 && n.start < 1).map(n => n.start)
  const rhStarts = poly.notes.filter(n => n.hand === 1 && n.start < 1).map(n => Math.round(n.start * 6) / 6)
  assert.deepEqual(lhStarts, [0, 0.5])
  assert.deepEqual(rhStarts, [0, 1 / 3, 2 / 3])

  // Verify pedal leap drill carries explicit sustain spans
  const pedalDrill = drillPhrases[2]
  assert.equal(pedalDrill.pedals?.length, 4)

  // Every drill phrase fits <= 12-semitone hand span
  for (const ph of drillPhrases) {
    const lowest = []
    for (const n of ph.notes) {
      if (lowest[n.hand]?.start !== n.start) lowest[n.hand] = n
      assert.ok(n.m - lowest[n.hand].m <= 12, ph.title)
    }
  }
})

test('pitch() and rise() accept all 12 pitch classes in sharp and flat enharmonic spellings', () => {
  const enharmonics = [
    ['C4', 'B#3', 60],
    ['C#4', 'Db4', 61],
    ['D4', 'D4', 62],
    ['D#4', 'Eb4', 63],
    ['E4', 'Fb4', 64],
    ['F4', 'E#4', 65],
    ['F#4', 'Gb4', 66],
    ['G4', 'G4', 67],
    ['G#4', 'Ab4', 68],
    ['A4', 'A4', 69],
    ['A#4', 'Bb4', 70],
    ['B4', 'Cb5', 71]
  ]
  for (const [sharp, flat, midi] of enharmonics) {
    assert.equal(pitch(sharp), midi, sharp)
    assert.equal(pitch(flat), midi, flat)
  }
  assert.equal(pitch('Cb4'), 59)
  assert.throws(() => pitch('H4'), /Unknown note/)
  assert.throws(() => pitch('C##4'), /Unknown note/)
  assert.throws(() => pitch('Db'), /Unknown note/)

  assert.equal(rise('Db3', 12), 'Db4')
  assert.equal(rise('Gb3', 7), 'Db4')
  assert.equal(rise('F#3', 12), 'F#4')
  assert.equal(rise('Cb4', 1), 'C4')
  assert.equal(rise('E#4', -1), 'E4')
})

test('makePhrase() accepts multi-voice lines per hand and resolves same-pitch overlaps', () => {
  const ph = makePhrase(
    'Synthetic overlap fixture',
    0,
    100,
    'Original fixture testing multi-voice parsing and same-pitch overlap resolution.',
    ['Db3/4', '-/2 Db3/2'],
    ['Gb4/4', 'Gb4/1 Bb4/3'],
    'piano',
    4
  )
  assert.equal(ph.length, 4)
  const leftNotes = Array.from(ph.notes).filter(n => n.hand === 0)
  assert.deepEqual(
    leftNotes.map(n => [n.label, n.start, n.end]),
    [['D♭3', 0, 2], ['D♭3', 2, 4]]
  )
  // Unison same-start Gb4 merges to one note keeping the longer release (end = 4).
  const rightNotes = Array.from(ph.notes).filter(n => n.hand === 1)
  assert.deepEqual(
    rightNotes.map(n => [n.label, n.start, n.end]),
    [['G♭4', 0, 4], ['B♭4', 1, 4]]
  )
  assert.throws(
    () => makePhrase('Mismatched voice', 0, 100, 'tip', ['C3/4', 'G3/2'], 'C4/4', 'piano'),
    /voice beats/
  )
})

test('beatAt() clamps non-positive times to 0 and end times to phrase length', () => {
  const etudePhrase = etude16[0].phrases[0]
  assert.equal(beatAt(etudePhrase, -0.1), 0)
  assert.equal(beatAt(etudePhrase, 0), 0)
  assert.equal(beatAt(etudePhrase, etudePhrase.times.at(-1)), etudePhrase.length)
  assert.equal(beatAt(etudePhrase, etudePhrase.times.at(-1) + 5), etudePhrase.length)

  const jarrePhrase = pieces['oxygene-4'].sections[0].phrases[0]
  assert.equal(beatAt(jarrePhrase, -0.5), 0)
  assert.equal(beatAt(jarrePhrase, 0), 0)
})

test('groupStart() uses declarative beatGroups for arbitrary meters', () => {
  const sevenEight = { meter: 7, beatGroups: [2, 2, 3] }
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6].map(b => groupStart(sevenEight, b)),
    [true, false, true, false, true, false, false]
  )
  const sixEight = { meter: 6, beatGroups: [3, 3] }
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map(b => groupStart(sixEight, b)),
    [true, false, false, true, false, false]
  )
  const plainFour = { meter: 4 }
  assert.deepEqual(
    [0, 1, 2, 3].map(b => groupStart(plainFour, b)),
    [true, false, false, false]
  )
})

test('delayedEntryText() uses local cross-phrase offset and formats fractional counts cleanly', () => {
  const track = { meter: 7, length: 28, numbers: [1, 2, 3, 4] }
  const following = { meter: 7, length: 28, numbers: [5, 6, 7, 8] }
  // Entry in following phrase at local beat 12.5 -> bar 6, count 6.5 (not wrapped via %).
  const rollNotes = [{ start: 28 + 12.5, end: 28 + 13 }]
  assert.equal(
    delayedEntryText(track, following, rollNotes, 20, 4, 'count'),
    'Right hand enters in bar 6 on count 6.5'
  )
  // Triplet offset formats cleanly without raw floating-point noise.
  const tripletTrack = { meter: 4, length: 16 }
  const tripletNotes = [{ start: 16 + 4 + 2 / 3, end: 16 + 5 }]
  assert.equal(
    delayedEntryText(tripletTrack, tripletTrack, tripletNotes, 10, 4, 'beat'),
    'Right hand enters in bar 2 on beat 1.67'
  )
})

test('computeKeyRange() covers every phrase note within 88-key bounds on desktop and mobile viewports', () => {
  for (const [id, piece] of Object.entries(pieces)) {
    const full = noteRange(piece.sections.flatMap(s => s.phrases.flatMap(ph => ph.notes)))
    for (const section of piece.sections) {
      for (const ph of section.phrases) {
        const phraseRange = noteRange(ph.notes)
        for (const viewportWidth of [1280, 740, 580, 375]) {
          const [low, high] = computeKeyRange(piece.keyRange, full, phraseRange, viewportWidth)
          assert.ok(low >= 21 && high <= 108 && low < high, `${id} @ ${viewportWidth}px`)
          assert.ok(!isBlack(low) && !isBlack(high), `${id} white-key edges @ ${viewportWidth}px`)
          for (const n of ph.notes) {
            assert.ok(n.m >= low && n.m <= high, `${id} / ${ph.title} note ${n.label} outside [${low}, ${high}] @ ${viewportWidth}px`)
          }
        }
      }
    }
  }
})

test('every piece declares valid metadata, tone() voices, and existing SVG artwork IDs', () => {
  const voiceSet = new Set(validVoices)
  const svgIds = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g), m => m[1]))
  for (const [id, piece] of Object.entries(pieces)) {
    assert.ok(piece.theme === 'glass' || piece.theme === 'jarre', id)
    assert.ok(voiceSet.has(piece.defaultVoice), `${id} defaultVoice: ${piece.defaultVoice}`)
    assert.ok(svgIds.has(piece.artwork), `${id} artwork #${piece.artwork} missing in index.html`)
    assert.ok(piece.sourceLabel && piece.footerText && piece.beatLabel && piece.themesLabel, id)
    assert.ok(piece.guideCopy?.choose?.lead && piece.guideCopy?.sound, id)
    assert.ok(piece.keyRange?.mode === 'fixed' || piece.keyRange?.mode === 'adaptive', id)
    for (const section of piece.sections) {
      for (const ph of section.phrases) {
        assert.ok(voiceSet.has(ph.voice), `${id} / ${ph.title} voice: ${ph.voice}`)
      }
    }
  }
})
