# Keyboards

Keyboards is an interactive piano practice tool for ten pieces by Jean-Michel Jarre and Philip Glass’s _Étude No. 16_. A piano roll shows which keys to play and when. Teal notes mark the left hand. Orange notes mark the right hand.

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

## Controls

Play a note when it reaches the keyboard. Bright keys show new notes. Dimmer keys show notes to keep holding. Each step plays only the new notes. Tap a key to hear it.

| Key    | Action                                     |
| ------ | ------------------------------------------ |
| Space  | Play or pause                              |
| ← or → | Step to the previous or next note or chord |
| Home   | Restart the phrase                         |
| L      | Loop the phrase                            |
| M      | Toggle the metronome                       |

## Local MIDI & MusicXML import

Choose **Import** in the header to practice your own `.mid`, `.musicxml`, `.xml`, or `.mxl` scores privately in the browser:

- **Zero uploads:** Files are parsed client-side and stored only in your browser's `IndexedDB` (`Local library`). Nothing is ever sent to a server or committed to Git.
- **Hand mapping & phrase chunking:** Assign left and right hands automatically from MusicXML staves, multi-track MIDI registers, a custom pitch split point (default `C4`), or explicit track/staff selection, and slice scores into 2-, 4-, 8-, or 16-bar practice phrases.
- **Authorized MIDI export:** Choose **Export MIDI** to download a Standard MIDI File (`.mid`) with separate Right Hand and Left Hand tracks for your locally imported scores (or any piece with verified export rights). MIDI export is disabled for the built-in copyrighted arrangements.

## Score checks

Run `npm test` (or `node --test tests/scores.test.mjs tests/score-io.test.mjs`) to check the built-in repertoire, parser rules, local MIDI/MusicXML/MXL import, untrusted-input guards, storage, and authorized MIDI export. The tests use only Node.js built-in modules and original fixtures. Run `npm run serve` to serve the page locally over `127.0.0.1`.
