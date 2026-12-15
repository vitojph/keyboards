import { bars, eighths, pulse, repeat, rise } from "../engine/dsl.mjs";
import { arrangement } from "../engine/timing.mjs";

function equinoxe4(){
  const {sections,section,play}=arrangement(113.75);
  const pedal=repeat(2,'A2!/.75 E3!/.25 A3!/.5 E3!/.5');
  const heldA=n=>repeat(n,pedal);
  const call='A4+C5/3 G4+B4 A4+C5/3 B4+D5';
  const low=call+' A4+C5/3 G4+B4 F4+A4/8';
  const high=call+' A4+C5/3 B4+D5 C5+E5/8';
  const turn=call+' A4+C5/4 A4+E5/4 A4+C5/4';
  const lift='G4+Bb4+C#5/4 Bb4+C#5+E5/4';
  const thirds=(a,b,c,d)=>[
    a,a+'!/.5',b+'!/.5',c+'!/.5',a+'!/.75',a+'!/.75',
    d+'!/.5',c+'!/.75',b+'!/.75',c+'!/.5',b+'!/.75',a+'!/.75'
  ].join(' ');
  const d=thirds('D5+F5','E5+G5','F5+A5','G5+Bb5');
  const bb=thirds('Bb4+D5','C5+E5','D5+F5','E5+G5');
  const g='G4+Bb4 G4+Bb4!/.5 A4+C5!/.5 Bb4+D5!/.5 G4+Bb4!/.75 G4+Bb4!/.75 '+
    'G4+Bb4!/.5 G4+Bb4!/.75 A4+C5!/.75 Bb4+D5/2';
  const lead=[d,bb,g].join(' ');
  const upper=lead.replace(/[A-G]b?[45]/g,n=>rise(n,12));
  const change='G4+Bb4/2 F4+A4/2 E4+G4/2 D4+F4/2 F4+A4/2 E4+G4/2 D4+F4/2 C#4+E4/6';
  const themeBass=pulse('D2 D2 Bb2 Bb2 G2 G2');
  const fullBass=themeBass+' '+heldA(5);
  const main=lead+' '+change;
  const shift=bars('C4+F4+Ab4 C#4+E4+G#4',12);

  section('Pulse',16.89);
  play('A minor pulse','Play low A, E and the upper A. Keep the pairs above it connected through beat four.',
    heldA(5),low,'strings');
  play('High response','Return to A and C. Let B and D lead up to the held C and E.',heldA(5),high,'strings');
  play('Lower response','Keep the left thumb near A3. Drop the upper pair to F and A for two bars.',heldA(5),low,'pad');
  play('Turn toward D','Hold the bass on A. Move C up to C♯ in the last two bars to lead into D minor.',
    heldA(7),turn+' '+lift,'strings');

  section('Thirds');
  play('Main theme','Play each third as a single attack. Start with D and F, step up twice, then jump back.',
    themeBass,lead,'brass');
  play('Descending thirds','Walk the pairs down to D and F. The second descent ends a half step lower on C♯ and E.',
    heldA(5),change,'strings');
  play('High theme','Move the three short figures up one octave. Keep the bass in the same place.',themeBass,upper,'solo');
  play('Answer over A','Bring your hand back to G4 and B♭4. Hold the last pair for six beats.',heldA(5),change,'strings');
  play('Pulse return','Keep the little finger on C5 near the start of each call. Let the lower F and A ring.',
    heldA(9),call+' A4+C5/3 G4+B4 F4+A4/4 '+high,'strings');
  play('Second buildup','Carry the same low A through both lines. Add C♯ and B♭ for the last two bars.',
    heldA(11),low+' '+call+' A4+C5/4 A4+E5/4 '+lift,'pad');
  play('Thirds together','Play all three jumps and the falling answer without a break. Slow down for the last leap to B♭.',
    fullBass,main,'brass');

  section('Bridge');
  play('F minor shift','Hold each shape for three bars. The top key stays the same when A♭ becomes G♯.',
    pulse('F2 F2 F2 C#2 C#2 C#2'),shift,'strings');
  play('Upper inversions','Keep the thumb on the same black key. Slide the top two fingers to the new chord together.',
    pulse('F2 F2 F2 C#2 C#2 C#2'),bars('Ab4+C5+F5 G#4+C#5+E5',12),'pad');
  play('B♭ to C','Listen for E and G in both shapes. Lift B♭ and move your top finger up to C.',
    pulse('Bb2 Bb2 Bb2 C2 C2 C2'),bars('E4+G4+Bb4 E4+G4+C5',12),'strings');
  play('A major','Play C♯ with the right thumb. Count three bars before D minor comes back.',
    heldA(3),'C#4+E4+A4/12','brass');

  section('Finale');
  play('Thirds return','Start near the top of the keyboard. Move down to the middle register for the last five bars.',
    fullBass,upper+' '+change,'solo');
  play('Middle register','Play the short pairs one octave lower. Keep their rhythm the same.',fullBass,main,'brass');
  play('Last full theme','Use the long final E to prepare for the repeated descents on the A pedal.',fullBass,main,'strings');
  play('Repeated descent','Repeat the five-bar answer. Each time, let the last pair ring over the left hand.',
    heldA(10),repeat(2,change),'solo');
  play('A minor return','Move C♯ back to C natural. Keep A under the moving notes at the top.',
    heldA(8),repeat(2,'A4+E5/4 A4+C5/2 A4+B4/2 A4+C5/4 A4+B4/2 A4+E5/2'),'strings');
  play('Upper echoes','Keep A in place under C and B. Let the top line drift up to E and G.',
    heldA(8),repeat(2,'A4+C5/2 A4+B4/2 A4+E5/4 C5+G5/2 B4+E5/2 A4+E5/4'),'pad');
  play('Last pulse','Play the last A minor shapes softly. The pulse continues as the top notes fade.',
    heldA(8),bars('A4+C5 A4+E5 A4+C5 E4+A4',8),'strings');
  play('Open fifths','Keep the last E and A quiet. Release both notes together at the end.',
    heldA(8),repeat(4,'E4+A4/8'),'pad');
  return sections;
}

function equinoxe5(){
  const {sections,section,play}=arrangement(162.44,2);
  const beat=(n,count)=>repeat(count,n+'! '+rise(n,12)+'! '+n+'/2');
  const bass=[beat('G2',3),beat('F2',8),beat('C2',5)].join(' ');
  const echo='D5 C5/2 D5 C5/2 D5 C5/2 B4/3 A4/12 F4/8';
  const reply='C5 B4/2 C5 B4/2 C5 B4/2 A4/3 G4/12 E4/8';
  const theme=echo+' '+reply;
  const doubles=echo+' C5 B4/2 C5 B4/2 C5 B4/2 A4/3 E4+G4/12 C4+E4/8';
  const scaleBass=[beat('C2',4),beat('G2',6),beat('C2',4)].join(' ');
  const scale='E4/3 F4/3 G4/3 A4/3 G4/3 B4/6 A4/3 G4/3 F4/6 G4/3 F4/3 E4/17';
  const third='G5+Bb5/3 F5+A5/3 E5+G5/4 D5+F5/2 E5+G5/2';
  const thirds=[third,'G5+Bb5/3 F5+A5/3 E5+G5/4 C5+E5/4',third,'G5+Bb5/3 F5+A5/3 E5+G5/8'].join(' ');
  const climb='G5+Bb5/3 F5+A5/3 A5+C6/3 G5+Bb5/3 Bb5+D6/3 A5+C6/3';
  const overF=climb+' F5+A5/6 '+climb+' F5+A5/3 E5+G5/3';
  const overC=third+' G5+Bb5/3 F5+A5/3 E5+G5/8 C5+G5/4';
  function solo(suffix=''){
    play('High thirds'+suffix,'Start each pair together. The first B♭ returns two eighth notes before the end of bar two.',
      beat('C2',14),thirds,'solo');
    play('Thirds over F'+suffix,'Play six pairs for three eighth notes each. Reach B♭ and D6 on the fifth pair.',
      beat('F2',12),overF,'strings');
    play('Back to C'+suffix,'Begin with G and B♭. In the second descent, hold E and G for four beats before moving the thumb to C.',
      beat('C2',8),overC,'solo');
  }

  section('Sequence',7.6);
  play('G octaves','Alternate the two Gs with the left hand. Play D and G together above them.',
    beat('G2',12),repeat(3,'G4+B4+D5/4 D4+G4/12'),'bell');
  play('Rising signal','Keep the octave pulse going while the right hand moves from G to C♯ and D.',
    beat('G2',16),repeat(4,'D4+G4/6 G4!/2')+' G4/4 C#5/4 D5/4 C#5/2 D5/2 G4+D5/16','solo');

  section('Melody');
  play('Main theme','Play short D, long C three times. Land on B, then A. Start the second set one step lower.',
    bass,theme);
  play('Echo in pairs','Keep the short notes light. Add E under G when the bass moves to C.',bass,doubles);
  play('Climbing line','Count three eighth notes on each step from E to A. Reach B just before the bass changes to G.',
    scaleBass,scale,'brass');
  play('Theme answer','The left hand changes to F as the right hand lands on A. Aim for beat three of bar two.',bass,theme);
  play('Seven bars','Count two bars on C, three on G and two more on C. Hold the last E across the bar line.',
    scaleBass,scale,'solo');

  section('High line');
  solo();
  play('Theme return','Reach back down to D5. Keep the second note of each pair twice as long as the first.',
    bass,theme);
  play('Paired return','Release each pair together before the lower C and E.',bass,doubles,'strings');
  play('Rising answer','Let the top B ring for three beats. Come back down through A, G and F.',
    scaleBass,scale,'brass');

  section('Finale');
  solo(' · repeat');
  play('Last call','Repeat the D to C figure three times. Shift down one step after the long F.',bass,theme);
  play('Last echo','Use the long A to prepare for C and B. Play the last notes in pairs.',bass,doubles,'strings');
  play('Climb and repeat','Play the seven-bar line twice. Start the second climb on the same E that ended the first.',
    repeat(2,scaleBass),repeat(2,scale),'brass');
  play('C major fade','Keep the bass pulse quiet. Leave space between the high chords.',
    beat('C2',20),repeat(5,'E4+G4+C5/12 -/4'),'pad');
  return sections;
}

export { equinoxe4, equinoxe5 };
