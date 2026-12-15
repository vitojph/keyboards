import { isBlack, makePhrase } from "./dsl.mjs";

function noteRange(notes){
  if(!notes?.length)return [48,72];
  const pitches=notes.map(n=>n.m);
  return [Math.min(...pitches),Math.max(69,...pitches)];
}
function computeKeyRange(rangeConfig,fullRange,phraseRange,viewportWidth){
  const [bottom,top]=viewportWidth>=740?fullRange:phraseRange;
  if(rangeConfig?.mode==='fixed'){
    const pad=rangeConfig.mobilePad??2;
    let low=viewportWidth<740?Math.min(rangeConfig.mobileMaxLow??48,bottom-pad):rangeConfig.low;
    let high=viewportWidth<740?top+pad:rangeConfig.high;
    if(isBlack(low))low--;
    if(isBlack(high))high++;
    return [Math.max(21,low),Math.min(108,high)];
  }
  let low=Math.min(rangeConfig?.maxLow??36,bottom);
  if(viewportWidth<580)while(low+1<bottom && low<(rangeConfig?.mobileMaxLow??48))low+=2;
  if(isBlack(low))low--;
  let high=top<=72?72:top<=79?79:top<=84?84:Math.max(88,top);
  if(isBlack(high))high++;
  if(viewportWidth<580){high=top+1;if(isBlack(high))high++;}
  return [Math.max(21,low),Math.min(108,high)];
}
function groupOffsets(beatGroups){
  const starts=[0];
  let sum=0;
  for(let i=0;i<beatGroups.length-1;i++){
    sum+=beatGroups[i];
    starts.push(sum);
  }
  return starts;
}
function formatCount(beat,meter){
  const count=(beat%meter)+1;
  return String(Math.round(count*100)/100);
}
function delayedEntryText(track,following,rollNotes,position,ahead,unitLabel='count'){
  const next=rollNotes.find(n=>n.end>position);
  if(!next||next.start<=position+ahead)return '';
  const inNext=next.start>=track.length;
  const ph=inNext?following:track;
  if(!ph)return '';
  const local=inNext?next.start-track.length:next.start;
  const measure=Math.floor(local/ph.meter);
  const bar=ph.numbers?.[measure]??measure+1;
  return `Right hand enters in bar ${bar} on ${unitLabel} ${formatCount(local,ph.meter)}`;
}

// Both the roll and audio use the same map between score positions and seconds.
function timeAt(ph,beat){
  if(!ph.times)return beat*60/ph.bpm;
  if(beat>=ph.length)return ph.times.at(-1);
  const i=Math.floor(beat);
  return ph.times[i]+(beat-i)*(ph.times[i+1]-ph.times[i]);
}
function beatAt(ph,s){
  if(s<=0)return 0;
  if(!ph.times)return s*ph.bpm/60;
  if(s>=ph.times.at(-1))return ph.length;
  const i=ph.times.findIndex(t=>t>s)-1;
  if(i<0)return 0;
  return i+(s-ph.times[i])/(ph.times[i+1]-ph.times[i]);
}
function groupStart(ph,beat){
  const count=beat%ph.meter;
  if(count===0)return true;
  if(!ph.beatGroups)return false;
  return groupOffsets(ph.beatGroups).includes(count);
}

// Each section can start at a new point in the recording. Within it, advance by
// the duration of each phrase. A division of 3 puts triplets on an integer grid.
function arrangement(bpm,division=1){
  const sections=[];
  let at=0;
  function section(name,start=at,tempo=bpm){
    at=start;
    bpm=tempo;
    sections.push({name,at,phrases:[]});
  }
  function play(title,tip,left,right,voice='solo'){
    const ph=makePhrase(title,at,bpm,tip,left,right,voice,4,division);
    sections.at(-1).phrases.push(ph);
    at+=timeAt(ph,ph.length);
  }
  return {sections,section,play};
}

export {
  noteRange, computeKeyRange, groupOffsets, formatCount,
  delayedEntryText, timeAt, beatAt, groupStart, arrangement
};
