import { bars, eighths, pulse, repeat, rise } from "../engine/dsl.mjs";
import { arrangement } from "../engine/timing.mjs";

function secondRendezVous(){
  const {sections,section,play}=arrangement(136.18);
  const rocking='Bb4 G4 Bb4 G4 Ab4 F4 Ab4 F4';
  const chords='C4+G4+Bb4/4 C4+F4+Ab4/4';
  const high='G4+Bb4+C5/4 F4+Ab4+C5/4';
  const close='C#5 Bb4 C#5 Bb4 C5 Ab4 C5 Ab4 D5 B4 D5 B4 E5 C5 E5 C5';
  const theme=[repeat(6,'C4/4')+' '+bars('E4 F4 F4 G4'),repeat(3,rocking)+' '+close];
  const cBass=repeat(6,'C3/2 G3/2');
  const lead=bars('E4+G4+Bb4 F4+A4+C5');
  const steps=repeat(2,bars('C#4+E4+A4 D4+F4+A4'))+' '+repeat(2,bars('D4+F#4+A4 D4+G4+Bb4'));
  const lift=bars('Eb4+F#4+B4 E4+G4+B4 D4+G4+B4');
  const climb=[bars('A2 D3 A2 D3 D3 G2 D3 G2 F#2 G2 G2'),steps+' '+lift];
  const bridge=[cBass+' '+bars('E3 F3 A2 F2 D3 Bb2'),
    repeat(3,chords)+' '+lead+' '+bars('C#4+E4+A4 F4+A4 G4+Bb4 E4+G4')];

  section('Prelude',.02);
  play('Opening pairs','Hold middle C with the left hand. Rock from B♭ to G twice, then from A♭ to F twice.',
    repeat(6,'C4/4'),repeat(3,rocking),'strings');
  play('Lower fifth','Add the G below middle C. Keep the right hand even as the lower notes ring.',
    repeat(3,'G3+C4/8'),repeat(3,rocking),'strings');
  play('First cadence','Use the thumb for each lower note. Aim for E5 in the last bar.',
    bars('E4 F4 F4 G4'),close,'strings');
  play('Pairs and cadence','Keep C in the left hand for six bars. Move up to E as the right hand reaches C♯5 on beat one.',
    ...theme,'strings');
  play('Bass entrance','Move the left hand down an octave. Count two beats on C and two on G.',
    cBass+' '+bars('E3 F3'),repeat(3,chords)+' '+lead,'brass');
  play('Rising chords','Hold A on top as C♯ rises to D. Listen for the change from F to F♯ in the middle.',
    ...climb,'brass');
  play('Quiet return','Listen to the two falling thirds. Play them lightly before the pairs start to rise.',...theme,'strings');
  play('High C','Keep C5 in the top of each shape until the bass moves up to E.',
    cBass+' '+bars('E3 F3'),repeat(3,high)+' '+lead,'brass');
  play('Second climb','Keep the wrist loose for the change from B♭ to B. Hold the last B for three bars.',...climb,'brass');
  play('Turn to A','Leave space for the left hand to go from D to B♭. The next section starts a half step lower.',...bridge,'strings');

  const call=bars('F4+Bb4+D5 E4+G4+C5 F4+A4+D5 F4+A4+D5');
  const response=bars('E4+Bb4+E5 D4+A4+D5 C#4+G4+C#5 F4+Bb4+D5');
  const answer=bars('C#4+E4+A4 E4+G4+A4 G4+Bb4 E4+G4 C#4+E4+A4 C#4+E4+A4');
  const bass=bars('Bb2 C3 D3 A2 Bb2 C3 D3 D3');
  const falling=bars('C#3 D3 E3 Bb2')+' '+repeat(6,'A2/4');
  section('Choir');
  play('Open fifth','Let the A major chord settle. Remove C♯ and leave A and E ringing.',
    repeat(4,'A2/8'),'A3+C#4+E4/8 '+repeat(3,'A3+E4/8'),'pad');
  play('Building tension','Keep A in the bass as the upper notes rise. Let go of both hands for the last bar.',
    repeat(4,'A2/8'),'Bb3+E4/8 E4+G4+Bb4/8 G4+Bb4+C#5/8 A4+C#5+E5/4 -/4','strings');
  play('Unaccompanied call','Share the chords between both hands. Follow the lower line up from A and back down.',
    bars('A3 C#4 E4 G4 E4 C#4'),bars('C#4+A4 E4+C#5 G4+E5 Bb4+G5 G4+E5 E4+C#5'),'strings');
  play('Choir theme','Move the top note down from D to C and back to D. Keep F and A over the moving bass.',
    bass,repeat(2,call),'brass');
  play('Falling octaves','Play E, D and C♯ in octaves. Once those feel comfortable, add the middle note of each shape.',
    falling,response+' '+answer,'brass');
  play('Choir repeat','Move the bass up one step per bar. Let the top D ring over the drop to A.',
    bass,repeat(2,call),'strings');
  play('Choir ending','Let the last six bars settle over A. Notice the C♯ returning under the last A.',
    falling,response+' '+answer,'brass');
  play('Prelude return','Play the opening pairs again. Keep the right hand light as it changes direction.',...theme,'strings');
  play('Bass return','Listen for the change from A♭ to A in the last chord.',
    cBass+' '+bars('E3 F3'),repeat(3,chords)+' '+lead,'brass');
  play('Final climb','Watch the middle note rise from E through F and F♯ to G.',...climb,'strings');
  play('Last turn','Start each pair of chords with the bass on C. Leave the hand near A after the B♭.',...bridge,'brass');
  play('Low A','Hold each chord for two bars. Release C♯ for the second chord.',
    'A2/8 A2/8','A3+C#4+E4/8 A3+E4/8','pad');

  const harp='G5/.5 F#5 E5/.5 D5/.5 C5/.5 Bb4 G4/4 Eb5/.5 D5/.5 C5 Bb4/.5 Ab4/.5 F#4 Eb4/4';
  const harpBass='C3/4 G3/4 Ab2/4 Eb3/4';
  const reply='D5 C5 G5/2 G4+C5/4 C5 D5 Bb4/2 F4+Bb4/4 Bb4 C5 Ab4 F#4 Eb4+Ab4/4 Ab4 G4 Ab4 C5 E4+G4/4';
  const replyBass=bars('C3 G3 Bb2 F3 Ab2 Eb3 C3 G3');
  section('Laser harp',353.23,126.99);
  play('Laser harp','Begin on G5. Give F♯ a full beat. Let the lower G ring for four beats before you jump up to E♭.',
    repeat(2,harpBass),repeat(2,harp),'brass');
  play('Second sweep','The lower run starts on E♭5. Keep the thumb free for the last E♭ an octave below.',
    repeat(2,harpBass),repeat(2,harp),'brass');
  play('Harp answer','Follow the bass down from C to B♭ and A♭. Prepare the high G before the first leap.',replyBass,reply);
  play('Harp return','Touch the two black keys, F♯ and B♭, on the way down from G.',
    repeat(2,harpBass),repeat(2,harp),'brass');
  play('Full bass','Play the fifths together. Hold each one for eight beats as the right hand runs down.',
    repeat(2,'C3+G3/8 Ab2+Eb3/8'),repeat(2,harp),'brass');
  play('Second answer','Land on each pair of notes at the same time as the bass changes.',replyBass,reply);
  play('Last sweeps','Play the two runs twice. Keep counting during the long G and E♭.',
    repeat(2,harpBass),repeat(2,harp),'brass');
  play('Harp echoes','Listen for the last low E♭. Move back up to G5 for each new call.',
    repeat(3,harpBass),repeat(3,harp));

  section('Finale',498.53,136.18);
  play('High bells','Use the thumb on C5. Let the top C ring as the middle notes change.',
    repeat(3,'C3/16'),repeat(3,'C5+F5+C6/8 C5+G5+C6/8'),'bell');
  play('C pedal','Listen for the shift from C♯ to C over the low C. Keep the high C steady.',
    repeat(3,'C3/12'),repeat(3,'C#5+F5+C6/4 C5+G5+C6/8'),'pad');
  play('Prelude echo','Bring the right hand back to C♯5. Repeat the falling pairs from the first cadence.',
    bars('E4 F4 F4 G4'),close,'strings');
  play('Full chords','Keep the right thumb on C4. Play the two upper notes together over the bass.',
    repeat(4,'C3/4 G3/4'),repeat(4,chords),'brass');
  play('Top C','Keep the little finger on C5. Shift the other two notes down and back.',
    repeat(4,'C3/4 G3/4'),repeat(4,high),'strings');
  play('Opening rhythm','Let the two upper voices alternate again. Match the first and third beats to the bass.',
    repeat(8,'C3/2 G3/2'),repeat(4,rocking),'brass');
  play('Upper chords','Switch from the lower shapes to the upper pair of chords after four bars.',
    repeat(8,'C3/2 G3/2'),repeat(2,chords)+' '+repeat(2,high),'strings');
  play('Bright chords','Reach for C6. Move the lower note from G to F and back while holding the top C.',
    repeat(4,'C3/4 G3/4'),repeat(4,'G5+C6/4 F5+C6/4'),'brass');
  play('High cadence','Count four beats per chord. Listen for the half step between G and A♭.',
    bars('C3 E3 F3 C3 E3 F3 C3 C3'),repeat(2,bars('C5+G5 C5+Ab5 C5+F5 C5+G5')),'strings');
  play('Final C','Bring the last pair of chords down an octave. Hold the C major chord to the end.',
    repeat(3,'C3/4 G3/4')+' C3/24',repeat(3,high)+' C4+E4+G4/24','pad');
  return sections;
}

function fourthRendezVous(){
  const {sections,section,play}=arrangement(131.94);
  const pump=roots=>roots.split(' ').map(n=>repeat(2,n+'! '+rise(n,12)+'!/.5 '+rise(n,7)+'!/.5')).join(' ');
  const themeBass=pump('F2 F2 F2 C2 C2');
  const theme='C4/1.5 F4/.5 A4/1.5 C4/.5 Bb4 A4/.5 C4/2 F4/.5 Bb4 A4/.5 C4/2 A4/2.5 G4/6';
  const paired='C4/1.5 F4/.5 F4+A4/1.5 C4/.5 F4+Bb4 F4+A4/.5 C4/2 F4/.5 F4+Bb4 F4+A4/.5 C4/2 C4+A4/2.5 C4+G4/6';
  const ending=pump('Bb2 Bb2 F2 F2');
  const resolve='F4/7 C4 F4/8';
  const steps='D4/2.5 E4/.5 F4 D4/2.5 E4/.5 F4 Bb4 A4 G4 F4 D4 E4/3 G4/2 C5/2';
  const climb=pump('D2 Bb2 G2 A2 C2');
  const suspended='F4+G4/2 F4+Bb4/2 Bb4+C5/6 A4+C5/2 F4+Bb4/2 D5 E5';
  const refrainBass=pump('F2 F2 D2 D2 Bb1 Bb1 F2 F2');
  const hook='F4/5 G4/.5 A4/.5 Bb4/.5 A4/.5 G4/.5 A4/.5';
  const refrain=repeat(3,hook)+' F4/8';
  const big='C4+F4/5 G4/.5 A4/.5 Bb4/.5 A4/.5 G4/.5 A4/.5 '+
    'D4+F4/5 G4/.5 A4/.5 Bb4/.5 A4/.5 G4/.5 A4/.5 '+
    'Bb3+F4/5 G4/.5 A4/.5 Bb4/.5 A4/.5 G4/.5 A4/.5 C4+F4/8';

  section('Theme',4.34);
  play('F pedal','Hold the first F. Add the right hand on beat three. Keep the repeated C notes short.',
    'F2/4 '+pump('F2 F2'),'-/2 '+repeat(10,'C4!/.5 C4!/.5'),'bell');
  play('Main theme','Start on middle C. Reach up to F just before beat three, then land on A. Count five bars.',
    themeBass,theme,'brass');
  play('Second call','Release the long G in time to start again on C. Use the same fingering on both calls.',
    themeBass,theme,'brass');
  play('B♭ answer','Keep F sounding over the bass change. Drop to C for one beat and come back to F.',
    ending,resolve,'strings');
  play('Paired theme','Play F under A and B♭. Use your thumb for the repeated returns to C.',
    repeat(2,themeBass),repeat(2,paired),'brass');
  play('High response','Add C above the long F. End on A and F together.',
    ending,'F4+C5/7 C4 F4+C5/2 Eb5 C5 A4+F5/4','strings');

  section('Bridge',60.72,131.36);
  play('Theme pickup','Play the first call with one note at a time. Add the lower harmony on the second call.',
    repeat(2,themeBass),theme+' '+paired,'brass');
  play('D minor steps','Hold each opening D for two and a half beats. Play B♭, A, G and F on consecutive beats.',
    climb,steps,'solo');
  play('Suspension','Keep C in the bass. Move the lower note of the right hand down from B♭ to A.',
    'C3/8 '+pump('C2 C2'),suspended,'strings');

  section('Refrain');
  play('Brass refrain','Hold F for five beats. Start the six eighth notes on beat two of the next bar.',
    refrainBass,refrain,'brass');
  play('Full refrain','Anchor the long F with a second note. Release the lower note for the short turn.',
    refrainBass,big,'brass');

  section('Finale');
  play('Theme return','Keep the two five-bar calls separate. Let G ring for six beats at the end of each one.',
    repeat(2,themeBass),repeat(2,theme),'solo');
  play('Long F','Hold F over the B♭ bass. Return to the first shape on beat one of the third bar.',
    ending,resolve,'strings');
  play('Last two calls','Use the lower F to support each A. Finish on the open fifth C and G.',
    repeat(2,themeBass),repeat(2,paired),'brass');
  play('Bridge return','Play the repeated D figure twice. Keep your fingers close for the four descending steps.',
    climb,steps,'solo');
  play('Lead into F','Count the last D and E as beats three and four. Land on F at the next downbeat.',
    'C3/8 '+pump('C2 C2'),suspended,'strings');
  play('Refrain return','Hold F across the bar line. Fit G, A, B♭, A, G, A into three beats.',refrainBass,refrain,'brass');
  play('Final pairs','Keep the right hand close to F as the lower notes change with the bass.',refrainBass,big,'brass');
  play('Fade','Play two more turns. Hold the final F gently over B♭.',
    pump('F2 F2 D2 D2 Bb1 Bb1'),repeat(2,hook)+' F4/8','brass');
  return sections;
}

export { secondRendezVous, fourthRendezVous };
