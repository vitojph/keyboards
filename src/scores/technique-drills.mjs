import { eighths, makePhrase, pulse, repeat } from "../engine/dsl.mjs";

// Original copyright-safe technique drills inspired by minimalist piano and
// synthesizer-keyboard idioms. Contains no melodies or transcriptions from
// copyrighted works and is cleared for local MIDI export.
function techniqueDrills() {
  const sevenEight = makePhrase(
    '7/8 rocking pulse (3+2+2)',
    0,
    132,
    'Count 1 2 3 · 4 5 · 6 7. Anchor the left-hand bass on counts 1, 4 and 6 while the upper thumb rocks evenly.',
    [
      'A2/3 A2/2 A2/2 F2/3 F2/2 F2/2 G2/3 G2/2 G2/2 E2/3 E2/2 E2/2',
      'E3 A3 A3 E3 A3 E3 A3 C3 F3 F3 C3 F3 C3 F3 D3 G3 G3 D3 G3 D3 G3 B2 E3 E3 B2 E3 B2 E3'
    ],
    'C5/3 E5/2 D5/2 A4/3 C5/2 B4/2 B4/3 D5/2 C5/2 G4/3 B4/2 A4/2',
    'piano',
    7
  );
  sevenEight.meterLabel = '7/8';
  sevenEight.beatGroups = [3, 2, 2];

  const polyrhythm = makePhrase(
    '3-against-2 polyrhythm',
    0,
    84,
    'Keep the left-hand duplets steady on each half-beat while the right hand rolls even triplets across them.',
    [
      repeat(4, 'C3/3 G3/3'),
      repeat(4, 'Ab2/3 Eb3/3'),
      repeat(4, 'Eb3/3 Bb3/3'),
      repeat(4, 'G2/3 D3/3')
    ].join(' '),
    [
      repeat(4, 'Eb4/2 G4/2 C5/2'),
      repeat(4, 'Eb4/2 Ab4/2 C5/2'),
      repeat(4, 'Eb4/2 G4/2 Bb4/2'),
      repeat(4, 'D4/2 G4/2 B4/2')
    ].join(' '),
    'piano',
    4,
    6
  );

  const pedalLeap = makePhrase(
    'Pedal & register leaps',
    0,
    96,
    'Depress the sustain pedal cleanly on beat 1 of each bar to carry the low octave while the right hand leaps up.',
    'D2+D3/2 A3/2 Bb1+Bb2/2 F3/2 C2+C3/2 G3/2 A1+A2/2 E3/2',
    'F4+A4/1 D5/1 F5+A5/2 D4+F4/1 Bb4/1 D5+F5/2 E4+G4/1 C5/1 E5+G5/2 C4+E4/1 A4/1 C5+E5/2',
    'piano',
    4
  );
  pedalLeap.pedals = [
    { start: 0, end: 4 },
    { start: 4, end: 8 },
    { start: 8, end: 12 },
    { start: 12, end: 16 }
  ];

  const octavePulse = makePhrase(
    'Octave-pulse bass',
    0,
    112,
    'Lock the left-hand dotted-quarter and eighth octave pulse while the right hand holds smooth chords above it.',
    pulse('E2 C2 D2 B1'),
    'E4+G4+B4/3 B4/1 E4+G4+C5/3 C5/1 F#4+A4+D5/3 D5/1 D4+F#4+B4/4',
    'solo',
    4
  );

  const arpeggio = makePhrase(
    'Arpeggio independence',
    0,
    108,
    'Keep the right-hand sixteenth-note synth arpeggio light and even while the left hand changes bass octaves every half bar.',
    'G2+G3/8 G2+G3/8 Eb2+Eb3/8 Eb2+Eb3/8 F2+F3/8 F2+F3/8 D2+D3/8 D2+D3/8',
    [
      repeat(4, 'G4 Bb4 D5 Bb4'),
      repeat(4, 'G4 Bb4 Eb5 Bb4'),
      repeat(4, 'F4 A4 C5 A4'),
      repeat(4, 'F4 A4 D5 A4')
    ].join(' '),
    'bell',
    4,
    4
  );

  const brassStabs = makePhrase(
    'Syncopated brass stabs',
    0,
    116,
    'Drive steady detached octaves in the left hand and punch the offbeat right-hand triads cleanly.',
    eighths([
      repeat(4, 'C2 C3'),
      repeat(4, 'F2 F3'),
      repeat(4, 'Ab1 Ab2'),
      repeat(4, 'G1 G2')
    ].join(' ')),
    [
      '-/.5 C4+Eb4+G4!/.5 -/1 C4+Eb4+G4!/.5 -/.5 C4+Eb4+G4!/1',
      '-/.5 C4+F4+Ab4!/.5 -/1 C4+F4+Ab4!/.5 -/.5 C4+F4+Ab4!/1',
      '-/.5 C4+Eb4+Ab4!/.5 -/1 C4+Eb4+Ab4!/.5 -/.5 C4+Eb4+Ab4!/1',
      '-/.5 B3+D4+G4!/.5 -/1 B3+D4+G4!/.5 -/.5 B3+D4+G4!/1'
    ].join(' '),
    'brass',
    4
  );

  return [
    { name: 'Minimalist Drills', at: 0, phrases: [sevenEight, polyrhythm, pedalLeap] },
    { name: 'Synth-Piano Drills', at: 0, phrases: [octavePulse, arpeggio, brassStabs] }
  ];
}

export { techniqueDrills };
