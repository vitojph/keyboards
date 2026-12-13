import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

// Run the same score code as the offline page, without starting the player.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const [, source] = html.match(/<script id="scores">([\s\S]*?)<\/script>/)
const { pieces, etude16, industrialRevolution, timeAt, beatAt, groupStart } =
  runInNewContext(source + '\n({ pieces, etude16, industrialRevolution, timeAt, beatAt, groupStart })')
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
