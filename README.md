# Keyboards

Keyboards is an interactive piano practice tool for ten pieces by Jean-Michel Jarre, Philip Glass’s _Étude No. 16_, and six original copyright-safe technique drills. A piano roll shows which keys to play and when. Teal notes mark the left hand. Orange notes mark the right hand.

Open [index.html](index.html) in a browser. There is nothing to install. Only the YouTube links need an internet connection.

Use **Pieces** to choose a piece, then select a phrase. You can slow down playback, loop a phrase, practice either hand on its own, or step through one note or chord at a time.

## Jean-Michel Jarre

Choose **All phrases** to jump to a theme. **Listen at** opens the recording near the start of the selected phrase. The times on the section buttons refer to the recording. The playback timer starts over for each phrase.

| Album | Piece | Try this phrase |
| --- | --- | --- |
| Oxygène | [Oxygène 2](index.html#oxygene-2) | First sequence |
| Oxygène | [Oxygène 4](index.html#oxygene-4) | Main theme |
| Équinoxe | [Équinoxe 4](index.html#equinoxe-4) | Main theme |
| Équinoxe | [Équinoxe 5](index.html#equinoxe-5) | High thirds |
| Magnetic Fields | [Magnetic Fields 1](index.html#magnetic-fields-1) | G minor theme |
| Magnetic Fields | [Magnetic Fields 2](index.html#magnetic-fields-2) | Main theme |
| The Concerts in China | [Souvenir de Chine](index.html#souvenir-de-chine) / [Souvenir of China](index.html#souvenir-of-china) | Distant bells |
| Rendez-Vous | [Second Rendez-Vous](index.html#rendez-vous-2) | Laser harp |
| Rendez-Vous | [Fourth Rendez-Vous](index.html#rendez-vous-4) | Brass refrain |
| Revolutions | [Industrial Revolution](index.html#industrial-revolution) | Main theme |

For a slow start, try **Distant bells** in **Souvenir de Chine** at **0.5×** speed. Turn off the left hand. Play D, F and B♭ together for four beats. Keep F and B♭ in the next chord and play G in place of D. Turn the left hand back on and alternate C and G in the bass.

The two-hand arrangements combine several synth parts. The browser generates the sound. Chords, octaves, rhythms and tempos are approximate. Playback skips some introductions, repeats and sound effects.

For [Industrial Revolution](index.html#industrial-revolution), choose **Main themes** to jump to a melody or solo in the Overture or Parts One, Two and Three. Each phrase links to the [original recording](https://www.youtube.com/watch?v=kM2a7q-uhhA).

## Philip Glass · Étude No. 16

The keyboard opens on [Étude No. 16](index.html#etude-16). The 38 phrases follow [Allo Trope’s video score](https://www.youtube.com/watch?v=_VWVC39ljOI). They cover bars 1–95, including the repeats and alternate endings. Choose **All phrases** to find a bar or a repeat. **Listen at** opens the corresponding passage in the video.

Start with **Crossing hands** at **0.5×** speed. Turn off the right hand. Count **1 2 3 · 4 5 · 6 7**. Play D3 on 1, 4 and 6. Turn the right hand back on. It enters below the left on count 6 of bar 2.

The seven dots track eighth notes. The metronome accents each group. The tempo display counts quarter notes per minute. The piano sound is synthesized. Dynamics, pedal and releases are approximate.

## Original Technique Drills

Choose [Technique Drills](index.html#technique-drills) in **Pieces** for six original, copyright-safe exercises cleared for local `.mid` export:

- **Minimalist Drills:** _7/8 rocking pulse (3+2+2)_, _3-against-2 polyrhythm_, and _Pedal & register leaps_ (with sustain pedal lane).
- **Synth-Piano Drills:** _Octave-pulse bass_, _Arpeggio independence_, and _Syncopated brass stabs_.

## Controls

Play a note when it reaches the keyboard. Bright keys show new notes. Dimmer keys show notes to keep holding. Each step plays only the new notes. Tap a key to hear it.

| Key    | Action                                     |
| ------ | ------------------------------------------ |
| Space  | Play or pause                              |
| ← or → | Step to the previous or next note or chord |
| Home   | Restart the phrase (or bar A)              |
| L      | Loop the phrase                            |
| M      | Toggle the metronome                       |
| W      | Toggle Wait Mode                           |
| C      | Toggle 1-bar count-in                      |
| [ or ] | Set A–B loop start or end to current bar   |

## Practice ergonomics

The practice bar below the transport adds piano-focused practice tools for both Philip Glass and Jean-Michel Jarre pieces:

- **1-bar count-in (`C`):** Plays one full bar of accented clicks (including 7/8 `3 + 2 + 2` grouping in _Étude No. 16_) with an on-roll countdown before playback starts.
- **Custom A–B bar loops (`[` / `]`):** Select start bar **A** and end bar **B** to loop a difficult slice inside long phrases, with amber loop markers on the piano roll and seek bar.
- **Progressive tempo ramp:** Turn on **Ramp +5%** with Loop to step playback speed up by `+5%` after each clean loop until reaching your chosen target (`0.75×`, `0.9×`, `1×`, or `1.25×`).
- **Sustain pedal lane & damper sound:** Passages with sustain pedal markings display a dedicated sky-blue `Ped` lane on the piano roll and model damper sustain in the Web Audio synthesizer (toggleable with **Pedal sound**).
- **Fingering, dynamics & chord overlays:** Toggle suggested finger numbers (`1`–`5`) on notes and readout (**Fingering**), view per-phrase dynamic markings (`pp`–`ff`) that shape synth volume and brightness, and display harmonic chord symbols above the roll and in the readout (**Chords**).

## MIDI keyboard, Wait Mode & saved progress

Choose **MIDI** in the header to connect a USB or Bluetooth MIDI keyboard via the Web MIDI API (`navigator.requestMIDIAccess`):

- **Live key highlighting:** Keys played on your MIDI keyboard light up in green on the on-screen piano, with an option to mute the browser synth if you listen through your digital piano's speakers.
- **Wait Mode (`W`):** Playback pauses at each note or chord until you play the required notes for the enabled hand(s). Wrong notes highlight in red without advancing.
- **Sustain pedal feedback (CC64):** Pressing your sustain pedal lights the **Pedal down** indicator and keeps released keys highlighted as sustained until you lift the pedal.
- **Saved local progress:** Your last piece, phrase, speed, hand toggles, loop, metronome, Wait Mode, and per-phrase completion milestones are stored in `localStorage` in your browser (with a **Reset milestones** button inside the MIDI dialog).

### Browser support for Web MIDI

Web MIDI requires a **secure context**: `https://` or `http://localhost` / `http://127.0.0.1` (run `npm run serve` for local practice). Opening `index.html` directly via `file://` may block MIDI access.

| Browser | Web MIDI support | Notes |
| --- | --- | --- |
| Chrome (Desktop 43+, Android 43+) | Native | Requires HTTPS or `localhost` / `127.0.0.1` |
| Edge (Desktop 79+) | Native | Requires HTTPS or `localhost` / `127.0.0.1` |
| Firefox (Desktop 108+) | Native | Requires HTTPS or `localhost`; not supported on Firefox for Android |
| Safari (macOS & iOS/iPadOS) | No native support | Use Chrome, Edge, or Firefox on desktop, or a CoreMIDI extension / Web MIDI browser on iOS |

## Local MIDI & MusicXML import

Choose **Import** in the header to practice your own `.mid`, `.musicxml`, `.xml`, or `.mxl` scores privately in the browser:

- **Zero uploads:** Files are parsed client-side and stored only in your browser's `IndexedDB` (`Local library`). Nothing is ever sent to a server or committed to Git.
- **Hand mapping & phrase chunking:** Assign left and right hands automatically from MusicXML staves, multi-track MIDI registers, a custom pitch split point (default `C4`), or explicit track/staff selection, and slice scores into 2-, 4-, 8-, or 16-bar practice phrases.
- **Authorized MIDI export:** Choose **Export MIDI** to download a Standard MIDI File (`.mid`) with separate Right Hand and Left Hand tracks for your locally imported scores (or any piece with verified export rights). MIDI export is disabled for the built-in copyrighted arrangements.

## Development & offline build

Source code lives in modular ES modules under `src/`:

- `src/scores/`: built-in pieces (`etude-16.mjs`, `industrial-revolution.mjs`, `oxygene.mjs`, `equinoxe.mjs`, `magnetic-fields.mjs`, `souvenir-de-chine.mjs`, `rendez-vous.mjs`), original technique drills (`technique-drills.mjs`), and piece registry (`index.mjs`)
- `src/engine/`: score DSL (`dsl.mjs`), timing & key range (`timing.mjs`), Web Audio synthesis (`synth.mjs`), Canvas piano roll (`piano-roll.mjs`), local MIDI/MusicXML import & export (`score-io.mjs`), Web MIDI / Wait Mode / practice store (`midi-practice.mjs`), and practice ergonomics (`practice-ergonomics.mjs`)
- `src/ui/app.mjs`, `src/styles/app.css`, `src/template.html`: UI controller, stylesheet, and standalone HTML shell

Run `npm run build` (`node scripts/build.mjs`) to bundle `src/` into the zero-dependency offline `index.html`, `npm run build:check` to verify byte-for-byte bundle parity, and `npm run build:pages` to stage a minimal static Pages directory (`_site/index.html` and `_site/.nojekyll`).

## Score checks & browser smoke tests

- `npm test`: runs the ES-module test suite covering the built-in repertoire, original technique drills, parser rules, local MIDI/MusicXML/MXL import, untrusted-input guards, storage, authorized MIDI export, Web MIDI input, Wait Mode, CC64 sustain tracking, localStorage practice state, browser guidance, standalone bundle parity, and static Pages staging.
- `npm run test:browser`: runs zero-dependency headless Chromium DOM and zero-console-error smoke checks across representative pieces (_Étude No. 16_, _Oxygène 4_, _Technique Drills_, _Industrial Revolution_) and desktop (`1280×900`) / mobile (`390×844`) viewports.
- `npm run serve`: serves `index.html` locally over `http://127.0.0.1:4173/` (a secure context for Web MIDI).

## HTTPS & GitHub Pages deployment

Web MIDI requires HTTPS (or `http://127.0.0.1` / `http://localhost`). A manual GitHub Pages workflow is prepared in `.github/workflows/pages.yml` (`workflow_dispatch`) that runs `build:check`, unit tests, browser smoke tests, and stages only `index.html` and `.nojekyll`.

GitHub Pages is intentionally kept manual and disabled until repository visibility and asset redistribution rights are reviewed. See [REPERTOIRE.md](REPERTOIRE.md) for the full asset rights inventory before enabling public hosting.

## Score authoring, licensing & copyright

See [REPERTOIRE.md](REPERTOIRE.md) for the score DSL reference, worked original drill example, legal sheet-music sources, and copyright policy. No `LICENSE` file has been selected for this repository yet (all rights reserved by default); any future code license applies only to original code, UI, docs, and original drills, not to third-party copyrighted musical compositions.
