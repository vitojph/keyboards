import { bars, eighths, pulse, repeat, rise } from "../engine/dsl.mjs";
import { arrangement } from "../engine/timing.mjs";

function souvenirDeChine(){
  const {sections,section,play}=arrangement(112.1);
  const opening='C3 G2 C3 G2 C3 G2';
  const approach='C3 Bb2 Ab2 Ab2 Bb2 Bb2';
  const descent='C3 C3 Bb2 Bb2 Ab2 Ab2 Eb2 Eb2';
  const cadence='F#2 F#2 Ab2 G2';
  const pulse=roots=>roots.split(' ').map(n=>n+'/2 '+n+'/1.5 '+n+'!/.5').join(' ');
  const fifths=roots=>roots.split(' ').map(n=>n+'/2 '+rise(n,7)+' '+n).join(' ');
  const bells='D5+F5+Bb5/4 F5+G5+Bb5/4';
  const theme='Eb4+G4/12 Eb4+F4/4 D4+F4/8 F4+Ab4/4 D4+G4/4';
  const reply='C4+Eb4/8 Bb3+D4/8 D4+F4/4 D4+Ab4/4 D4+G4/4 C4+G4/4';
  const turn='F#4+A4+C5/8 F4+Ab4+C5/4 D4+F4+B4/4';
  const upper='Eb5+G5/12 Eb5+F5/4 D5+F5/8 F5+Ab5/4 Eb5+G5/3 D5+F5';
  const highReply='C5+Eb5/8 Bb4+D5/8 Ab4+Bb4+D5/8 G4+Bb4+D5/4 G4+Bb4+C5/4';
  const highTurn='A4+C5/8 Ab4+C5/4 G4+B4/4';
  const finalReply='Eb5+G5+Bb5/8 D5+F5+A5/12 D5+F5+Bb5/8 F5+G5+C6/4';
  const last='C5+G5+C6/8 Eb5+G5+C6/4 D5+G5+B5/4';

  section('Opening',8.18);
  play('Distant bells','Start softly. Keep F and B♭ in both chords. Change the third note from D to G.',
    bars(opening),repeat(3,bells),'bell');
  play('Main theme','Keep G on top for three bars. Lower it to F over A♭. The last two bars rise to A♭ and settle on G.',
    bars(approach+' G2 G2'),theme,'strings');
  play('Falling bass','Keep the right thumb near middle C. Play D against A♭ before resolving to G.',
    bars('C3 Bb2 Bb2 Ab2 Ab2 Ab2 Eb2 Eb2'),reply,'strings');
  play('First cadence','Hold the top C while A moves down to A♭. Let C fall to B over the last G.',
    bars(cadence),turn,'pad');

  section('High theme');
  play('Upper duet','Move the melody up an octave. The bass climbs from B♭ to B natural under the A♭.',
    pulse(approach+' B2 B2'),upper,'strings');
  play('Long answer','Hold B♭ and D while the lower voice moves from A♭ to G. Slide D down to C in the last bar.',
    pulse(descent),highReply,'strings');
  play('Half steps','Move the bottom note of the pair from A to A♭ to G. Match the final B to G in the bass.',
    pulse(cadence),highTurn,'pad');

  section('Return');
  play('Bell interlude','Count four bars of the opening chords. Use the last bar to prepare the lower register.',
    bars('C3 G2 C3 G2'),repeat(2,bells),'bell');
  play('Middle voice','Keep the bass steady on beats one and three. Add the short pickup just before each new bar.',
    pulse(approach+' B2 B2'),theme,'strings');
  play('Moving fifths','Play the fifth on beat three. Keep the top D in the right hand while the bass moves.',
    fifths(descent),highReply,'strings');
  play('Rising bass','Let F♯ rise to A♭. Move both hands down together in the last bar.',
    bars(cadence),highTurn,'pad');

  section('Finale');
  play('Wide strings','Start high on E♭ and G. Save the last beat of the eighth bar for the short D and F.',
    fifths(approach)+' B2/4 B2/4',upper,'strings');
  play('High chords','Keep F in place while A rises to B♭. Stretch the top line up to C6.',
    pulse(descent),finalReply,'strings');
  play('Octave C','Reach the octave with thumb and little finger. Keep G in the middle as the outer notes change.',
    bars(cadence),last,'pad');
  play('Repeated answer','Return to the E♭ chord. Play the moving fifths underneath the sustained strings.',
    fifths(descent),finalReply,'strings');
  play('Final cadence','Land together on the low G and high B. Release the chord before the bells return.',
    bars(cadence),last,'strings');
  play('Bells return','Let the high notes fade over a low C. Keep the last chord light.',
    bars('C3 G2 C3 G2 C3'),repeat(2,bells)+' F5+G5+Bb5/4','bell');
  return sections;
}

export { souvenirDeChine };
