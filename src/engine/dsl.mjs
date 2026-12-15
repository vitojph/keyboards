// Each line is one voice. A plus joins a chord, / sets its length and - is a rest.
// An exclamation mark shortens the note without moving the next attack.
const pitchClasses = "C C# D D# E F F# G G# A A# B".split(" ");
const flatClasses = "C Db D Eb E F Gb G Ab A Bb B".split(" ");
const pianoClasses = "C C# D Eb E F F# G Ab A Bb B".split(" ");
const naturalPitch = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const validVoices = ['piano','bell','brass','solo','strings','pad'];
const spelled=name=>name.replace('#','♯').replace('b','♭');
function pitch(name){
  const match=/^([A-G])([#b]?)(\d)$/.exec(name);
  if(!match)throw Error('Unknown note '+name);
  const [,letter,acc,oct]=match;
  return 12*(Number(oct)+1)+naturalPitch[letter]+(acc==='#'?1:acc==='b'?-1:0);
}
const repeat = (count,part)=>Array(count).fill(part).join(' ');
const rise = (name,semitones)=>{
  const m=pitch(name)+semitones;
  const names=name.includes('b')?flatClasses:pitchClasses;
  return names[((m%12)+12)%12]+(Math.floor(m/12)-1);
};
function readLine(notes,line,hand,division=1){
  let t=0;
  for(const item of line.trim().split(/\s+/)){
    const [symbol,duration]=item.split('/');
    const short=symbol.endsWith('!');
    const chord=short?symbol.slice(0,-1):symbol;
    const beats=Number(duration || 1);
    if(chord!=='-')for(const name of chord.split('+')){
      notes.push({hand,m:pitch(name),label:spelled(name),start:t/division,end:(t+beats*(short ? .64 : 1))/division});
    }
    t+=beats;
  }
  return t/division;
}
const noteOrder=(a,b)=>a.start-b.start||a.m-b.m;

// If two voices share a key, strike it again and keep the longer release.
function resolveOverlaps(notes){
  const resolved=[],previous=new Map();
  for(const n of notes.sort(noteOrder)){
    const held=previous.get(n.m);
    if(held&&held.end>n.start){
      if(held.start===n.start){
        held.end=Math.max(held.end,n.end);
        continue;
      }
      n.end=Math.max(n.end,held.end);
      held.end=n.start;
    }
    previous.set(n.m,n);
    resolved.push(n);
  }
  return resolved;
}

function makePhrase(title,at,bpm,tip,left,right,voice,meter=4,division=1){
  const notes=[];
  const lengths=[left,right].map((lines,hand)=>{
    const list=Array.isArray(lines)?lines:[lines];
    let length;
    for(const line of list){
      if(!line)continue;
      const lineLength=readLine(notes,line,hand,division);
      if(length==null)length=lineLength;
      else if(lineLength!==length)throw Error(title+' voice beats '+length+','+lineLength);
    }
    return length??0;
  });
  if(lengths[0]!==lengths[1])throw Error(title+' beats '+lengths);
  return {title,at,bpm,tip,notes:resolveOverlaps(notes),voice,meter,length:lengths[0]};
}

export const isBlack = m => pitchClasses[((m % 12) + 12) % 12].includes("#");
export const bars = (names, beats = 4) => names.split(" ").map(name => name + "/" + beats).join(" ");
export const pulse = names => names.split(" ").map(n => n + "/1.5 " + rise(n, 7) + "/.5 " + rise(n, 12) + "/1.5 " + rise(n, 7) + "/.5").join(" ");
export const eighths = names => names.split(" ").map(n => n === "-" ? "-/.5" : n + "!/.5").join(" ");

export {
  pitchClasses, flatClasses, pianoClasses, naturalPitch, validVoices,
  spelled, pitch, repeat, rise, readLine, noteOrder, resolveOverlaps, makePhrase
};
