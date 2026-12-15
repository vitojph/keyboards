import { bars, eighths, makePhrase, pulse, repeat, rise } from "../engine/dsl.mjs";

// Industrial Revolution. Positions are beats within a phrase. Source times are in seconds.
const industrialRevolution = [
  {name:"Overture", at:0, phrases:[]},
  {name:"Part One", at:305, phrases:[]},
  {name:"Part Two", at:619, phrases:[]},
  {name:"Part Three", at:757, phrases:[]}
];
function phrase(chapter,title,at,bpm,tip,left,right,voice='pad',meter=4) {
  industrialRevolution[chapter].phrases.push(makePhrase(title,at,bpm,tip,left,right,voice,meter));
}
const rootLine = names=>names.split(' ').map(n=>n+'/2 '+rise(n,7)+' '+rise(n,12)).join(' ');
const overture=(bar,title,tip,l,r,voice)=>phrase(0,title,.49+bar*240/96.92,96.92,tip,l,r,voice);
const mainBass='G#2 G#2 F#2 F#2 C#2 C#2 G#2 G#2';
const machine=n=>n+'!/.5 '+rise(n,12)+'!/.5 '+n+'! -/.5 '+rise(n,12)+'!/.5 -/.5 '+n+'!/.5';
const machineLine=names=>names.split(' ').map(machine).join(' ');
const mainTune='D#4+G#4/8 C#4+F#4/8 C#4+F4/7 D#4 D#4/8';
const first='G#2 F#2 C#2 G#2 G#2';
const answer='G#2 F#2 C#2 G#2 G#2 G#2 F#2 C#2';
const risePhrase='D#4+G#4/3 A#4 F#4+B4/2 C#5 B4 G#4+C#5/2 B4 C#5 G#4+D#5/4 '+
  'D#4+G#4/3 A#4 F#4+B4/2 C#5 B4 G#4+C#5/2 B4 C#5 G#4+D#5/3 F5 C#5+F#5/4 C#5+F5/2 D#5 C#5 A#4+D#5/8';
const firstTune='D#4+G#4/4 C#4+F#4/4 C#4+F4/3 D#4 D#4/8';
const chordTurn='G#4+B4/2 A#4+C#5 B4+D#5 A#4+D#5/2 A#4+C#5/2 B4+D#5/2 C#5+E5 D#5+F#5 C#5+F#5/2 C#5+E5 A#4+D#5';
const turnUp=chordTurn.slice(0,chordTurn.indexOf('C#5+E5 A#4'))+'C#5+G#5 C#5+A#5';
const turnBass=machine('G#2')+' G2!/.5 D3!/.5 G3! F#2!/.5 C#3!/.5 F#3! '+machine('B2')+' '+machine('A#2');
const highTurn='D#5+B5/4 C#5+A#5/4 F5+G#5/8';
overture(0,'Opening pulse','Alternate G♯ octaves with the left hand. Play the three high notes just before and after beat three.',
  repeat(4,'G#2!/.25 G#3!/.5 G#2!/.75 G#3!/.5 -/1.25 G#2!/.5 G#3!/.25'),
  repeat(4,'G#4!/.5 -/.25 D#4!/.5 -/.25 C5!/.25 C#5!/.25 G#4/.75 -/.5 C4+D#4!/.5 -/.25'),'bell');
overture(4,'Bass and fifths','Keep the upper fifths steady while the low notes alternate between octaves.',
  machineLine('G#2 G#2 F#2 F#2 C#2 C#2'),'D#4+G#4/8 C#4+F#4/8 C#4+G#4/8');
overture(10,'Main theme','Keep the top line connected from G♯ through F♯ and F to D♯. The bass moves in short octaves.',
  machineLine(mainBass),mainTune,'strings');
overture(18,'Short descent','Move the upper pair every four beats. Reach D♯ one beat before the bass returns to G♯.',machineLine(first),firstTune,'strings');
overture(23,'Rising answer','Rock between B and C♯ before reaching D♯. Take the second climb up to F♯.',
  machineLine(answer+' F#2 C#2 D#2 D#2'),risePhrase,'strings');
overture(35,'Paired melody','Play the pairs together. Take the second ending up to G♯ and A♯ with C♯ underneath.',
  repeat(2,turnBass),chordTurn+' '+turnUp,'strings');
overture(43,'Long resolution','Reach B5 with your little finger. Step down through A♯ to G♯.',
  machineLine('G#2 F#2 C#2 C#2 G#2 G#2'),highTurn+' D#5+G#5/4 -/4','strings');
overture(49,'Theme reprise','Keep the short bass hits even through both statements of the rising phrase.',
  machineLine(first+' '+answer+' F#2 C#2 D#2 D#2'),firstTune+' '+risePhrase,'strings');
const overtureSolo=[
  'D#4+A#4/1.5 D4/.25 C#4/.25 G#3! -',
  'G#4/.5 B4/.5 D#5/.5 F#5/.5 G#5/.5 A#5/1.5',
  'A#5/1.5 -/.5 B5 A#5/.5 G#5/.5',
  'F#5/3.5 G#5/.5',
  'F#5 E5/.5 D#5/.5 C#5 -',
  'D#5/.5 F#5/.5 G#5/.5 B5/.5 C#6/.5 B5/.5 A#5/.5 G#5/.5',
  'A#5/.5 G#5/.5 D#5! -/2',
  'B5/2 F#5/2',
  'C#6/2.5 B5/.5 A#5',
  'B5/1.5 A#5/.5 G#5/.5 A#5/.5 G#5',
  'G#5/.5 A#5/2.5 B5',
  'B5/2 D#5/.5 E5/.5 D#5/.5 C#5/.5',
  'C#6/1.5 B5/.5 A#5/.5 G#5/.5 A#5',
  'A#5 B5/.5 G#5/.5 D#5/2',
  'A#5 C#6/.5 D#5/.5 F#5/.5 A#5/.5 B5/.5 A#5/.5',
  'G#5/.5 B5/.5 A#5/.5 G#5 B5/.5 A#5/.5 G#5/.5',
  'G#5/.5 F#5/.5 D#5 C#6/1.5 B5/.5'
];
overture(66,'Overture solo','After the low slide, climb G♯, B, D♯, F♯, G♯, A♯. Shift your hand up after D♯.',
  'D#2/4 '+repeat(2,turnBass),overtureSolo.slice(0,9).join(' '),'solo');
overture(75,'Solo turnaround','Use your thumb on D♯5. Let your little finger lead the descending run from C♯6.',
  turnBass+' '+pulse('G#2 F#2 C#2 C#2'),overtureSolo.slice(9).join(' '),'solo');
overture(83,'Theme return','Emphasize the long top notes while the left hand plays the bell rhythm.',machineLine(mainBass),mainTune,'strings');
const descent='E4+G#4 D#4+G4 D4+F#4 C#4+F4 C4+E4 B3+D#4 A#3+D4 A3+C#4 G#3+C4';
overture(91,'Chromatic descent','Keep G♯ in the bass. Move both right-hand notes down one semitone every two bars.',
  repeat(18,'G#2!/.5 D#3!/.5 G#2! -/.5 D#3!/.5 -/.5 G#2!/.5'), bars(descent,8),'strings');
overture(109,'Closing descent','Start again on C and E. Finish on G♯ and C, then let the low G♯ fade.',
  repeat(10,'G#2/2 D#3 G#2')+' G#2/8',bars(descent.split(' ').slice(4).join(' '),8)+' G#3+D#4/8');

const one=(at,title,tip,l,r,voice='solo',bpm=139.82,meter=4)=>phrase(1,title,at,bpm,tip,l,r,voice,meter);
one(341.2,'Gathering drone','Enter after the metallic sounds. Keep the fifth in your left hand as D and D♯ rub against each other.',
  repeat(6,'G#2+D#3/8')+' G#2+D#3/4',
  repeat(3,'A3+D4/4 G#3+D#4/2 A3+D4/2 A3+D4+F#4/4 G#3+C4/2 A3+D4/2')+' G#3+D#4/4','pad',94.35);
one(374.3,'Changing chords','Move the first chord down one semitone. Keep the common notes under your fingers as the bass shifts.',
  bars('G#2+D#3 G2+D3 D#2+A#2 F#2+C#3 F2+C3 C#2+G#2 E2+B2 D#2+A#2 B2+D#3 C#2+G#2 C2+G2 G#2+D#3 F2+C3'),
  bars('G#3+C4+D#4 G3+B3+D4 G3+A#3+D#4 F#3+A#3+C#4 F3+A3+C4 F3+G#3+B3 E3+G#3+B3 G3+A#3+D#4 F#3+A3+B3 F3+G#3+B3 E3+A#3+C4 F#3+G#3+C4 F3+A3+C4'),'strings',94.35);
one(407.38,'E drone','Settle on E and B. Let the right hand thin out before the fast figure begins.',
  'G#2+D#3/3 E2+B2/6 E2+B2/6 E2/6','C4+D#4/3 G#3+D4/3 B3+E4/3 G#3+D4/3 B3+E4/3 E4/3 -/3','pad',94.35,3);
// Three attacks per bar, grouped 3 + 3 + 2 eighth notes.
const broken=n=>n+'!/1.5 '+rise(n,7)+'!/1.5 '+rise(n,12)+'!';
const groove=names=>names.split(' ').map(broken).join(' ');
const lowA='E2 E2 E2 E2 C2 C2 A2 A2 G2 G2';
const hook='E4+G4+B4!/1.5 E4+A4+C5!/1.5 E4+B4! E4+G4+B4!/1.5 E4+F#4+A4!/1.5 E4+B4!';
const reply='E4+G4+B4!/1.5 E4+A4+C5!/1.5 G4+B4! E4+G4+B4!/1.5 F#4+A4!/1.5 E4+B4!';
const center='C4+F#4/1.5 C4+G4!/1.5 E4+G4! C4+F#4!/1.5 C4+G4!/1.5 E4+G4! '+
  'C4+F#4!/1.5 E4+G4!/1.5 E4+A4! C4+F#4!/1.5 E4+A4!/1.5 C#4+A4!';
const endA='D4+G4+B4!/1.5 D4+A4+C5!/1.5 G4+B4! D4+G4+B4!/1.5 F#4+A4!/1.5 D4+G4!';
const refrain=[hook,reply,center,endA,endA].join(' ');
const turns='G4+B4 A4+C5 F#4+A4 G4+B4/2.5 B4! C5/.5 A4 '+
  'G4+B4 A4+C5 F#4+A4 G4+B4/2.5 B4! E4/1.5';
const turnsB='F#4/1.5 G4/.5 E4 F#4/.5 G4/2 A4/.5 G4 A4 '+
  'F#4/1.5 G4/.5 E4/1.5 F#4/.5 G4 A4/1.5 F#4/.5 G4/.5 A4/.5';
const turnsC='G4+B4 A4+C5 F#4+A4 G4+B4/2 G4 F#4/.5 G4/.5 A4 '+
  'G4+B4 A4+C5 F#4+A4 G4+B4/1.5 A4/.5 F#4/2 E5';
const singing=[turns,turnsB,turnsC].join(' ');
const oneAt=beat=>421.08+beat*60/139.82;
one(oneAt(0),'Syncopated theme','Count eight eighth notes per bar. Accent 1, 4 and 7. Move G and B up to A and C on the second accent.',
  groove(lowA+' G2 G2'),refrain,'brass');
one(oneAt(48),'Melody in pairs','Play G–B, A–C, F♯–A, then land on G–B. The left hand keeps the uneven accents.',
  groove(lowA+' B2 B2'),singing);
one(oneAt(96),'Long lead','Sustain the high E between accents. Play the quick B and A pickup into the C chord.',
  groove(lowA+' G2 B2'),
  'G4+B4+E5/3 G4+E5/4 B4+E5 G4+B4+E5/4 B4+E5/2.5 B4 A4/.5 '+
  'F#4+C5 G4+C5/3 F#4+C5 G4+C5/2.5 G4/.5 E4+A4/4 F#4+A4/3 D5 '+
  'G4+D5/3 B4+D5 G4+D5/4 G4+D5/2 A4+D5/2 F#4+B4/3 A4');
one(oneAt(144),'Chromatic solo','Start on B, A, F♯. Listen for the half-step from D♯ back to E. Slide down through D, C, A♯ and A.',
  'B2/3 C3/4 G2/3 C3/4 A#2/4 F3/3 A#2/4 B2/4 F#3/3 B2/4',
  'B4 A4 F#4/3 F#5/1.5 E5/1.5 D#5/3 E5/3.5 F#5/.5 F5/.5 D5/4 C5/1.5 A#4 A4/3.5 G4/.5 G5/3 F#5 A5/.5 G5/1.5 D#5/4');
one(oneAt(180),'Solo answer','Hold D♯ over the bass change. Walk up A, B, C. Come back down through B, A and G.',
  'C3/4 G2/3 C3/3 G2/4 D3/3 G3/4 D3/3 C3/4 G2/3 C3/4 B2/4 F#3/4 B2/5 -/2',
  'D#5/4 A4/3 B4/2 C5/6 B4/4 A4 G4/2 D#5/6 E5/2 F#5/5 B4 F#4 B4 D#5/2 B4/2 F#4+B4/4 -/4');
one(oneAt(230),'Theme reprise','Keep each attack short. This time carry the top B into the next chord.',
  groove(lowA+' G2 G2'),[reply,hook,center,endA,endA].join(' '),'brass');
one(oneAt(278),'Melody reprise','Use the longer notes to move your left hand. Repeat the paired figures above the bass.',
  groove(lowA+' B2 B2'),singing);
one(oneAt(326),'Octave lead','Reach up to E5. Play B to C just before the bass moves to C. Finish high on D.',
  groove(lowA+' G2 G2'),
  'E4+G4+B4 E4+E5/4 A4+E5 F#4+E5 E4+E5 G4+E5/3 B4+E5 E4+B4/2.5 B4/.5 C5 '+
  'G4+C5/3 A#4/.5 C5/1.5 B4/2 A4 E4+A4/3 F#4+A4 E4+A4/2 G4 A4 '+
  'G4+D5/4 B4+D5/3 F#4+D5 G4+D5/2 A4+D5/2 G4+D5/3 A4');
one(oneAt(374),'B pedal','Play the same B with the left hand as the upper thirds pull from G and B to F♯ and A.',
  repeat(6,broken('B2'))+' B2/3',
  repeat(2,'G4+B4/1.5 F#4+A4/1.5 E4+G4 D#4+F#4/2 E4+G4/2')+' G4+B4/2 A4+C5/2 F#4+A4/2 E4+G4/2 F#4+A4/3','strings');
one(593.37,'Three-beat bridge','Count in threes. Answer the sustained chord with shorter notes on G♯, then A and F♯.',
  repeat(2,'E2/2 B2 D2/2 A2 C3/2 G2 B2/2 F#3')+' A2/2 E3 B2/2 F#3 -/2',
  repeat(2,'E4+B4/1.5 G#4/.5 E4 G#4+B4 D4+G#4/2 E4+B4/1.5 C4+E4/.5 A4 F#4+B4/1.5 D#4+F#4/1.5')+
  ' E4+A4+B4/1.5 C4+E4/.5 A4 F#4+B4/1.5 D#4+F#4/1.5 -/2','bell',74.93,3);

// Part Two. The D pickup anticipates beat four by an eighth note.
const twoAt=beat=>619.6+beat*60/139.84;
const two=(beat,title,tip,l,r,voice='strings')=>phrase(2,title,twoAt(beat),139.84,tip,l,r,voice);
const passD=n=>broken(n)+' '+n+'! '+rise(n,7)+'!/.5 '+rise(n,12)+'! D3!/.5 D2!';
const vamp=passD('E2')+' '+passD('C2')+' '+passD('E2')+' '+groove('C2 C2');
const releaseA=groove('G2 G2 D2 D2')+' '+repeat(2,'A2!/1.5 E3! A3!/.5 E3! A2!/.5 E3!/.5 A3! E3! A2!');
const twoBass=vamp+' '+releaseA;
const plucks=seq=>seq.split(' ').map(s=>s+'!/.5').join(' ');
two(0,'Opening fifths','Strike the fifths on beats one, two-and and four. Move to D and A just ahead of the fourth beat in bar two.',
  passD('E2')+' '+passD('C2'),
  'E4+B4!/1.5 E4+B4! E5!/.5 E4+B4! E4+B4!/1.5 E4+B4! D4+A4/1.5 '+
  'C4+G4!/1.5 C4+E4+G4!/1.5 E5! C4+G4!/1.5 E4+G4! D4+A4/1.5','brass');
two(16,'High arpeggio','Keep your thumb on E5. Use fingers 2 and 4 for G and B. Stretch to C6 as the chord changes.',
  passD('E2')+' '+groove('C2 C2'),
  plucks('E5 B5 G5 G5 E6 B5 G5 B5 E5 G5 B5 G5 E5 A5 B5 G5 C6 E5 C6 E5 G5 C6 G5 E6 C6 G5 E5 G5 C6 C6 G5 E5'),'bell');
two(32,'Arpeggio answer','Let the repeated D guide the first two bars. Change to A and E, then add C♯ above them.',
  releaseA,plucks('D5 D6 G5 A5 D5 D6 G5 D5 C6 G5 D5 B5 G5 D6 D5 A5 F#5 A5 D6 A5 D6 E5 D5 D6 A5 F#5 A5 D6 E5 A5 F#5 D6')+
  ' '+plucks('A5 E5 A5 E5 E6 B5 E5 A5 E5 A5 E5 B5 A5 E5 A5 E5 C#6 A5 E5 E5 A5 E6 B5 E5 A5 E5 A5 B5 E5 A5 E5 E6'),'bell');
two(64,'Inner melody','Accent the G octave. Move through F♯ to E. Touch D and C before the bass changes to G.',
  twoBass,
  'G3+G4/3 E4+G4/2 F#3+F#4/2 F#4 G3+C4+G4 E4+G4/2 E4+B4/2 G4 F#3+F#4/2 '+
  'G3+G4/3 E4+B4/2 F#4 D4+F#4/2 C4+G4 E4+G4/2 E4+B4/2 D4+A4 C4+G4 B3+G4 '+
  'D4+A4/3 D4+G4/2 C4+G4 B3+D4/2 D4+F#4/2 D4+A4/3 E4+A4 G3+D4 A3+D4 '+
  'B3+E4/2 C#4+E4/4 B3+E4/2 C#4+E4+A4/6 E4+A4/2');
const thirds='G4+B4/3 E4+G4+B4/2 F#4+A4/2 E4+G4 E4+G4/3 C4+E4+G4/2 D4+G4 F#4+A4/2 '+
 'G4+B4/3 E4+G4+B4/2 F#4+A4/2 E4+G4 C4+E4+G4/3 E4+G4/2 D4+G4 C4+G4 A4';
const thirdsEnd='B4+D5/3 G4+B4+D5/2 A4+C5 G4+B4/2 G4+A4 F#4+A4/3 D4+F#4+A4/2 G4 A4 '+
 'E4+A4+B4/3 E4+A4/3 E4+B4/2 E4+A4/3 D5 A4/2 C#5 A4';
two(128,'Melody in thirds','Start with G and B. Drop your thumb to E on beat four. Keep the two top notes together as they descend.',
  vamp,thirds);
two(160,'Thirds over G and D','Start on B and D, then take the inner voice down through A, G and F♯. Resolve B to A over the bass.',
  releaseA,thirdsEnd);
two(192,'Octave answer','Keep the octave loose. Move down G, F♯, E and D. Let the low note go before reaching up to B4.',
  twoBass,
  repeat(2,'G4+G5/3 E4+G4/2 F#4+F#5/2 G4 E4+E5/3 C4+E4/2 D4+D5 C4+C5 B4')+
  ' D4+D5/3 G4+D5/3 C4+C5 B4 B3+B4 A3+A4/2 D4+A4/3 A4 B4 '+
  'E4+E5/4 A4+E5/3 B4 E4+E5/4 E4+A4/2 C#5 B4');
two(256,'High lead','Slide up a semitone from A♯ to B. Use the same pickup in the third bar. Keep E ringing under the last run.',
  twoBass,
  'A#5/.25 B5/4.75 A5/2 G5 G5/2 E5+G5/3 G5 F#5 G5 '+
  'A#5/.25 B5/4.75 A5/2 G5 G5/3 E5+G5/2 D5 G5 A5 '+
  'B5/5 A5 G5/2 G5 F#5/3 G5 A5 E5 F#5 E5/2 D5 E5/3 A5 B5 E5/3 B5 A5 E5/3','solo');

const three=(beat,title,tip,l,r,voice='solo')=>phrase(3,title,761.12+beat*60/111.90,111.90,tip,l,r,voice);
const pedal='E2!/.5 B2!/.5 E3!/.5 E2!/.5 B2!/.5 E3!/.5 E2! B2!/.5 E3!/.5 E2!/.5 B2!/.5 E3!/.5 B2!/.5 E2!';
const eBass=repeat(4,pedal);
const falling='B3+E4/3 E4! B3+E4/4 A3+D4/3 D4! A3+D4/4 G3+C4/3 C4! G3+C4/2 B3/2 B3+E4/3 B3! B3/4';
const climbing='B3+E4/3 E4/2 C#4+F#4/2 F#4 D4+G4/4 E4+G4/2 C#4+F#4 D4+G4 '+
  'E4+A4/3 A4 E4+G4/2 E4+A4/2 E4+B4/2 F#4+B4/2 E4+B4/4';
const moving=groove('E2 E2 D2 D2 C2')+' C3/2 B2 A2 '+pedal;
three(0,'E pedal','Group the low E, B and E as three, three, two. Change the right-hand fifths from E to D to C above them.',
  eBass+' E2 B2',falling+' B3/2','strings');
three(34,'Descending line','Hold the top E, then D, C and B. Play the short pickup to B with your thumb.',
  eBass,'B3+E4/4 E4+B4/2 E4/2 D4+E4/3 D4+E4/2 A3+D4/3 C4+E4/4 C4/2 B3/2 B3+E4/3 B3/2 A#3/.5 B3/2.5','strings');
three(66,'Rising line','Play E and F♯, then step up to G. Return briefly to F♯ before you reach A. Keep the E bass going.',
  eBass,climbing,'strings');
three(98,'Octave return','Play the D octave with fingers 1 and 5. Close your hand as you descend to C and B.',
  eBass,'E4+B4/3 E4+G4/2 E4/3 D4+D5/3 E4+D5 D4+D5/4 C4+C5/3 E4+C5/2 F#4 B3+B4/2 E4+B4/4 A#4/.5 B4/3.5');
three(130,'Moving bass','Move both hands down through E, D and C. Play B and A in the bass before returning to E.',
  moving,'E4+B4/3 E4+G4 C5 B4 E4+B4/2 D4+A4/3 D4+D5 C#5 A4 D4+A4/2 C4+G4/3 C4+C5/2 G4 B3 A3 E4+B4/3 A4 G4 A4/.5 A#4/.5 B4/2');
three(162,'Lead climb','Start on D5 and slide down to B. Keep the lower E pressed during the A♯ to B pickup.',
  eBass,'D5/.5 C#5/.5 E4+B4 A#4/.5 A4/.5 G4+C5 G4+B4 E4 C#4+F#4/2 '+
  'D4+G4/3 A4 A#4/.5 B4/.5 E4 F#4 G4 E4+A4+B4/2 A4 E4+A4 G4+B4/2 A4/2 E4+B4/2 F#4+B4/2 E4+A#4/.5 E4+B4/3.5');
three(194,'High E','Keep E5 as a common tone while B moves down through A and G. Release before the last low B.',
  moving,'E4+B4/2 B4+E5/2 G4+B4 B4+E5/3 D5+E5/3 F#4+E5 G4+E5/2 A4+E5/2 '+
  'C5+E5/3 B4+E5 A#4+E5 A4+E5 B4+E5/2 E4+B4/3 A4+E5 G4+E5/2 E4+B4/2');
const drive=n=>plucks([n,rise(n,7),rise(n,12),n,rise(n,7),rise(n,12),rise(n,7),rise(n,12)].join(' '));
const walk=names=>names.split(' ').map(drive).join(' ');
const descend=walk('E2 E2 D2 D2 C2 C2 B2 B2');
const up=walk('F#2 G2 A2 B2');
const finale=descend+' '+up;
three(226,'Finale theme','Begin on E. Play the quick G, A, A♯, B, C figure into D5. Let the lower notes support the melody.',
  descend,'E4+B4+E5/3 C5 G4/.5 A4/.25 A#4/.25 B4/.5 C5/.5 E4+A4 C5/.5 C#5/.5 '+
  'D4+A4+D5/3 A4+D5 G4+B4 F#4+A4/2 G4+B4 '+
  'E4+G4+B4 C5/.5 B4/.5 G4+B4 F#4+A4 A#4/.5 B4/.5 E4+G4 E4+C5 D#4+F#4 '+
  'A4/.5 A#4/.5 F#4+B4/2 F#4+A4 E4+G4 F#4+G4 E4+G4 D#4+F#4','brass');
three(258,'Ascending chords','Move up F♯, G, A, B. Play short chords between the longer downbeats. Start each bar with your left little finger.',
  up,'C#4+F#4+A#4/2 F#4+C#5 E4+G4 D4+G4+B4/2 A4+C5 G4+B4 '+
  'E4+A4+E5/2 A4+E5 G4+B4 F#4+B4+D#5 A4+C5 B4+D#5/2','brass');
three(274,'High answer','B falls through A♯ to A. Repeat the short A♯ pickup into B, then jump from B5 to E6.',
  finale,'B5/2.5 B5/.5 B5/2.5 A#5/2 A5/.5 D5+A5/3 C6/.5 B5/.5 A5/2 F#5/.5 A#5/.5 B5 '+
  'B5/3 A5/1.5 B5/.5 E5+B5/1.5 A5/.5 E6 B5 E6/2 B5/3 A#5/.5 A5/.5 G5 '+
  'F#5 B5 A5 G5 D5+G5/2 F#5 G5 E5+A5/2 E5 A5 F#5+B5 G5 B5/2');
three(322,'Descending lead','Hold D while E sounds above it. Bring D6 down through C6 to B5, then answer on A5.',
  finale,'E5+B5/3 E5/2 B5 E5+B5/2 D5+E5/3 E5+B5/2 D5 E5/2 '+
  'D5/2 D6/2 C6/2 B5/2 B5/3 G5 A5/2 B5 D#5 D#5 D5 F#5 E5 G5+B5/2 A5 G5 '+
  'F#5/3 A5 B5/2 A5/.5 B5/1.5');
three(370,'Last chord run','Repeat the paired G and B figure from Part One. Hold the top B through the bass change.',
  descend+' '+walk('F#2 G2 A2'),
  'E4+G4+B4/1.5 E4+A4+C5!/1.5 F#4+A4 E4+G4+B4 E4+A4+C5 F#4+A4 G4+B4 '+
  'D4+G4/2 D4+B4 C5 G4+B4 A4+C5 F#4+A4 G4+B4 '+
  'C4+E4+G4 E4+C5 G4+A#4 F#4+A4 E4+G4+C5/2 C5 D#5 F#4+B4/2 A#4 B4 F#4+B4 E4+B4/2 D#5 '+
  'C#4+F#4+A#4/2 F#4+C#5 E4+G4 D4+G4+B4 A4+C5 F#4+A4 E4+G4 E4+A4/2 A4+C#5/2','brass');
three(414,'Final cadence','Keep the bass on B. Play the short pairs twice. Finish with E, G and B, then release G and let the fifth ring.',
  repeat(5,drive('B2'))+' E2+B2/12',
  'G4+B4 A4+C5 F#4+A4 G4+B4 E4+G4 F#4+B4 D#4+F#4 F#4+B4 '+
  'G4+B4 A4+C5 F#4+A4 F#4+B4 E4+G4+B4/2 F#4+A4 F#4+B4 '+
  'D#4+F#4+B4/2 E4+G4+B4/2 E4+B4/12','brass');


const industrialHighlights=[
  ['Main theme','Rising answer','Paired melody','Overture solo','Chromatic descent'],
  ['Syncopated theme','Melody in pairs','Chromatic solo','Octave lead','Three-beat bridge'],
  ['High arpeggio','Inner melody','Melody in thirds','Octave answer','High lead'],
  ['E pedal','Lead climb','Finale theme','High answer','Final cadence']
];

export { industrialRevolution, industrialHighlights };
