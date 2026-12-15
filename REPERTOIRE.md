# Score Authoring, Asset Rights & Copyright Policy

This document describes the score DSL used by Keyboards, how to add original practice material, the rights status of assets in this repository, and how to practice copyrighted repertoire legally without committing protected scores to Git.

## Score DSL reference

Built-in scores and drills live in `src/scores/*.mjs` and are parsed by `src/engine/dsl.mjs`.

### Note and chord syntax

Tokens in a voice string are separated by whitespace:

| Syntax | Meaning | Example |
| --- | --- | --- |
| `<Letter>[#\|b]<Octave>` | Pitch (`A0`–`C8`), supporting all 12 pitch classes in sharp and flat enharmonic spellings (`Db`, `Gb`, `Cb`, `Fb`, `E#`, `B#`) | `C4`, `Eb4`, `F#3`, `Cb5` |
| `Note+Note` | Simultaneous chord | `C4+Eb4+G4` |
| `Token/Duration` | Duration in grid units (defaults to `1`) | `D3/3`, `G4/.5`, `A4/1.5` |
| `Token!` | Shortened staccato release (64% of duration without shifting the next attack) | `C4+Eb4+G4!/.5` |
| `-` or `-/Duration` | Rest | `-`, `-/2`, `-/.5` |

### Phrase builder and helpers

- `makePhrase(title, at, bpm, tip, left, right, voice, meter = 4, division = 1)`
  - `left` and `right` accept either a single voice string or an array of voice strings (multi-voice polyphony per hand). All voices in both hands must have equal total length.
  - `division` divides grid units into beats (`division = 1` means quarter/eighth units directly; `division = 3` puts triplets on an integer grid; `division = 4` puts sixteenths on an integer grid; `division = 6` supports simultaneous duplets `/3` and triplets `/2` for 3-against-2 polyrhythms).
  - Same-pitch overlaps are resolved automatically via `resolveOverlaps()`: simultaneous unisons keep the longer release, and re-struck pitches trim the earlier note at the new attack.
- `repeat(count, pattern)` repeats a pattern string `count` times.
- `rise(noteName, semitones)` transposes a note by `semitones`, preserving flat spelling when the input uses `b`.
- `bars(noteList, beats = 4)` turns space-separated notes into bar-length tokens.
- `pulse(rootList)` expands each root into a 4-beat dotted-quarter / eighth octave-fifth pulse.
- `eighths(noteList)` turns space-separated notes into short eighth-note tokens (`!/.5`).
- `arrangement(bpm, division = 1)` builds sequential sections with running timestamps (`section(name, start, tempo)` and `play(title, tip, left, right, voice)`).

### Valid synthesizer voices

Every phrase `voice` and piece `defaultVoice` must be one of:

`piano`, `bell`, `brass`, `solo`, `strings`, `pad`

### Optional phrase annotations

Phrases may attach additional practice metadata:

- `meterLabel` (e.g. `'7/8'`) and `beatGroups` (e.g. `[3, 2, 2]`): drive the beat-group meter widget and metronome accents per phrase (falling back to the piece-level values).
- `pedals`: array of `{ start, end }` beat intervals rendered on the sky-blue `Ped` lane and modeled by Web Audio damper release.
- `numbers`: array of printed bar numbers for pieces with repeats or alternate endings.
- `times`: optional beat-to-second lookup table for phrases with tempo changes.
- Fingering (`finger` on notes), dynamics (`dynamic` / `dynamicLevel`), and chord overlays (`chords`) are enriched automatically by `enrichPiecePracticeData()` in `src/engine/practice-ergonomics.mjs`.

### Piece metadata and registration

Register new pieces in `src/scores/index.mjs` with:

- `origin`: `'original'` for original exercises/public-domain works authored for this repo, `'builtin'` for legacy non-exportable study reductions, or `'local'` for IndexedDB imports.
- `exportable`: set `true` only when redistribution/export rights are verified (`origin: 'original'` or `'local'`).
- `theme`: `'glass'` or `'jarre'`.
- `artwork`: ID of an existing inline SVG element in `src/template.html` (e.g. `'ribbon'`).
- `keyRange`: `{ mode: 'adaptive', maxLow: 36, mobileMaxLow: 48 }` or `{ mode: 'fixed', low, high, ... }`.
- `guideCopy`: `{ choose: { lead, beforeLink, linkText, afterLink }, meter, sustain, sound }`.

### Worked original example

```js
import { makePhrase } from "../engine/dsl.mjs";

export function sampleDrill() {
  const phrase = makePhrase(
    'Broken triad study',
    0,
    96,
    'Keep the left-hand fifth steady while the right hand rolls even quarter notes.',
    'C3+G3/4 F3+C4/4 G2+D3/4 C3+G3/4',
    'E4 G4 C5 G4 F4 A4 C5 A4 D4 G4 B4 G4 E4 G4 C5/2',
    'piano',
    4
  );
  return [{ name: 'Warmup', at: 0, phrases: [phrase] }];
}
```

After adding or editing a score module, rebuild and verify:

```sh
npm run build
npm test
npm run test:browser
```

---

## Asset rights inventory

| Asset | Location | Rights status | Exportable / Publishable |
| --- | --- | --- | --- |
| Application code, engine, UI, styles, inline SVG icons & artwork | `src/engine/`, `src/ui/`, `src/styles/`, `src/template.html`, `scripts/`, `tests/` | Original repository work | Original code (see Licensing below) |
| Original technique drills | `src/scores/technique-drills.mjs` (`origin: 'original'`) | Original copyright-safe exercises | `exportable: true` |
| Documentation | `README.md`, `REPERTOIRE.md` | Original repository work | Original docs |
| Built-in Philip Glass study transcription | `src/scores/etude-16.mjs` (`origin: 'builtin'`) | Copyrighted composition (Dunvagen Music Publishers / Wise Music Classical); unverified redistribution rights | `exportable: false` |
| Built-in Jean-Michel Jarre study reductions | `src/scores/oxygene.mjs`, `equinoxe.mjs`, `magnetic-fields.mjs`, `souvenir-de-chine.mjs`, `rendez-vous.mjs`, `industrial-revolution.mjs` (`origin: 'builtin'`) | Copyrighted compositions (Francis Dreyfus Music); unverified redistribution rights | `exportable: false` |
| Recording / video references | `video` IDs in `src/scores/` | External YouTube URLs only; no audio or video is bundled | Links only |

## Copyright policy and legal score sources

To respect composers and publishers:

1. **Do not commit copyrighted sheet music, MIDI files, or MusicXML files to Git.** Only original technique drills and verified public-domain works belong in tracked score modules.
2. **Use local client-side import for copyrighted repertoire.** Open **Import** in the app to load your own legally purchased `.mid`, `.musicxml`, `.xml`, or `.mxl` files. Imported scores are parsed in the browser and stored only in your device's `IndexedDB` (`Local library`).
3. **Verify repository visibility and asset rights before enabling public hosting.** Because `index.html` currently bundles the 11 built-in study arrangements alongside the original drills, review rights and repository visibility before publishing via GitHub Pages.

### Official sources for licensed editions

- **Philip Glass** (published by Dunvagen Music Publishers, distributed by Wise Music Classical / Chester Music / Hal Leonard):
  - *The Complete Piano Etudes* (all 20 etudes, catalog DU10967, ISBN 9781783058044)
  - *Solo Piano* (*Metamorphosis I–V*, *Mad Rush*) and *Glassworks: Opening* in print or as licensed individual digital editions on Musicnotes
- **Jean-Michel Jarre** (published under Francis Dreyfus Music):
  - Vintage out-of-print songbooks (*Oxygène*, *Équinoxe*, *Magnetic Fields*, *Rendez-Vous*) via second-hand dealers such as Discogs or eBay
  - Licensed individual piano-solo digital editions on Musicnotes, Sheet Music Direct, Quickpartitions, and synchronized play-along scores on Tomplay

## Licensing status

No `LICENSE` file has been added to this repository yet (all rights reserved by default until the repository owner selects a license).

Any open-source license added in the future applies solely to the original code, styles, inline SVG artwork, tests, documentation, and original technique drills (`src/scores/technique-drills.mjs`), and does not grant rights to any third-party copyrighted musical compositions.
