import { bars, eighths, pulse, repeat, rise } from "../engine/dsl.mjs";
import { arrangement } from "../engine/timing.mjs";

function oxygene2(){
  const {sections,section,play}=arrangement(114.63,3);
  const low=n=>n+'/3 '+n+'/3 '+rise(n,12)+'/3 '+n+'/3';
  const g=low('G2'),d=low('D2');
  const wave='G4 D5 G5 A5 Bb5/2 Bb5 A5 D5 G5 A5 Bb5 A5 G5 A5 G5 D5/2';
  const turn='G5/2 A5/2 Bb5 C6 A5/2';
  const pairs='D5+G5+Bb5/12 C5+F5+A5/12 C5+Eb5+G5/24';
  const line='D5/3 G5/3 Bb5/6 C5/3 F5/3 A5/6 C5/3 Eb5/3 G5/12 Eb5/6';
  const pickup='C6/2 Bb5/2 A5/2 '+repeat(6,turn)+' G5/2 A5/2 Bb5/2';
  const duet='A5/6 Bb5/6 C6/6 Bb5/6 F5+A5/6 '+repeat(3,'Eb5+G5!/2')+' '+repeat(3,'F5+A5!/2')+' G5+Bb5!/2 G5+Bb5!/2 F5+A5/2';
  const pedal=repeat(4,g);

  section('Sequence',20.05);
  play('First sequence','Reach from G4 to D5. Shift the hand up so the top B♭ is easy to reach.',
    repeat(3,'G2/24'),repeat(4,wave),'bell');
  play('Moving accents','The right hand repeats every six beats. Count four in the left hand and listen for the two Gs together.',
    repeat(5,g),repeat(3,wave)+' G4/3 D5/3','bell');
  play('Three chords','Leave G in the bass. Let the C minor chord ring twice as long as the first two chords.',
    pedal,pairs,'strings');
  play('Upper voice','Play D, G and B♭ separately. Follow the same rhythm for C, F and A.',pedal,line);
  play('Shifting thirds','Bring the chord shapes down an octave. Watch the G at the bottom move up to A and back.',
    repeat(2,pedal),repeat(2,'G4+Bb4+D5/12 A4+C5+F5/12 G4+C5+Eb5/24'),'strings');
  play('Last chord changes','Leave the bass on G. Let the top line fall from B♭ to A and G.',pedal,pairs,'strings');
  play('Long C minor','Hold the C minor shape for the last four bars. Play the bass an octave higher on beat three.',
    repeat(6,g),'D5+G5+Bb5/12 C5+F5+A5/12 C5+Eb5+G5/48','pad');

  section('Triplets',101.41,115.75);
  play('Drum entrance','Count the G octaves under the long D. Reach up to C6 for the last two beats.',
    repeat(3,g),'D5/30 C6/6','strings');
  play('High turn','Start with three falling notes. In the turn, give B♭ and C one triplet count each and the others two.',
    repeat(5,g),pickup,'bell');
  play('Short answer','Move from A to B♭ to C. Play three short pairs on E♭ and G, then three on F and A.',
    pedal,duet);
  play('Chords over G','Start with D and G for one bar. Count eight beats on each C minor chord.',
    g+' '+repeat(2,pedal),'D5+G5/12 '+repeat(2,pairs),'strings');
  play('Melody over G','Break up the three chords. Give the high G four beats before dropping to E♭.',
    repeat(2,pedal),repeat(2,line));
  play('Bell return','Hold D for six beats. Reach up to C, then play the high turn again.',
    repeat(7,g),'D5/18 C6/6 '+pickup,'bell');
  play('High answer','Let each of the first four notes ring for two beats. Keep the pairs short in the last two bars.',
    pedal,duet);
  play('Answer repeat','Move both fingers up together for the change from E♭ and G to F and A.',pedal,duet,'strings');
  play('Change of bass','Start with three beats on D and G. Move each chord just before the next bar. Prepare for D in the bass.',
    repeat(2,pedal),'D5+G5/9 D5+G5+Bb5/12 C5+F5+A5/12 C5+Eb5+G5/24 D5+G5+Bb5/12 D5+F5+A5/12 D5+G5/15','strings');

  const minor='A4 D5 F5 D5 F5 D5 A4 D5 F5 D5 F5 D5 A4 D5 F5 D5 F5 D5 A4/3 D5/3';
  const riseG='D4/2 G4 A4 G4 Bb4 G4 Bb4 A4 Bb4 A4 G4';
  const riseD='D4/2 G4 A4 G4 Bb4 G4 Bb4 G4 D5/3';
  const answer=repeat(3,riseG)+' '+riseD;
  const bass=repeat(2,d)+' '+pedal;

  section('Dialogue',209.24);
  play('D minor ripple','Use the thumb for A. Return to D between the two high Fs. Slow down to hear all three notes in each beat.',
    repeat(4,d),repeat(2,minor),'bell');
  play('G minor reply','Hold D for two counts of the first triplet. Move to G on the third count.',
    repeat(5,g),answer+' A4/3 D5 C5 D5/7','bell');
  play('Two and four','Play two bars over D and four over G. Start the second pattern on D4, below the first A.',
    bass,minor+' '+answer,'bell');
  play('High reply','Move the G minor chord up one note at a time. Hold the final two notes together.',
    bass,minor+' D4 G4 Bb4 D5/3 Bb4/3 G4/3 D5/6 G4/6 G4+Bb4/12 Bb4+D5/12');
  play('Triplet return','Land on G just before beat two. Keep the A and B♭ close together.',bass,minor+' '+answer,'bell');
  play('Paired reply','Play D and F together over the low D. Let go of F before the leap to D4.',
    bass,'A4+D5/6 D5+F5/6 A4+D5/6 D5+F5/6 '+answer,'strings');
  play('Last full reply','Keep the pulse going while the right hand climbs to the last high D.',bass,minor+' '+answer,'bell');
  play('Short reply','Play only three bars of the G figure. Listen for the earlier return to D.',
    repeat(2,d)+' '+repeat(3,g),minor+' '+repeat(2,riseG)+' '+riseD,'bell');
  play('Last ripple','Let the last two notes last a beat each.',repeat(2,d),minor,'bell');

  const rocking='F4 G4 F4 G4 Bb4 G4 F4 G4 F4 G4 D5 G4';
  const high='G5+Bb5/9 F5+A5/3 F5+C6/6 F5+A5/6 G5+Eb6/12 F5+D6/6 G5+Bb5/6';
  section('Coda');
  play('G pedal','Return to the G bass for the rest of the piece. Lift the thumb before each low D in the right hand.',
    repeat(2,pedal),repeat(2,answer),'bell');
  play('F and G','Rock between F and G with the first two fingers. Reach to B♭ and then D.',
    repeat(2,pedal),repeat(8,rocking),'bell');
  play('Lower turn','Play four bars of each pattern. Shift the hand left for the second group.',
    repeat(2,pedal),repeat(4,rocking)+' '+answer,'bell');
  play('Upper pairs','Start on G and B♭. Play the top line alone first, then add F or G underneath.',
    repeat(2,pedal),repeat(2,high),'strings');
  play('G minor echo','Keep the lower figure light. Let the two hands meet on beat three.',
    repeat(2,pedal),repeat(2,answer),'bell');
  play('Last high line','Use your little finger for E♭6. Release it before moving down a step to D.',
    repeat(2,pedal),repeat(2,'Bb5/9 A5/3 C6/6 A5/6 Eb6/12 D6/6 Bb5/6'));
  play('Fading pairs','Hold the lower notes softly as the high line fades. Keep counting through the last B♭.',
    repeat(2,'G2/48'),repeat(2,high),'pad');
  return sections;
}

function oxygene4(){
  const {sections,section,play}=arrangement(125.93,3);
  const c=repeat(4,'C3/3 Bb2/2 C3!');
  const d=repeat(4,'D3/3 C3/2 D3!');
  const f=repeat(2,'F3/3 Eb3/2 C3 C3/2 F3 Eb3/2 C3!');
  const themeBass=[c,c,d].join(' ');
  const cycle=[c,d,f].join(' ');
  const call='C5/5 G4 Eb4/2 G4/13 -/3';
  const answer='Bb4/5 A4 G4/2 A4/13 -/3';
  const tail=repeat(2,'A4/2 G4 F4/2 C4/6 -');
  const tune=[call,call,answer].join(' ');
  const chords=bars('Eb4+G4+C5 D4+G4+Bb4 C4+F4+A4',24);
  const high='G5/12 G5/9 Eb5/3 Bb5/12 Bb5/9 G5/3 C6/12 C6/9 A5/3';
  const pairs='Eb4+C5/5 G4 Eb4/2 Eb4+G4/13 -/3';
  const duet=[pairs,pairs,'D4+Bb4/5 A4 G4/2 D4+A4/13 -/3',tail].join(' ');

  section('Opening',15.51);
  play('Swing pulse','Count three equal parts per beat. Bring the left hand back to C on the last part of beat two.',
    repeat(5,'C3/3 Bb2/2 C3! C3/3 Bb2/2 G2!'),repeat(5,'C4/2 C5! C4/2 C5! C4/2 C5! G3+C4/3'),'bell');
  play('Main theme','Start on C5. Play G just before beat three, then E♭ on the beat. Let the second G ring.',
    themeBass,tune);
  play('F major answer','Keep the same two calls. Finish with two quick descents from A through G and F to middle C.',
    themeBass+' '+f,tune+' '+tail);
  play('Paired notes','Play E♭ under the high C. Leave your thumb near D when the bass moves up.',
    themeBass+' '+f,duet,'strings');
  play('Last solo call','Keep the short G light. The two descents lead straight into the chords.',
    themeBass+' '+f,tune+' '+tail);

  section('Chords');
  play('Three shapes','Hold each chord for two bars. Keep G down when the top note moves from C to B♭.',cycle,chords,'strings');
  play('Upper line','Count eight beats over each bass pattern. Drop to E♭, G and A just before each change.',cycle,high,'solo');
  play('High pairs','Keep the lower notes soft. Let the top line rise from G to B♭ to C.',
    cycle,bars('C5+G5 D5+Bb5 F5+C6',24),'strings');

  section('Return');
  play('Theme return','Use the long G to prepare for the next leap to C5.',themeBass+' '+f,tune+' '+tail);
  play('Lower harmony','Release the lower note of each pair before the quick turn.',themeBass+' '+f,duet,'strings');
  play('Final answer','Start the first descent on A as the bass reaches F. Land on C just before beat three.',themeBass+' '+f,tune+' '+tail);

  section('Coda');
  play('Long chords','Keep the bass swinging while the right hand holds each shape.',cycle,chords,'pad');
  play('High echo','Lift before each repeated high note so both attacks sound.',cycle,high);
  play('Falling pairs','Follow the lower line from E♭ to D to C. Keep the fingers close to the keys.',
    cycle,bars('Eb4+G4 D4+G4 C4+F4',24),'strings');
  play('Last octave','Let the top note ring for two bars before moving the whole hand.',cycle,bars('C5+G5 D5+Bb5 F5+C6',24),'solo');
  play('Soft return','Keep the same left hand. Bring the chord shapes down to the middle of the keyboard.',cycle,chords,'strings');
  play('Fade','Play the last three chords softly. Release both hands at the end of the second F bar.',cycle,chords,'pad');
  return sections;
}

export { oxygene2, oxygene4 };
