import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

// Run the same score code as the offline page, without starting the player.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const [, source] = html.match(/<script id="scores">([\s\S]*?)<\/script>/)
const { etude16, industrialRevolution, timeAt, beatAt, groupStart } =
  runInNewContext(source + '\n({ etude16, industrialRevolution, timeAt, beatAt, groupStart })')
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
  for (const ph of [...phrases, ...industrialRevolution.flatMap(s => s.phrases)]) {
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
