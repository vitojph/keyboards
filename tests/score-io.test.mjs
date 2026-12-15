import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { deflateRawSync } from 'node:zlib'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const scoresMatch = html.match(/<script id="scores">([\s\S]*?)<\/script>/)
const ioMatch = html.match(/<script id="score-io">([\s\S]*?)<\/script>/)
assert.ok(scoresMatch, 'index.html must contain <script id="scores">')
assert.ok(ioMatch, 'index.html must contain <script id="score-io">')

const env = runInNewContext(
  scoresMatch[1] + '\n' + ioMatch[1] + '\n' +
  '({ pieces, timeAt, beatAt, groupStart, noteRange, computeKeyRange, ' +
  'SCORE_IO_LIMITS, parseMidi, parseXmlSafe, extractMxlXml, parseMusicXml, parseScoreFile, ' +
  'mapNotesToHands, buildLocalPiece, canExportPiece, exportPhraseToMidi, exportPieceToMidi, createLocalScoreStore })',
  {
    TextDecoder,
    TextEncoder,
    Blob,
    DecompressionStream,
    structuredClone
  }
)

const {
  pieces, timeAt, beatAt, groupStart, noteRange, computeKeyRange,
  SCORE_IO_LIMITS, parseMidi, parseXmlSafe, extractMxlXml, parseMusicXml, parseScoreFile,
  mapNotesToHands, buildLocalPiece, canExportPiece, exportPhraseToMidi, exportPieceToMidi, createLocalScoreStore
} = env

// Minimal ZIP builder for original test fixtures (method 0 stored or method 8 deflate-raw).
function buildZip(files) {
  const localChunks = []
  const centralChunks = []
  let offset = 0

  for (const { name, content, method = 0, fakeUncompSize } of files) {
    const nameBytes = new TextEncoder().encode(name)
    const raw = typeof content === 'string' ? new TextEncoder().encode(content) : content
    const data = method === 8 ? new Uint8Array(deflateRawSync(raw)) : raw
    const uncompSize = fakeUncompSize ?? raw.byteLength

    const lh = new Uint8Array(30 + nameBytes.byteLength)
    const lv = new DataView(lh.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(8, method, true)
    lv.setUint32(18, data.byteLength, true)
    lv.setUint32(22, uncompSize, true)
    lv.setUint16(26, nameBytes.byteLength, true)
    lh.set(nameBytes, 30)
    localChunks.push(lh, data)

    const ch = new Uint8Array(46 + nameBytes.byteLength)
    const cv = new DataView(ch.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(10, method, true)
    cv.setUint32(20, data.byteLength, true)
    cv.setUint32(24, uncompSize, true)
    cv.setUint16(28, nameBytes.byteLength, true)
    cv.setUint32(42, offset, true)
    ch.set(nameBytes, 46)
    centralChunks.push(ch)

    offset += lh.byteLength + data.byteLength
  }

  const cdOffset = offset
  const cdSize = centralChunks.reduce((s, c) => s + c.byteLength, 0)
  const eocd = new Uint8Array(22)
  const ev = new DataView(eocd.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(8, files.length, true)
  ev.setUint16(10, files.length, true)
  ev.setUint32(12, cdSize, true)
  ev.setUint32(16, cdOffset, true)

  const total = cdOffset + cdSize + 22
  const out = new Uint8Array(total)
  let pos = 0
  for (const c of [...localChunks, ...centralChunks, eocd]) {
    out.set(c, pos)
    pos += c.byteLength
  }
  return out
}

// Original 2-bar, 2-staff MusicXML fixture (not derived from any copyrighted work).
const ORIGINAL_MUSICXML = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <work><work-title>Original Study in C</work-title></work>
  <identification><creator type="composer">Fixture Author</creator></identification>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>2</divisions>
        <key><fifths>0</fifths><mode>major</mode></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <staves>2</staves>
      </attributes>
      <direction><sound tempo="108"/></direction>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>
      <note><chord/><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff><tie type="start"/></note>
      <backup><duration>8</duration></backup>
      <note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><voice>2</voice><staff>2</staff></note>
      <note><pitch><step>G</step><octave>3</octave></pitch><duration>4</duration><voice>2</voice><staff>2</staff></note>
    </measure>
    <measure number="2">
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff><tie type="stop"/></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>
      <backup><duration>8</duration></backup>
      <note><pitch><step>F</step><octave>3</octave></pitch><duration>8</duration><voice>2</voice><staff>2</staff></note>
    </measure>
  </part>
</score-partwise>`

// Original 7/8 MusicXML fixture to verify compound meter beatGroups and times map.
const ORIGINAL_SEVEN_EIGHT_XML = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <work><work-title>Seven Eight Drill</work-title></work>
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>2</divisions>
        <time><beats>7</beats><beat-type>8</beat-type></time>
        <staves>2</staves>
      </attributes>
      <direction><sound tempo="100"/></direction>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>3</duration><voice>1</voice><staff>1</staff></note>
      <note><pitch><step>F</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><staff>1</staff></note>
      <note><pitch><step>A</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><staff>1</staff></note>
      <backup><duration>7</duration></backup>
      <note><pitch><step>D</step><octave>3</octave></pitch><duration>7</duration><voice>2</voice><staff>2</staff></note>
    </measure>
  </part>
</score-partwise>`

// Original single-track Format 0 MIDI fixture (split-point fallback + running status + vel=0 note-off).
function makeSingleTrackMidiFixture() {
  // MThd: format 0, 1 track, 480 ppqn
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0x01, 0xe0]
  // Track events: track name "Original Split Study", tempo 120 BPM (500000 us = 0x07A120), time sig 4/4,
  // C3 (48) + E4 (64) at tick 0 -> off at tick 480 (using running status + vel=0),
  // plus a percussion note on channel 9 that should be skipped.
  const name = Array.from(new TextEncoder().encode('Original Split Study'))
  const body = [
    0x00, 0xff, 0x03, name.length, ...name,
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
    0x00, 0xff, 0x58, 0x04, 0x04, 0x02, 24, 8,
    // Note on ch 0: C3 (48), vel 90
    0x00, 0x90, 48, 90,
    // Running status note on ch 0: E4 (64), vel 95
    0x00, 64, 95,
    // Percussion ch 9 note on (should be ignored)
    0x00, 0x99, 36, 100,
    // Delta 480 (0x83 0x60): note off ch 0 C3 via vel=0
    0x83, 0x60, 0x90, 48, 0,
    // Running status note off ch 0 E4 via vel=0
    0x00, 64, 0,
    // Percussion note off
    0x00, 0x89, 36, 0,
    // Out-of-range note (MIDI 12 < 21) should be filtered out
    0x00, 0x90, 12, 80,
    0x83, 0x60, 0x80, 12, 0,
    0x00, 0xff, 0x2f, 0x00
  ]
  const len = body.length
  const track = [0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff, ...body]
  return new Uint8Array([...header, ...track])
}

test('built-in copyrighted pieces are marked non-exportable and refused by MIDI export', () => {
  assert.equal(Object.keys(pieces).length, 11)
  for (const [id, p] of Object.entries(pieces)) {
    assert.equal(p.origin, 'builtin', id)
    assert.equal(p.exportable, false, id)
    assert.equal(canExportPiece(p), false, id)
    assert.throws(() => exportPieceToMidi(p), /verified rights/i, id)
    assert.throws(() => exportPhraseToMidi(p, p.sections[0].phrases[0]), /verified rights/i, id)
  }
})

test('parseMusicXml parses 2-staff piano score with chords, ties, backup, and tempo', () => {
  const parsed = parseMusicXml(ORIGINAL_MUSICXML, 'study.musicxml')
  assert.equal(parsed.title, 'Original Study in C')
  assert.equal(parsed.artist, 'Fixture Author')
  assert.equal(parsed.tempos[0].bpm, 108)
  assert.deepEqual({ ...parsed.timeSignatures[0] }, { beat: 0, numerator: 4, denominator: 4 })
  assert.equal(parsed.tracks.length, 2)

  // A4 at beat 2 tied across barline to beat 6 -> single note [2, 6]
  const a4 = parsed.notes.find(n => n.m === 69)
  assert.ok(a4, 'tied A4 note should exist')
  assert.equal(a4.start, 2)
  assert.equal(a4.end, 6)

  // Chord E4 + G4 at beat 0 on staff 1
  const chord = Array.from(parsed.notes).filter(n => n.start === 0 && n.staff === 1).map(n => n.m)
  assert.deepEqual(chord, [64, 67])

  const localPiece = buildLocalPiece(parsed, { barsPerPhrase: 1 })
  assert.equal(localPiece.origin, 'local')
  assert.equal(localPiece.exportable, true)
  assert.equal(localPiece.video, null)
  assert.equal(localPiece.sections.length, 1)
  assert.equal(localPiece.sections[0].phrases.length, 2)
  assert.equal(localPiece.sections[0].phrases[0].range, '1')
  assert.equal(localPiece.sections[0].phrases[1].range, '2')

  // Verify compatibility with Stage 1 player helpers.
  const full = noteRange(localPiece.sections.flatMap(s => s.phrases.flatMap(ph => ph.notes)))
  for (const ph of localPiece.sections[0].phrases) {
    assert.ok(timeAt(ph, ph.length) > 0)
    assert.equal(beatAt(ph, -0.5), 0)
    assert.equal(beatAt(ph, timeAt(ph, ph.length)), ph.length)
    const [low, high] = computeKeyRange(localPiece.keyRange, full, noteRange(ph.notes), 1280)
    for (const n of ph.notes) {
      assert.ok(n.m >= low && n.m <= high)
      assert.ok(n.start >= 0 && n.start < n.end && n.end <= ph.length)
    }
  }
})

test('parseMusicXml handles 7/8 compound meter with beatGroups and eighth-note times map', () => {
  const parsed = parseMusicXml(ORIGINAL_SEVEN_EIGHT_XML, 'seven-eight.musicxml')
  const localPiece = buildLocalPiece(parsed, { barsPerPhrase: 4 })
  assert.equal(localPiece.meterLabel, '7/8')
  assert.deepEqual(Array.from(localPiece.beatGroups), [3, 2, 2])
  const ph = localPiece.sections[0].phrases[0]
  assert.equal(ph.meter, 7)
  assert.equal(ph.length, 7)
  assert.ok(Array.isArray(ph.times) && ph.times.length === 8)
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(b => groupStart(ph, b)), [true, false, false, true, false, true, false])
  // At 100 quarter-note BPM, 7 eighth notes = 3.5 quarters = 2.1 seconds.
  assert.ok(Math.abs(timeAt(ph, 7) - 2.1) < 1e-6)
})

test('extractMxlXml and parseScoreFile unpack both stored and DEFLATE-compressed .mxl archives', async () => {
  const container = `<?xml version="1.0" encoding="UTF-8"?>
<container><rootfiles><rootfile full-path="scores/study.musicxml"/></rootfiles></container>`
  for (const method of [0, 8]) {
    const mxlBytes = buildZip([
      { name: 'META-INF/container.xml', content: container, method },
      { name: 'scores/study.musicxml', content: ORIGINAL_MUSICXML, method }
    ])
    const xml = await extractMxlXml(mxlBytes)
    assert.ok(xml.includes('Original Study in C'))
    const parsed = await parseScoreFile(mxlBytes, 'study.mxl')
    assert.equal(parsed.format, 'mxl')
    assert.equal(parsed.title, 'Original Study in C')
    assert.equal(parsed.notes.length, 7)
  }
})

test('parseMidi handles Format 0 single-track MIDI, running status, vel=0 note-off, and split-point fallback', () => {
  const midiBytes = makeSingleTrackMidiFixture()
  const parsed = parseMidi(midiBytes, 'split-study.mid')
  assert.equal(parsed.format, 'midi')
  assert.equal(parsed.title, 'Original Split Study')
  assert.equal(parsed.tempos[0].bpm, 120)
  // Percussion channel 9 and out-of-range MIDI 12 are excluded -> only C3 (48) and E4 (64).
  assert.deepEqual(Array.from(parsed.notes, n => n.m), [48, 64])

  const mappedDefault = mapNotesToHands(parsed, { mode: 'auto', splitMidi: 60 })
  assert.match(mappedDefault.summary, /Split at C4/i)
  assert.deepEqual(Array.from(mappedDefault.notes, n => [n.m, n.hand]), [[48, 0], [64, 1]])

  const mappedHighSplit = mapNotesToHands(parsed, { mode: 'split', splitMidi: 72 })
  assert.deepEqual(Array.from(mappedHighSplit.notes, n => [n.m, n.hand]), [[48, 0], [64, 0]])
})

test('authorized MIDI export round-trips an original local piece and phrase with hands, tempo, and meter intact', () => {
  const parsed = parseMusicXml(ORIGINAL_MUSICXML, 'study.musicxml')
  const localPiece = buildLocalPiece(parsed, { barsPerPhrase: 2 })
  assert.equal(canExportPiece(localPiece), true)

  const fullMidi = exportPieceToMidi(localPiece)
  assert.equal(new TextDecoder().decode(fullMidi.subarray(0, 4)), 'MThd')

  const reparsed = parseMidi(fullMidi, 'roundtrip.mid')
  assert.equal(reparsed.title, 'Original Study in C')
  assert.ok(Math.abs(reparsed.tempos[0].bpm - 108) < 0.2)
  assert.deepEqual({ ...reparsed.timeSignatures[0] }, { beat: 0, numerator: 4, denominator: 4 })
  // Separate Right Hand and Left Hand tracks
  assert.equal(reparsed.tracks.length, 2)
  const mapped = mapNotesToHands(reparsed, { mode: 'auto' })
  const lhPitches = Array.from(mapped.notes).filter(n => n.hand === 0).map(n => n.m)
  const rhPitches = Array.from(mapped.notes).filter(n => n.hand === 1).map(n => n.m)
  assert.deepEqual(lhPitches, [48, 55, 53]) // C3, G3, F3
  assert.deepEqual(rhPitches, [64, 67, 69, 72]) // E4, G4, A4, C5

  const phraseMidi = exportPhraseToMidi(localPiece, localPiece.sections[0].phrases[0])
  const reparsedPhrase = parseMidi(phraseMidi, 'phrase.mid')
  assert.equal(reparsedPhrase.notes.length, 7)
})

test('untrusted archive and XML inputs are safely rejected without crashing or expanding entities', async () => {
  // 1. XML ENTITY / Billion Laughs blocked
  assert.throws(
    () => parseXmlSafe('<!DOCTYPE lol [<!ENTITY lol "lol">]><score-partwise/>'),
    /Blocked untrusted XML/
  )
  assert.throws(
    () => parseXmlSafe('<!DOCTYPE score [<!ELEMENT a EMPTY>]><score-partwise/>'),
    /Blocked untrusted XML DOCTYPE/
  )

  // 2. ZIP path traversal blocked
  const traversalZip = buildZip([
    { name: '../escape.musicxml', content: ORIGINAL_MUSICXML, method: 0 }
  ])
  await assert.rejects(() => extractMxlXml(traversalZip), /unsafe archive path/i)

  // 3. ZIP bomb compression ratio blocked
  const bombZip = buildZip([
    { name: 'score.musicxml', content: 'A'.repeat(100), method: 8, fakeUncompSize: 5_000_000 }
  ])
  await assert.rejects(() => extractMxlXml(bombZip), /compression ratio/i)

  // 4. Oversized file rejected
  const fakeHuge = new Uint8Array(SCORE_IO_LIMITS.maxFileBytes + 1)
  assert.throws(() => parseMidi(fakeHuge, 'huge.mid'), /10 MB/)

  // 5. Corrupt MIDI header rejected
  assert.throws(() => parseMidi(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])), /MThd/)

  // 6. Script/HTML tags in MusicXML title remain inert text (not stripped into crashes, bounded length)
  const xssXml = ORIGINAL_MUSICXML.replace('Original Study in C', '&lt;img src=x onerror=alert(1)&gt;\x00Test')
  const parsedXss = parseMusicXml(xssXml, 'xss.musicxml')
  assert.ok(!parsedXss.title.includes('\x00'))
  assert.equal(parsedXss.title, '<img src=x onerror=alert(1)> Test')
})

test('createLocalScoreStore persists, lists, and removes local scores via IndexedDB and memory fallback', async () => {
  const parsed = parseMusicXml(ORIGINAL_MUSICXML, 'study.musicxml')
  const localPiece = buildLocalPiece(parsed, { id: 'local-study-1' })

  // In-memory fallback (when indexedDB is null)
  const memStore = createLocalScoreStore(null)
  assert.equal(memStore.persistent, false)
  assert.equal((await memStore.list()).length, 0)
  await memStore.save(localPiece)
  assert.equal((await memStore.list()).length, 1)
  await memStore.remove('local-study-1')
  assert.equal((await memStore.list()).length, 0)

  // Mock IndexedDB factory exercising open/onupgradeneeded/transaction/put/getAll/delete
  const records = new Map()
  const mockIdb = {
    open() {
      const req = {}
      const db = {
        objectStoreNames: { contains: () => false },
        createObjectStore() {},
        transaction() {
          const tx = {}
          const store = {
            put(val) { records.set(val.id, structuredClone(val)); queueMicrotask(() => tx.oncomplete?.()); return {} },
            getAll() {
              const r = {}
              queueMicrotask(() => { r.result = Array.from(records.values()); r.onsuccess?.(); tx.oncomplete?.() })
              return r
            },
            delete(id) { records.delete(id); queueMicrotask(() => tx.oncomplete?.()); return {} }
          }
          tx.objectStore = () => store
          return tx
        }
      }
      queueMicrotask(() => {
        req.result = db
        req.onupgradeneeded?.()
        req.onsuccess?.()
      })
      return req
    }
  }
  const idbStore = createLocalScoreStore(mockIdb)
  assert.equal(idbStore.persistent, true)
  await idbStore.save(localPiece)
  const loaded = await idbStore.list()
  assert.equal(loaded.length, 1)
  assert.equal(loaded[0].id, 'local-study-1')
  assert.equal(loaded[0].title, 'Original Study in C')
  await idbStore.remove('local-study-1')
  assert.equal((await idbStore.list()).length, 0)
})
