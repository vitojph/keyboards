// Piano practice ergonomics: 1-bar count-in, A-B bar loops, tempo ramp,
// sustain pedal damper spans, structured fingerings, dynamics, and chord overlays.

import { groupStart, timeAt } from "./timing.mjs";

const SHARP_ROOTS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

const DYNAMIC_LEVELS = {
  pp: 0.48,
  p: 0.62,
  mp: 0.74,
  mf: 0.86,
  f: 0.98,
  ff: 1.1
};

const MIN_PRACTICE_RATE = 0.25;
const MAX_PRACTICE_RATE = 1.25;

function clampPracticeRate(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  const clamped = Math.max(MIN_PRACTICE_RATE, Math.min(MAX_PRACTICE_RATE, n));
  return Math.round(clamped * 20) / 20;
}

function formatRateLabel(rate) {
  const clean = Math.round(rate * 100) / 100;
  return clean + '×';
}

// --- A-B Bar Loops ---

function getPhraseBarCount(track) {
  if (!track || !track.meter || !track.length) return 1;
  return Math.max(1, Math.ceil(track.length / track.meter - 1e-6));
}

function getBarLabel(track, barIndex) {
  const idx = Math.max(0, Math.floor(barIndex));
  return String(track?.numbers?.[idx] ?? (idx + 1));
}

function getBarBounds(track, barIndex) {
  const count = getPhraseBarCount(track);
  const idx = Math.max(0, Math.min(count - 1, Math.floor(barIndex)));
  const start = idx * track.meter;
  const end = Math.min(track.length, (idx + 1) * track.meter);
  return { barIndex: idx, start, end, label: getBarLabel(track, idx) };
}

function normalizeLoopRange(track, startBar = null, endBar = null) {
  const barCount = getPhraseBarCount(track);
  if (!track || (startBar == null && endBar == null)) {
    return {
      active: false,
      startBar: 0,
      endBar: barCount - 1,
      startBeat: 0,
      endBeat: track?.length ?? 0,
      label: 'Full'
    };
  }
  let a = startBar == null ? 0 : Math.max(0, Math.min(barCount - 1, Math.floor(startBar)));
  let b = endBar == null ? barCount - 1 : Math.max(0, Math.min(barCount - 1, Math.floor(endBar)));
  if (a > b) [a, b] = [b, a];
  const startBeat = a * track.meter;
  const endBeat = Math.min(track.length, (b + 1) * track.meter);
  const active = startBeat > 1e-6 || endBeat < track.length - 1e-6;
  const labelA = getBarLabel(track, a);
  const labelB = getBarLabel(track, b);
  return {
    active,
    startBar: a,
    endBar: b,
    startBeat,
    endBeat,
    label: active ? (a === b ? `Bar ${labelA}` : `Bars ${labelA}–${labelB}`) : 'Full'
  };
}

// --- 1-Bar Count-In ---

function createCountInPlan(track, rate = 1, startBeat = 0) {
  const safeRate = clampPracticeRate(rate);
  const beats = Math.max(1, Math.round(track?.meter || 4));
  const times = [0];
  const baseBeat = Math.max(0, Math.floor(startBeat / beats) * beats);
  for (let i = 0; i < beats; i++) {
    let beatSec;
    if (track?.times) {
      const idx = Math.min(track.times.length - 2, baseBeat + i);
      beatSec = Math.max(0.05, (track.times[idx + 1] - track.times[idx]) / safeRate);
    } else {
      beatSec = 60 / ((track?.bpm || 120) * safeRate);
    }
    times.push(times.at(-1) + beatSec);
  }
  const accents = [];
  for (let i = 0; i < beats; i++) {
    accents.push({
      beat: i,
      downbeat: i === 0,
      group: groupStart(track, i)
    });
  }
  return {
    beats,
    times,
    accents,
    totalDuration: times.at(-1),
    startBeat,
    rate: safeRate
  };
}

function countInBeatAt(plan, elapsedSec) {
  if (!plan || elapsedSec < 0) return 0;
  if (elapsedSec >= plan.totalDuration) return plan.beats;
  for (let i = 0; i < plan.beats; i++) {
    if (elapsedSec < plan.times[i + 1]) return i;
  }
  return plan.beats;
}

// --- Progressive Tempo Ramp ---

function computeNextRampRate(currentRate, {
  enabled = false,
  step = 0.05,
  target = 1,
  clean = true
} = {}) {
  const cur = clampPracticeRate(currentRate);
  const tgt = clampPracticeRate(target);
  const inc = Math.max(0.05, Math.round(Number(step || 0.05) * 20) / 20);
  if (!enabled || !clean) {
    return { changed: false, nextRate: cur, reachedTarget: cur >= tgt - 1e-6 };
  }
  if (cur >= tgt - 1e-6) {
    return { changed: false, nextRate: cur, reachedTarget: true };
  }
  const nextRate = Math.min(tgt, clampPracticeRate(cur + inc));
  return {
    changed: nextRate > cur + 1e-6,
    nextRate,
    reachedTarget: nextRate >= tgt - 1e-6
  };
}

// --- Sustain Pedal Damper Modeling ---

function getActivePedal(pedals, beat) {
  if (!pedals?.length) return null;
  for (const p of pedals) {
    if (beat >= p.start - 1e-6 && beat < p.end - 1e-6) return p;
  }
  return null;
}

function resolveDamperRelease(note, pedals) {
  if (!note || !pedals?.length) {
    return { releaseBeat: note?.end ?? 0, sustainedByPedal: false };
  }
  let releaseBeat = note.end;
  let sustainedByPedal = false;
  for (const p of pedals) {
    // Damper catches any note sounding during the pedal depression.
    if (note.start < p.end - 1e-6 && note.end > p.start + 1e-6 && p.end > releaseBeat + 1e-6) {
      releaseBeat = p.end;
      sustainedByPedal = true;
    }
  }
  return { releaseBeat, sustainedByPedal };
}

function phraseDurationSec(track, startBeat, endBeat, rate = 1) {
  return (timeAt(track, endBeat) - timeAt(track, startBeat)) / rate;
}

// --- Structured Fingering Annotations ---

function chordFingerings(sortedNotes, hand) {
  const count = sortedNotes.length;
  if (count === 0) return [];
  if (count === 1) return [null];
  const low = sortedNotes[0].m;
  const high = sortedNotes[count - 1].m;
  const span = high - low;
  if (count === 2) {
    if (span >= 8) return hand === 1 ? [1, 5] : [5, 1];
    if (span >= 5) return hand === 1 ? [1, 4] : [5, 2];
    return hand === 1 ? [1, 3] : [4, 2];
  }
  if (count === 3) {
    if (span <= 6) return hand === 1 ? [1, 2, 4] : [4, 2, 1];
    return hand === 1 ? [1, 3, 5] : [5, 3, 1];
  }
  if (count === 4) {
    return hand === 1 ? [1, 2, 3, 5] : [5, 3, 2, 1];
  }
  return sortedNotes.map((_, i) => {
    const idx = Math.min(4, Math.round((i / Math.max(1, count - 1)) * 4));
    return hand === 1 ? idx + 1 : 5 - idx;
  });
}

function annotateHandFingering(handNotes, hand) {
  // Group simultaneous attacks
  const groups = [];
  for (const n of handNotes) {
    const last = groups.at(-1);
    if (last && Math.abs(last.start - n.start) < 1e-6) last.notes.push(n);
    else groups.push({ start: n.start, notes: [n] });
  }
  let prevMidi = null;
  let prevFinger = hand === 1 ? 1 : 5;

  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g].notes.sort((a, b) => a.m - b.m);
    if (grp.length >= 2) {
      const suggested = chordFingerings(grp, hand);
      grp.forEach((n, i) => {
        if (!n.finger) n.finger = suggested[i];
      });
      prevMidi = hand === 1 ? grp[grp.length - 1].m : grp[0].m;
      prevFinger = hand === 1 ? grp[grp.length - 1].finger : grp[0].finger;
      continue;
    }
    const n = grp[0];
    if (n.finger) {
      prevMidi = n.m;
      prevFinger = n.finger;
      continue;
    }
    const nextGrp = groups[g + 1]?.notes;
    const nextMidi = nextGrp?.length ? (hand === 1 ? nextGrp[0].m : nextGrp[nextGrp.length - 1].m) : null;

    let finger;
    if (prevMidi == null) {
      // Opening note: look ahead to pick a comfortable anchor finger.
      if (nextMidi == null || nextMidi === n.m) {
        finger = hand === 1 ? 2 : 3;
      } else if (hand === 1) {
        finger = nextMidi > n.m ? (nextMidi - n.m >= 7 ? 1 : 2) : (n.m - nextMidi >= 7 ? 5 : 4);
      } else {
        finger = nextMidi > n.m ? (nextMidi - n.m >= 7 ? 5 : 4) : (n.m - nextMidi >= 7 ? 1 : 2);
      }
    } else {
      const diff = n.m - prevMidi;
      if (diff === 0) {
        finger = prevFinger;
      } else if (hand === 1) {
        // Right hand: ascending pitch increases finger number (1 -> 5).
        if (diff > 0) {
          const step = diff <= 2 ? 1 : diff <= 5 ? 2 : diff <= 8 ? 3 : 4;
          const candidate = prevFinger + step;
          finger = candidate <= 5 ? candidate : (nextMidi != null && nextMidi > n.m ? 1 : 5);
        } else {
          const step = -diff <= 2 ? 1 : -diff <= 5 ? 2 : -diff <= 8 ? 3 : 4;
          const candidate = prevFinger - step;
          finger = candidate >= 1 ? candidate : (nextMidi != null && nextMidi < n.m ? 3 : 1);
        }
      } else {
        // Left hand: ascending pitch decreases finger number (5 -> 1).
        if (diff > 0) {
          const step = diff <= 2 ? 1 : diff <= 5 ? 2 : diff <= 8 ? 3 : 4;
          const candidate = prevFinger - step;
          finger = candidate >= 1 ? candidate : (nextMidi != null && nextMidi > n.m ? 3 : 1);
        } else {
          const step = -diff <= 2 ? 1 : -diff <= 5 ? 2 : -diff <= 8 ? 3 : 4;
          const candidate = prevFinger + step;
          finger = candidate <= 5 ? candidate : (nextMidi != null && nextMidi < n.m ? 5 : 4);
        }
      }
    }
    n.finger = Math.max(1, Math.min(5, finger));
    prevMidi = n.m;
    prevFinger = n.finger;
  }
}

function annotatePhraseFingering(phrase) {
  if (!phrase?.notes?.length) return phrase;
  const lh = phrase.notes.filter(n => n.hand === 0).sort((a, b) => a.start - b.start || a.m - b.m);
  const rh = phrase.notes.filter(n => n.hand === 1).sort((a, b) => a.start - b.start || a.m - b.m);
  annotateHandFingering(lh, 0);
  annotateHandFingering(rh, 1);
  return phrase;
}

// --- Dynamics ---

function levelToDynamic(level) {
  const v = Number(level);
  if (!Number.isFinite(v)) return 'mf';
  if (v <= 0.5) return 'pp';
  if (v <= 0.66) return 'p';
  if (v <= 0.79) return 'mp';
  if (v <= 0.91) return 'mf';
  if (v <= 1.04) return 'f';
  return 'ff';
}

function inferPhraseDynamic(phrase) {
  if (!phrase) return { mark: 'mf', level: DYNAMIC_LEVELS.mf };
  if (phrase.dynamic && Object.hasOwn(DYNAMIC_LEVELS, phrase.dynamic)) {
    return { mark: phrase.dynamic, level: DYNAMIC_LEVELS[phrase.dynamic] };
  }
  const explicitLevels = phrase.notes?.filter(n => typeof n.level === 'number').map(n => n.level) || [];
  if (explicitLevels.length) {
    const avg = explicitLevels.reduce((a, b) => a + b, 0) / explicitLevels.length;
    return { mark: levelToDynamic(avg), level: Math.round(avg * 100) / 100 };
  }
  const text = `${phrase.title || ''} ${phrase.tip || ''}`;
  let mark = 'mf';
  if (/\b(fading|fade|whisper|pianissimo|very quiet)\b/i.test(text)) mark = 'pp';
  else if (/\b(quiet|softly|soft|distant|gentle|echo|hushed)\b/i.test(text)) mark = 'p';
  else if (/\b(light|lightly|delicate|ripple|bell|calm|steady)\b/i.test(text)) mark = 'mp';
  else if (/\b(fortissimo|climax|thunder|roar|full power)\b/i.test(text)) mark = 'ff';
  else if (/\b(brass|refrain|main theme|laser harp|anthem|finale|bold|strong|power|heavy|accent|solo|lead)\b/i.test(text) || phrase.voice === 'brass') mark = 'f';
  else if (phrase.voice === 'pad') mark = 'p';
  else if (phrase.voice === 'bell') mark = 'mp';
  else if (phrase.voice === 'strings') mark = 'mf';
  return { mark, level: DYNAMIC_LEVELS[mark] };
}

function applyPhraseDynamics(phrase) {
  if (!phrase?.notes?.length) return phrase;
  const dyn = inferPhraseDynamic(phrase);
  phrase.dynamic = dyn.mark;
  phrase.dynamicLevel = dyn.level;
  for (const n of phrase.notes) {
    if (typeof n.level !== 'number') {
      // Slight natural balance: melody hand carries full phrase level, accompaniment sits subtly under.
      const balance = n.hand === 1 ? 1 : 0.92;
      n.level = Math.round(dyn.level * balance * 100) / 100;
    }
  }
  return phrase;
}

// --- Chord-Symbol Overlays ---

const CHORD_TEMPLATES = [
  { suffix: '', intervals: [0, 4, 7], bonus: 3 },
  { suffix: 'm', intervals: [0, 3, 7], bonus: 3 },
  { suffix: '5', intervals: [0, 7], bonus: 0.5 },
  { suffix: '7', intervals: [0, 4, 7, 10], bonus: 2.5 },
  { suffix: 'm7', intervals: [0, 3, 7, 10], bonus: 2.5 },
  { suffix: 'maj7', intervals: [0, 4, 7, 11], bonus: 2.2 },
  { suffix: 'dim', intervals: [0, 3, 6], bonus: 1.5 },
  { suffix: 'sus4', intervals: [0, 5, 7], bonus: 1.2 },
  { suffix: 'sus2', intervals: [0, 2, 7], bonus: 1.0 },
  { suffix: 'aug', intervals: [0, 4, 8], bonus: 1.0 }
];

function identifyChord(notes, preferSharps = false) {
  if (!notes?.length) return null;
  const weights = new Float64Array(12);
  let bassMidi = Infinity;
  let bassPc = null;
  for (const n of notes) {
    const pc = ((n.m % 12) + 12) % 12;
    const dur = Math.max(0.25, n.end - n.start);
    weights[pc] += dur * (n.hand === 0 ? 1.35 : 1);
    if (n.m < bassMidi) {
      bassMidi = n.m;
      bassPc = pc;
    }
  }
  const activePcs = [];
  for (let pc = 0; pc < 12; pc++) {
    if (weights[pc] > 0) activePcs.push(pc);
  }
  if (!activePcs.length) return null;

  const rootNames = preferSharps ? SHARP_ROOTS : FLAT_ROOTS;
  if (activePcs.length === 1) {
    return rootNames[activePcs[0]];
  }

  let best = null;
  for (let root = 0; root < 12; root++) {
    if (weights[root] === 0) continue;
    for (const tpl of CHORD_TEMPLATES) {
      const expected = new Set(tpl.intervals.map(iv => (root + iv) % 12));
      let matchedWeight = 0;
      let outsideWeight = 0;
      let matchedTones = 0;
      for (const pc of activePcs) {
        if (expected.has(pc)) {
          matchedWeight += weights[pc];
          matchedTones++;
        } else {
          outsideWeight += weights[pc];
        }
      }
      // Require at least 2 matching tones (root + 3rd or 5th)
      if (matchedTones < 2) continue;
      // If it's a triad/7th, prefer having the defining 3rd (or sus tone)
      const thirdPc = (root + tpl.intervals[1]) % 12;
      if (weights[thirdPc] === 0) continue;

      const missingCount = tpl.intervals.length - matchedTones;
      const rootIsBass = root === bassPc ? 2.4 : 0;
      const bassInChord = expected.has(bassPc) ? 0.6 : -0.8;
      const score = matchedWeight * 2 - outsideWeight * 1.4 - missingCount * 1.8 + tpl.bonus + rootIsBass + bassInChord;
      if (!best || score > best.score) {
        best = { root, suffix: tpl.suffix, score, expected };
      }
    }
  }

  if (!best) return rootNames[bassPc];
  const rootName = rootNames[best.root];
  const slash = bassPc != null && bassPc !== best.root ? '/' + rootNames[bassPc] : '';
  return rootName + best.suffix + slash;
}

function detectPhraseChords(phrase, preferSharps = false) {
  if (!phrase?.notes?.length) return [];
  if (Array.isArray(phrase.chords) && phrase.chords.length) {
    return phrase.chords.map(c => ({ ...c }));
  }
  const meter = phrase.meter || 4;
  const barCount = getPhraseBarCount(phrase);
  const raw = [];
  for (let b = 0; b < barCount; b++) {
    const start = b * meter;
    const end = Math.min(phrase.length, (b + 1) * meter);
    const barNotes = phrase.notes.filter(n => n.start < end - 1e-6 && n.end > start + 1e-6);
    if (!barNotes.length) continue;
    // Check if LH bass changes at the half-bar in 4/4
    const half = start + meter / 2;
    const firstBass = barNotes.filter(n => n.hand === 0 && n.start < half - 1e-6);
    const secondBass = barNotes.filter(n => n.hand === 0 && n.start >= half - 1e-6);
    const splitHalf = meter === 4 && firstBass.length && secondBass.length &&
      (firstBass[0].m % 12) !== (secondBass[0].m % 12);

    if (splitHalf) {
      const n1 = barNotes.filter(n => n.start < half - 1e-6);
      const n2 = barNotes.filter(n => n.start >= half - 1e-6 || n.end > half + 1e-6);
      const s1 = identifyChord(n1, preferSharps);
      const s2 = identifyChord(n2, preferSharps);
      if (s1) raw.push({ start, end: half, symbol: s1 });
      if (s2) raw.push({ start: half, end, symbol: s2 });
    } else {
      const sym = identifyChord(barNotes, preferSharps);
      if (sym) raw.push({ start, end, symbol: sym });
    }
  }
  // Merge consecutive identical chord symbols
  const merged = [];
  for (const item of raw) {
    const prev = merged.at(-1);
    if (prev && prev.symbol === item.symbol && Math.abs(prev.end - item.start) < 1e-6) {
      prev.end = item.end;
    } else {
      merged.push(item);
    }
  }
  return merged;
}

function getActiveChord(chords, beat) {
  if (!chords?.length) return '';
  for (const c of chords) {
    if (beat >= c.start - 1e-6 && beat < c.end - 1e-6) return c.symbol;
  }
  return '';
}

function enrichPiecePracticeData(piece) {
  if (!piece?.sections) return piece;
  const preferSharps = piece.spellings === 'sharps';
  for (const section of piece.sections) {
    for (const phrase of section.phrases) {
      annotatePhraseFingering(phrase);
      applyPhraseDynamics(phrase);
      if (!phrase.chords) {
        phrase.chords = detectPhraseChords(phrase, preferSharps);
      }
    }
  }
  return piece;
}

export {
  DYNAMIC_LEVELS,
  MIN_PRACTICE_RATE,
  MAX_PRACTICE_RATE,
  clampPracticeRate,
  formatRateLabel,
  getPhraseBarCount,
  getBarLabel,
  getBarBounds,
  normalizeLoopRange,
  createCountInPlan,
  countInBeatAt,
  computeNextRampRate,
  getActivePedal,
  resolveDamperRelease,
  phraseDurationSec,
  annotatePhraseFingering,
  levelToDynamic,
  inferPhraseDynamic,
  applyPhraseDynamics,
  identifyChord,
  detectPhraseChords,
  getActiveChord,
  enrichPiecePracticeData
};
