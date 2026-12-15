import { noteOrder, readLine, repeat, resolveOverlaps } from "../engine/dsl.mjs";

// Étude No. 16. Bar numbers follow the score in Allo Trope's video.
// One unit is an eighth note. A tied note can extend into the next bar.
function buildEtude(){
  const score=[];
  const rock=(bass,low,high)=>[
    `${bass}/3 ${bass}/2 ${bass}/2`,
    `${low} ${high} ${high} ${low} ${high} ${low} ${high}`
  ];
  const pattern=[
    rock('D3','G3','Bb3'), rock('F3','G3','Bb3'), rock('Eb3','G3','Bb3'), rock('Eb3','G3','A3'),
    rock('C3','F3','A3'), rock('D3','F3','A3'), rock('D#3','F#3','A3'), rock('D3','F#3','A3')
  ];
  function bar(number,left,...right){
    const notes=[];
    for(const line of left)if(readLine(notes,line,0)!==7)throw Error('Bass in bar '+number);
    for(const line of right)if(line)readLine(notes,line,1);
    score[number]=notes;
  }
  const turn='-/5 D5/.5 Eb5/.5 D5/.5 C#5/.5';
  const natural='-/5 D5/.5 Eb5/.5 D5/.5 C5/.5';
  const lowTurn='-/5 G2/.5 A2/.5 G2/.5 F#2/.5';
  for(const i of [1,62]){
    bar(i,  pattern[0]);
    bar(i+1,pattern[0],lowTurn);
    bar(i+2,pattern[0],'G2/10');
    bar(i+3,pattern[0],'-/6 F#5+F#6');
    bar(i+4,pattern[0],'G5+G6/10');
    bar(i+5,pattern[0],lowTurn);
    bar(i+6,pattern[0],'G2/10');
    bar(i+7,pattern[0],'-/6 Eb5+Eb6');
  }
  for(const i of [9,70]){
    bar(i,  pattern[0],'D5+D6/7');
    bar(i+1,pattern[1]);
    bar(i+2,pattern[2]);
    bar(i+3,pattern[3],turn);
    bar(i+4,pattern[4],'D5+D6/7');
    bar(i+5,pattern[5]);
    bar(i+6,pattern[6]);
    bar(i+7,pattern[7],turn);
    bar(i+8,pattern[7],natural);
  }

  // The lower voice answers the octaves on counts 4 and 6.
  const thirds=[
    '-/3 Eb4+G4/2 F4+A4/2', 'G4+Bb4/7',
    '-/3 G4+Bb4/2 A4+C5/2', 'Bb4+D5/7',
    '-/3 D4+F4/2 Eb4+G4/2', 'F4+A4/7',
    '-/3 Bb3+D4/2 C4+E4/2', 'D4+F#4/7'
  ];
  const triads=[
    '-/3 Eb4+G4+Bb4/2 F4+A4+C5/2', 'G4+Bb4+D5/7',
    '-/3 G4+Bb4+D5/2 G4+Bb4+Eb5/2', 'A4+C5+F5/7',
    '-/3 D4+F4+A4/2 Eb4+G4+Bb4/2', 'F4+A4+C5/7',
    thirds[6],thirds[7]
  ];
  function variation(first,lower,upper,secondEnding){
    lower.forEach((line,i)=>bar(first+i,pattern[i],line,upper[i]));
    if(secondEnding)bar(first+8,pattern[7],lower[7],secondEnding);
  }
  variation(18,thirds,['Bb4+Bb5/7',null,null,null,null,null,null,natural],turn);
  const high=['D5+D6/7','-/6 Eb5+Eb6','D5+D6/7','-/6 D5+D6','Eb5+Eb6/7','-/6 Eb5+Eb6'];
  variation(27,thirds,[...high,'F5+F6/7',turn],'-/7');

  // Più mosso. The right hand repeats each chord seven times.
  function chords(number,left,right,octave,last=right){
    const first=octave?octave+'!':left;
    bar(number,[`${first}/3 ${left}/2 ${left}/2`],repeat(5,right)+' '+repeat(2,last));
  }
  chords(36,'G3+Bb3+D4','G4+Bb4+D5','G1+G2');
  chords(37,'F3+Bb3+D4','F4+Bb4+D5');
  chords(38,'Eb3+G3+Bb3','G4+Bb4+Eb5');
  chords(39,'Eb3+A3+C4','A4+C5+Eb5');
  chords(40,'C3+F3+A3','F4+A4+C5','F1+F2');
  chords(41,'C3+F3+A3','F4+A4+D5');
  chords(42,'F#3+A3+D4','F#4+A4+D#5','D1+D2');
  chords(43,'F#3+A3+C4','F#4+A4+D5',undefined,'F#4+A4+C5');

  variation(44,triads,[],turn);
  variation(53,triads,[...high,'C5+C6/7',turn],'-/7');
  variation(79,thirds,['Bb4+Bb5/7',null,'Bb4+Bb5/7','-/5 Bb4+Bb5/2',
    'C5+C6/7','-/5 C5+C6/2','D5+D6/7',natural]);
  const lowG=rock('G2','D3','G3');
  for(const i of [87,91]){
    bar(i,pattern[0],'Bb4+Bb5/14',thirds[0]);
    bar(i+1,pattern[0],thirds[1]);
    bar(i+2,lowG);
  }
  bar(90,lowG,natural);
  bar(94,lowG);
  bar(95,['G1+G2/7'],'D6+Bb6+D7/7');

  // Seconds per eighth from the two ritardandos and the final fermata.
  const slowing={
    90:[.330,.340,.346,.360,.380,.390,.419],
    93:[.334,.345,.357,.370,.397,.397,.430],
    94:[.450,.482,.513,.547,.583,.635,.684],
    95:Array(7).fill(5/7)
  };
  // Starting bar and relative level for each dynamic marking.
  const dynamics=[[1,.74],[27,.84],[36,1],[44,.91],[62,.74],[89,.55],[93,.42]];
  // Explicit sustain pedal bars (in printed bar numbers) where the damper holds high octaves or ringing harmonies.
  const pedalBars=new Set([5,18,19,27,28,29,30,53,54,55,56,57,59,79,81,87,88,91,92,95]);
  const sections=[];
  let at=5.1;
  function section(name){
    sections.push({name,at,phrases:[]});
  }
  function passage(first,title,tip,last=first+3,count=4){
    const numbers=Array.from({length:count},(_,i)=>i===count-1?last:first+i);
    const bpm=first>=36&&first<=43?96:92;
    const times=[0],notes=[],pedals=[];
    numbers.forEach((number,i)=>{
      for(const duration of slowing[number]||Array(7).fill(30/bpm))times.push(times.at(-1)+duration);
      const level=dynamics.findLast(([start])=>start<=number)[1];
      for(const n of score[number]){
        notes.push({...n,start:i*7+n.start,end:i*7+n.end,level});
      }
      if(pedalBars.has(number)){
        pedals.push({start:i*7,end:(i+1)*7});
      }
    });
    const resolved=resolveOverlaps(notes);
    const range=last===first+count-1?`${first}–${last}`:`${first}–${last-2}, ${last}`;
    sections.at(-1).phrases.push({title,tip,at,bpm,times,numbers,range,notes:resolved,pedals,meter:7,beatGroups:[3,2,2],length:count*7,voice:'piano'});
    at+=times.at(-1);
  }
  section('Opening');
  passage(1,'Crossing hands','Play D3 on counts 1, 4 and 6. Cross your right hand over the left for the low G in bar 2.');
  passage(5,'High G octave','Let the high Gs ring through the first three counts of bar 6. Move back down for G, A, G, F♯.');
  passage(9,'D octaves','Play the high Ds together. Wait until count 6 of bar 12 for the four quick notes.');
  passage(13,'First ending','Keep the upper A steady as the bass changes. End on C♯5 and return to bar 9.');
  passage(9,'D octaves · repeat','Keep the left hand even. Change B♭3 to A3 in bar 12 without moving the low E♭.');
  passage(13,'Second ending','Skip bar 16. Play C natural instead of C♯ at the end of bar 17.',17);

  section('Variations');
  passage(18,'B♭ and thirds','Catch the B♭ octave with the pedal. Move down to E♭ and G on count 4.');
  passage(22,'Descending pairs','Play D and F, then E♭ and G. Keep the pairs together as you move down to B♭3 and D4.');
  passage(18,'Thirds · repeat','Let the top notes sing. Play the left hand more softly when the thirds enter.');
  passage(22,'Turn to D','Take the second ending in bar 26. Aim the last C♯ at the D octave that follows.',26);
  passage(27,'Octaves and thirds','Use the pedal for the high Ds. Release your fingers to play the thirds underneath.');
  passage(31,'Up to F','Move from E♭ octaves to F octaves. Land on B♭3 and D4 on count 4 of bar 33.');
  passage(27,'Octaves · repeat','Place the high E♭ on count 7 of bar 28. Move down one key to D on the next downbeat.');
  passage(31,'Quiet ending','Skip bar 34. Let D and F♯ ring for all seven counts of bar 35.',35);

  section('Triads');
  passage(36,'Repeated chords','Play seven light chords per bar. Move from low G octaves to the left-hand chord on count 4.');
  passage(40,'Bass leaps','Prepare the low F and D octaves early. In bar 43 the top note drops from D to C on count 6.');
  passage(36,'Chords · repeat','Group the seven chords in threes and twos. Let the left hand mark each group.');
  passage(40,'Bass leaps · repeat','Keep F♯ and A still as the top note falls from D♯ to D to C. Ease back into the opening tempo.');
  passage(44,'Tempo primo','Return to the rocking left hand. Bring in each right-hand triad after three counts.');
  passage(48,'Triads to thirds','Move the three notes up together. Thin the chord to B♭ and D in bar 50.');
  passage(44,'Triads · repeat','Keep the lower G and B♭ in place as the top D moves to E♭ in bar 46.');
  passage(48,'High turn','Take bar 52 on this pass. Play the four quick notes above the ringing D and F♯.',52);
  passage(53,'Octaves and triads','Catch the octave with the pedal before moving down to the triad on count 4.');
  passage(57,'Down to C','Reach for C octaves in bar 59. Drop to the low pair on count 4.');
  passage(53,'Octaves · repeat','Play the upper octave on count 7 of bars 54 and 56. Keep the left hand flowing.');
  passage(57,'Back to G','Skip bar 60. Hold D and F♯ through bar 61 and let the left hand return alone.',61);

  section('Reprise');
  passage(62,'Low G returns','Play the opening pattern softly. Cross over for the low G on count 6 of bar 63.');
  passage(66,'High G returns','Use the two counts after the high G to prepare the low turn in bar 67.');
  passage(70,'D octaves','Let the high Ds fade. Play the four quick notes in bar 73 just above the left hand.');
  passage(74,'First ending','Keep A3 steady as F3 rises to F♯3. End on C♯5 before repeating bar 70.');
  passage(70,'D octaves · repeat','Listen for the change from B♭ to A over E♭. Keep all seven counts even.');
  passage(74,'Second ending','Skip to bar 78. End the turn on C natural and land on B♭ octaves.',78);
  passage(79,'B♭ echoes','Let the B♭ octaves ring in bars 79 and 81. Bring out the moving thirds below them.');
  passage(83,'Rising octaves','Play the C octaves again on count 6 of bar 84. Move up to D in bar 85.');
  passage(79,'B♭ echoes · repeat','Keep the bass quiet. Repeat the high B♭ on count 6 of bar 82.');
  passage(83,'Last turn','Keep the left hand steady through the quick D, E♭, D, C at the end of bar 86.');
  passage(87,'First slowdown','Let the high B♭ ring for two bars. Move the bass down to G2 and slow down in bar 90.');
  passage(91,'Final chord','Resume the opening tempo. Slow down over bars 93 and 94. Let the final low Gs and high chord ring.',95,5);
  return sections;
}
const etude16=buildEtude();

export { buildEtude, etude16 };
