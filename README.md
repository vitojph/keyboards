# Keyboards

[[2026-12-13_keyboards.md|Keyboards]] is an interactive piano practice tool for Jean-Michel Jarre’s _Industrial Revolution_ and Philip Glass’s _Étude No. 16_. A piano roll shows which keys to play and when. Teal notes mark the left hand, and orange notes mark the right hand.

Open [index.html](index.html) in a browser. There is nothing to install. Only the YouTube links need an internet connection.

Use **Pieces** to choose a piece, then select a phrase. You can slow down playback, loop a phrase, practice either hand on its own, or step through one note or chord at a time.

## Philip Glass · Étude No. 16

The keyboard opens on [Étude No. 16](index.html#etude-16). The 38 phrases follow [Allo Trope’s video score](https://www.youtube.com/watch?v=_VWVC39ljOI). They cover bars 1–95, including the repeats and alternate endings. Choose **All phrases** to find a bar or a repeat. **Listen at** opens the corresponding passage in the video.

Start with **Crossing hands** at **0.5×** speed. Turn off the right hand. Count **1 2 3 · 4 5 · 6 7**. Play D3 on 1, 4 and 6. Turn the right hand back on. It enters below the left on count 6 of bar 2.

The seven dots track eighth notes. The metronome accents each group. The tempo display counts quarter notes per minute. The piano sound is synthesized. Dynamics, pedal and releases are approximate.

## Jean-Michel Jarre · Industrial Revolution

Use **Pieces** to switch to [Industrial Revolution](index.html#industrial-revolution). Choose **Main themes** to jump to a melody or solo in the Overture or Parts One, Two and Three. Each phrase in this two-hand arrangement links to the [original recording](https://www.youtube.com/watch?v=kM2a7q-uhhA).

## Controls

Play a note when it reaches the keyboard. Tap a key to hear it.

| Key    | Action                                     |
| ------ | ------------------------------------------ |
| Space  | Play or pause                              |
| ← or → | Step to the previous or next note or chord |
| Home   | Restart the phrase                         |
| L      | Loop the phrase                            |
| M      | Toggle the metronome                       |

## Score checks

Run `node tests/scores.test.mjs` to check the bar order, timing, hand assignments and note ranges. The tests use only Node.js built-in modules.
