import { bars, eighths, pulse, repeat, rise } from "../engine/dsl.mjs";
import { arrangement } from "../engine/timing.mjs";

function magneticFields1(){
  const {sections,section,play}=arrangement(131.75);
  const drive=n=>repeat(2,n+'!/.75 '+rise(n,12)+'!/.75 '+rise(n,7)+'!/.5');
  const runs=names=>names.split(' ').map(drive).join(' ');
  const fBass=repeat(8,drive('F2'));
  const move=runs('C#2 C#2 C#2 C#2 Bb2 Bb2 Bb2 Bb2');
  const cBass=repeat(6,drive('C2'));
  const f='F4+Ab4+C5 F4+Bb4+C#5 E4+G4+C5 F4+Ab4+C5';
  const change='C#4+F4+Ab4 C#4+F#4+Bb4 C4+Eb4+Ab4 C#4+F4+Ab4 '+repeat(2,'D4+F4+Bb4 Eb4+G4+Bb4');
  const c='C4+E4+G4 C4+F4+Ab4 C4+G4+Bb4 C4+F4+Ab4 C4+E4+G4 C4+E4+G4';
  const broken=shapes=>shapes.split(' ').map(chord=>{
    const [a,b,c]=chord.split('+');
    return eighths([a,b,c,b,a,c,b,c].join(' '));
  }).join(' ');
  const bridge=runs('Ab2 Ab2 F2 F2 C#2 C#2');
  const dark='Eb4+Ab4+B4 F4+Ab4+B4 C#4+F4+Bb4';
  const bridgeEnd=repeat(2,drive('C2'));
  const echoes='C5/3 C#5/3 C5/2 Bb4/2 G4/2 Ab4/4';

  section('Sequence',0);
  play('F sequence','Count four sixteenths per beat. Play F3 with the left hand. Fit the short E and F notes around it.',
    repeat(4,'-/.5 F3!/.75 F3!/.75 F3!/.75 F3!/.75 F3!/.5'),
    repeat(4,'F4/.5 -/.25 F4!/.25 E4!/.5 F4!/.25 E4!/.5 F4!/.25 E4!/.5 F4!/.25 E4!/.25 F4!/.5'),'bell');
  play('F minor shapes','Move the top two fingers from A♭ and C up to B♭ and C♯. Keep F under both shapes.',
    repeat(4,'F3/8'),repeat(2,bars(f)),'strings');
  play('Change to B♭','Keep C♯ at the bottom for the first two chords. Move to B♭ in the bass after four bars.',
    bars('C#3 C#3 Bb2 Bb2',8),bars(change),'strings');
  play('Six bars on C','Keep C4 under the moving top notes. Hold E and G for the last two bars.',
    repeat(3,'C3/8'),bars(c),'strings');
  play('Octave pulse','Count the eighth notes in groups of three, three and two. Put the octave on the second group.',
    fBass,repeat(2,bars(f)),'brass');
  play('Walking chords','The bass changes after four bars. Move the two lower fingers together under B♭.',
    move,bars(change),'brass');
  play('Return to C','Walk up from E and G to G and B♭ and back down. Stay on C in the left hand.',cBass,bars(c),'brass');
  play('Broken F minor','Start with the right hand alone. Go up the chord, come back down and skip to the top.',
    fBass,repeat(2,broken(f)),'bell');
  play('Broken chords','Keep the eighth notes steady while the bass accents move across them.',
    move,broken(change),'bell');
  play('C arpeggios','Bring the thumb back to C on beats one and three. Reach up to B♭ in the third bar.',
    cBass,broken(c),'bell');
  play('B natural','Keep A♭ and B in place as E♭ rises to F. Change the whole shape when the bass drops to C♯.',
    bridge+' '+bridgeEnd,bars(dark,8)+' C4+E4+G4/8','strings');
  play('Longer answer','Repeat the three shapes. Play the full six bars on C this time.',
    bridge+' '+cBass,bars(dark,8)+' '+bars(c),'brass');
  play('Upper line','Lean on C and C♯. Take the last three notes down to G and back up to A♭.',
    fBass,repeat(2,echoes));
  play('Upper answer','Start with A♭ and B♭. Repeat the last two notes as the bass stays on B♭.',
    move,bars('Ab4 Bb4 Ab4 Ab4 F4 G4 F4 G4'));
  play('Moving pairs','Play just the upper two notes of the C chords. Keep the left thumb ready for C3.',
    cBass,bars('E4+G4 F4+Ab4 G4+Bb4 F4+Ab4 E4+G4 E4+G4'),'strings');
  play('F minor return','Let the chords ring while the octave pulse continues underneath.',
    fBass,repeat(2,bars(f)),'strings');
  play('Black keys','Find F♯ between F and G. Keep the second shape together as you release it.',
    move,bars(change),'brass');
  play('Before the bridge','Play the C pattern in eighths once more. Step down to the black keys for the bridge.',
    cBass,broken(c),'bell');
  play('Bridge return','Hold each of the four shapes for two bars. Listen for B natural in the top line.',
    bridge+' '+bridgeEnd,bars(dark,8)+' C4+E4+G4/8','brass');
  play('Last bridge','Count eight beats per shape until the bass returns to C. Change chords every four beats from there.',
    bridge+' '+cBass,bars(dark,8)+' '+bars(c),'strings');
  play('Sequence return','Bring back the broken chords. Play the last note of each bar with the little finger.',
    fBass,repeat(2,broken(f)),'bell');
  play('Last F minor chords','Hold the four shapes as the bass repeats. End on the C above A♭.',
    fBass,repeat(2,bars(f)),'strings');
  play('F and G','Keep C5 above the two adjacent notes. Follow the repeated Fs with the left hand.',
    fBass,repeat(4,'F4+C5/4 G4+C5/4'),'pad');
  play('Open fifths','Move from C and G to G and D. Let the right hand move before the bass changes.',
    fBass,repeat(2,'C4+G4/8 G4+D5/8'),'strings');
  play('F pedal','Lighten the left hand. Keep G just above F in the right hand.',
    repeat(6,drive('F2')),repeat(3,'D4+G4/4 F4+G4/4'),'bell');
  play('Distant chords','Hold the F bass for two bars at a time. Let the last G and D ring together.',
    repeat(4,'F2/8'),bars('F4+G4+C5 F4+A4+C5 F4+G4+C5 G4+D5',8),'pad');
  play('Low G','Move the bass up a step. Leave the fifth open above it and bring in B on the last chord.',
    repeat(4,'G2/8'),bars('D4+G4 G4+D5 D4+G4 G4+B4+D5',8),'pad');

  const gLine='G4/4 D5/2 C5/2 B4/2 A4/2 B4/2 G4/2';
  const dLine='A4/2 C5/2 D5/3 B4 A4/2 E5/2 D5/4';
  const bbLine='Bb4/3 C5 D5/2 C5/2 A4/2 C#5/2';
  section('Slow theme',501.47,48);
  play('Long G','Give each note its full length. Reach up to D, then come down by step to A.',
    'G2/8 D3/8',gLine,'strings');
  play('Over D','Reach up to E5 in the third bar. Let the last D ring for a whole bar.',
    'D2/8 A2/8',dLine);
  play('B♭ and A','Hold B♭ for three counts. End over A with the black key just above C.',
    'Bb2/8 A2/4',bbLine,'strings');
  play('Slow theme return','Bring the melody back to G. Keep B and A connected as the bass changes.',
    bars('G2 D3',8),gLine);
  play('D theme return','Come down to B just before the change of bass. Start the third bar on A.',
    bars('D2 A2',8),dLine);
  play('Second ending','Leave space for C♯ at the end. The bass will fall to G.',
    'Bb2/8 A2/4',bbLine,'strings');
  play('High pairs','Keep G in the bass. Move the first pair down one step to D and F♯.',
    repeat(2,'G2/8'),bars('E5+G5 D5+F#5 C5+E5 C5+E5'),'strings');
  play('Resolving chords','Follow the bottom note down from B through A and G. Settle on E under the final G and B.',
    repeat(3,'G2/8'),'B4+D5+F#5/5 A4+C5+E5/6 G4+B4+D5/4 F#4+A4/5 E4+G4+B4/4','pad');

  const first='Bb4/2 C5 A4 F4/2 A4 G4 Eb4/2 G4/2 D4+G4/4';
  const reply='F#4/2 D5/2 Eb5/2 C5/2 D5/2 Bb4/2 C5/2 A4/2 Bb4/2 G4/2 A4/2 F#4/2';
  const g=repeat(8,drive('G2')),d=repeat(6,drive('D2'));
  const chorus=runs('G2 G2 Eb2 Eb2 C2 C2 D2 D2');
  const chords=bars('D4+G4+Bb4 Eb4+G4+Bb4 Eb4+G4+C5 D4+F#4+A4',8);
  const high='D5/4 Bb4/3 A4 Eb5/4 Bb4/4 C5/3 Bb4 G4/2 C5/2 A4/4 D5/4';
  section('G minor',701.49,139.51);
  play('New pulse','Hold G and D over the first two bars. Let the little finger reach C in the next group.',
    g,'G4+D5/8 '+first+' Bb4/2 C5 A4 F4/2 A4 G4','brass');
  play('Descending answer','Hold E♭ and G before the bass drops to D. Play the next six pairs evenly.',
    repeat(2,drive('G2'))+' '+d,'Eb4+G4/4 D4+G4/4 '+reply,'brass');
  play('G minor theme','Count two beats on B♭. Play C and A on beats three and four. Drop to F on the next downbeat.',
    g,repeat(2,first));
  play('F♯ to D','Play F♯ with the thumb. Reach up to D5, then E♭5. Let the left hand keep the pulse.',d,reply);
  play('Four chords','Keep G and B♭ in the first two shapes. Move B♭ up to C for the change to C minor.',
    chorus,chords,'strings');
  play('High theme','Sustain D for four counts. Leave the last beat of bar two for A before jumping up to E♭.',
    chorus,high);
  play('Theme repeat','Keep the repeated G octaves even. Let the right hand finish each line on a fifth.',
    g,repeat(2,first),'brass');
  play('D bass return','Play each note for two beats. Listen for the F♯ at both ends of the line.',d,reply);
  play('Upper theme','Start on B♭ and step up to C. Bring E♭ down to D under the last G.',
    g,repeat(2,first));
  play('D answer','Bring the right hand down to F♯ before the bass returns to G.',d,reply);
  play('Chords return','Change the right hand with the bass every two bars. Keep the top notes connected.',
    chorus,chords,'brass');
  play('Hold on D','Stay on D instead of going back to G. Repeat the high D above the octave pulse.',
    chorus+' '+repeat(2,drive('D2')),high+' A4+D5/8','strings');

  const descending=runs('G2 G2 F2 F2 Eb2 Eb2 D2 D2');
  const finale='D5/3 A4/5 Bb4 A4 G4 F4 F4/4 G4 Bb4 A4 Bb4 C5/4 Bb4 A4 G4 A4 D5/4';
  const last=bars('G4+Bb4+D5 F4+A4+C5 Eb4+G4+Bb4',8)+' D4+G4+A4/4 D4+F#4+A4/4';
  section('Finale',883.83);
  play('Last theme','Bring back the high B♭ over the low G. Finish each group of four bars with D and G.',
    g,repeat(2,first),'brass');
  play('Last answer','Finish on F♯. Lift the thumb before moving up to the next D.',d,reply);
  play('Falling bass','Follow G, F, E♭ and D down with the left hand. In the last bar, lower G to F♯.',
    descending,last,'strings');
  play('Final melody','Hold the opening D for three beats. Start the long A on beat four. Count through the bar line.',
    descending,finale);
  play('Upper octave','Move the entire melody up an octave. Keep the left hand in the same place.',
    descending,finale.replace(/[A-G]b?[45]/g,n=>rise(n,12)));
  play('Chords and bass','Match the first three chord changes to the bass. Leave the low D in place for the last change.',
    descending,last,'brass');
  play('Melody repeat','Use the held F to prepare for the four short notes that lead up to C.',descending,finale);
  play('Final arpeggios','Play the last two shapes over D. Keep the top A still as G moves down to F♯.',
    descending,broken('G4+Bb4+D5 G4+Bb4+D5 F4+A4+C5 F4+A4+C5 Eb4+G4+Bb4 Eb4+G4+Bb4 D4+G4+A4 D4+F#4+A4'),'bell');
  play('Last full melody','Let the last D ring for four beats. Listen for the return of low G.',
    descending,finale,'brass');
  play('Fading chords','Keep the chords soft as the octave pulse fades. Count two bars on each bass note.',
    descending,last,'strings');
  play('Distant echo','Hold each bass for eight beats. Bring the upper melody back for one last pass.',
    bars('G2 F2 Eb2 D2',8),finale);
  play('Release','Lift the right hand between chords and let the final D major chord fade away.',
    bars('G2 F2 Eb2 D2',8),last,'pad');
  return sections;
}


function magneticFields2(){
  const {sections,section,play}=arrangement(95.985,4);
  const bass=n=>n+'/2 '+rise(n,12)+'! '+n+'/2 '+rise(n,12)+'! '+rise(n,7)+'/2';
  const line=roots=>roots.split(' ').map(n=>repeat(2,bass(n))).join(' ');
  const ripple=(a,b,c)=>repeat(2,[a,b,c,b,a,c+'/3'].join(' '));
  const top=ripple('Eb5','F5','G5');
  const middle=ripple('D5','Eb5','F5');
  const lower=ripple('C5','D5','Eb5');
  const runs=[top,middle,lower].join(' ');
  const fall='Eb5/2 D5 C5/3 Bb4/8 Ab4/3 Bb4/3 Ab4 D5 G5/8 B4/2';
  const hold='B4+D5+G5/14 B4+F5/8 B4+F5+Ab5/10 B4+F5+Ab5/14 -/2';
  const bassA=line('C2 G2 Ab2')+' Ab2/3 Eb3/3 '+bass('Bb2')+' Bb2/2';
  const bassB='Bb2/3 F3/3 G2/2 '+bass('G2')+' '+line('G2 G2 G2');
  const bridgeBass=line('Eb2 Bb2 C2 Ab2 F2');
  const bridge=[top,middle,repeat(3,lower)].join(' ');
  const pickup='C5 D5 Eb5 D5 C5 D5/9 D5+G5/16 G5+B5/16 D5+G5/16 -/2';
  const chords=line('C2 C2 G2 G2 Ab2 F2 G2 G2');
  const wide='Eb5+G5+C6/32 B4+F5+Ab5/32 C5+Eb5+Ab5/16 C5+F5+Ab5/16 B4+D5+F5/32';
  const close='C5+Eb5+G5/32 B4+D5+F5/32 Ab4+C5+Eb5/16 Ab4+C5+F5/16 G4+B4+D5/32';

  section('Theme',5.02);
  play('Octave pulse','Start on low C. Use your left thumb for the octave and play the short upper echoes lightly.',
    line('C2 C2'),repeat(4,'-/2 G4! C5! - G4! C5!/2'),'bell');
  play('Main theme','Play E♭, F, G, F, E♭, G. Hold the last G for three sixteenths. Move the same shape down twice.',
    bassA,runs+' Eb5/2 D5 C5/3 Bb4/8 Ab4/2');
  play('Long G','Come back to B♭ before dropping to G. Add B natural underneath the sustained line.',
    bassB,'Ab4 Bb4/3 Ab4 D5 G5/8 B4/2 '+hold,'strings');
  play('Theme repeat','Start each six-note group on beat one or three. Let the long B♭ carry across the bass change.',
    bassA+' '+bassB,runs+' '+fall+' '+hold);

  section('Bridge');
  play('Shifting bass','Repeat the C, D, E♭ turn over three different bass notes. Keep the right hand in place.',
    bridgeBass,bridge);
  play('Climb to B','Break off the last turn on D. Stretch up to G and then B. Leave a short rest at the end.',
    'F2/3 C3/3 G2/2 '+bass('G2')+' '+line('G2 G2 G2'),pickup,'brass');

  section('Chords');
  play('High chords','Hold the first two shapes for eight beats each. Move E♭ to F while C and A♭ stay in place.',
    chords,wide,'strings');
  play('Lower chords','Bring the whole line down. Keep A♭ and C in place as the top note rises to F.',
    chords,close,'pad');

  section('Reprise',115.04);
  play('Theme return','Restart after the drum break. Give the short notes equal weight and let every sixth note ring.',
    bassA+' '+bassB,runs+' '+fall+' '+hold);
  play('Second pass','Listen for the direction change on the third note of each fast group.',
    bassA+' '+bassB,runs+' '+fall+' '+hold);
  play('Bridge return','Keep the sixteenth notes even under the bass change from E♭ to B♭.',
    bridgeBass,bridge);
  play('Brass pickup','Hold D after the short opening run. Play each higher pair as a single attack.',
    'F2/3 C3/3 G2/2 '+bass('G2')+' '+line('G2 G2 G2'),pickup,'brass');
  play('Sustained theme','Hold the high chords lightly while the left hand continues its octave pattern.',chords,wide,'strings');
  play('Last full pass','Move down to G, B and D for the last two bars.',chords,close,'strings');
  play('Cutoff','Count eight beats on each chord. Stop both hands before the sound effects.',
    line('C2 C2 G2 G2'),'Eb5+G5+C6/32 B4+F5+Ab5/32','pad');
  return sections;
}

export { magneticFields1, magneticFields2 };
