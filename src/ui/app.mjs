import { isBlack, pianoClasses, pitchClasses } from "../engine/dsl.mjs";
import { beatAt, computeKeyRange, groupOffsets, groupStart, noteRange, timeAt } from "../engine/timing.mjs";
import {
  buildLocalPiece, canExportPiece, createLocalScoreStore, exportPhraseToMidi,
  exportPieceToMidi, midiLabel, parseScoreFile
} from "../engine/score-io.mjs";
import {
  MIDI_BROWSER_MATRIX, createMidiInputState, createMidiManager, createPracticeStore,
  createWaitController, getMidiEnvironmentStatus
} from "../engine/midi-practice.mjs";
import { createAudioEngine } from "../engine/synth.mjs";
import { drawLandscapes, drawPianoRoll, drawRibbon } from "../engine/piano-roll.mjs";
import { pieces } from "../scores/index.mjs";

const $ = id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
function time(s){
  return `${Math.floor(s/60)}:${pad(Math.floor(s%60))}`;
}
const localStore=createLocalScoreStore();
const practiceStore=createPracticeStore();
const midiState=createMidiInputState();
const waitCtrl=createWaitController();
let midiMonitor=true;
let midiConnected=false;
let midiInputs=[];
const midiEnv=getMidiEnvironmentStatus(navigator,location,window.isSecureContext);
let restoringState=true;
let phraseStartedClean=false;
function savePracticeState(){
  if(restoringState||!piece)return;
  practiceStore.save({
    lastPiece:piece.id,
    chapter,
    part,
    rate,
    left:getPressed('left'),
    right:getPressed('right'),
    loop:getPressed('loop'),
    metronome:getPressed('metronome'),
    waitMode:waitCtrl.enabled,
    midiMonitor,
    midiInputId:midiManager.selectedInputId
  });
}
function renderPieceSelect(selectedId){
  const select=$('piece');
  select.replaceChildren();
  const builtins=Object.entries(pieces).filter(([,e])=>e.origin!=='local');
  const locals=Object.entries(pieces).filter(([,e])=>e.origin==='local');
  for(const [id,entry] of builtins){
    let group=select.lastElementChild;
    if(group?.label!==entry.artist){
      group=document.createElement('optgroup');
      group.label=entry.artist;
      select.append(group);
    }
    group.append(new Option(entry.english?entry.title+' / '+entry.english:entry.title,id));
  }
  if(locals.length){
    const localGroup=document.createElement('optgroup');
    localGroup.label='Local library';
    for(const [id,entry] of locals){
      localGroup.append(new Option(entry.title,id));
    }
    select.append(localGroup);
  }
  if(selectedId&&Object.hasOwn(pieces,selectedId))select.value=selectedId;
}
renderPieceSelect();
let piece,suite,fullRange;
const youtube=s=>piece.video?`https://www.youtube.com/watch?v=${piece.video}`+(s==null?'':`&t=${Math.floor(s)}s`):'';
function noteName(m){
  const played=track.notes.find(n=>n.m===m);
  if(played)return played.label;
  const names=piece.spellings==='sharps'?pitchClasses:pianoClasses;
  return spelled(names[m%12])+(Math.floor(m/12)-1);
}
const color=['#62ded4','#ff9655'];

const getPressed = id=>$(id).getAttribute('aria-pressed')==='true';
const toggle = id=>$(id).setAttribute('aria-pressed', !getPressed(id));
const enabled=h=>getPressed(h?'right':'left');
const setIcon=(id,name)=>$(id).querySelector('use').setAttribute('href','#'+name);
drawRibbon($("curves"));
const shapes=[[7,13,20,10,5,15,9],[5,11,16,7,20,14,7],[8,16,10,20,13,6,12],[6,13,9,16,21,14,7]];
function sectionButton(c,i){
  const b=document.createElement('button');
  b.innerHTML=`<svg viewBox="0 0 28 22" fill="currentColor" aria-hidden="true">${shapes[i%shapes.length].map((h,j)=>`<rect x="${j*4}" y="${11-h/2}" width="2.5" height="${h}" rx="1"/>`).join('')}</svg>${c.name}<time>${time(c.at)}</time>`;
  b.onclick=()=>choose(i,0);
  return b;
}
let chapter=0,part=0,track,position=0,playing=false,rate=1;
let clock,queued,frame;
const audio=createAudioEngine({
  getMuted:()=>getPressed("mute"),
  onUnavailable:()=>{$("message").textContent="Audio is unavailable in this browser. You can still follow the keyboard.";}
});
const now=()=>audio.now();
const unlock=()=>audio.unlock();
const silence=()=>audio.silence();
const duration=ph=>timeAt(ph,ph.length)/rate;
function schedulePhrase(ph,state,horizon){
  if(waitCtrl.enabled&&waitCtrl.waiting)return;
  const at=b=>state.anchor+timeAt(ph,b)/rate;
  while(state.cursor<ph.notes.length){
    const n=ph.notes[state.cursor],start=at(n.start);
    if(start>horizon)break;
    const onset=Math.max(start,now()),end=at(n.end);
    if(!waitCtrl.enabled&&enabled(n.hand)&&end>onset+.003)audio.playNote(n.m,n.hand,onset,end-onset,ph.voice,groupStart(ph,n.start),n.level,false);
    state.cursor++;
  }
  while(state.nextClick<ph.length && at(state.nextClick)<=horizon){
    const beat=state.nextClick++,t=at(beat);
    if(getPressed('metronome')&&t>=now()-.015)audio.playTick(Math.max(now(),t),beat%ph.meter===0,groupStart(ph,beat));
  }
}
function schedule(){
  if(!audio.hasBus())return;
  const horizon=now()+.105;
  schedulePhrase(track,clock,horizon);
  // Schedule across the boundary so a slow animation frame cannot delay the downbeat.
  const end=clock.anchor+duration(track);
  if(end<=horizon&&following){
    queued??={anchor:end,cursor:0,nextClick:0};
    schedulePhrase(following,queued,horizon);
  }
}
function startClock(){
  audio.resetBus();
  clock={anchor:now()-timeAt(track,position)/rate,cursor:0,nextClick:Math.ceil(position)};
  queued=null;
  schedule();
}
const roll=$('roll'),pen=roll.getContext('2d');
let width,height,unit,keys=[],lookup=new Map(),visibleNotes=[],stops=[],following,preview=[],rollNotes=[],lookahead;
const held=new Map();
function keyRange(){
  // Keep the keyboard steady on a wide screen. On a phone, fit the passage.
  return computeKeyRange(piece.keyRange,fullRange,noteRange(track.notes.concat(preview)),width);
}
function makeKeys(){
  const [low,high]=keyRange();
  const midis=Array.from({length:high-low+1},(_,i)=>low+i);
  const whiteCount=midis.filter(m=>!isBlack(m)).length;
  unit=width/whiteCount;
  let ix=0;
  lookup.clear();
  keys=midis.map(m=>{
    const dark=isBlack(m);
    const x=(ix+(dark?0:.5))*unit;
    const key=document.createElement('button');
    key.className=`key ${dark?'black':'white'}${m%12===0?' c':''}`;
    key.setAttribute('aria-label','Play '+noteName(m));
    key.title=noteName(m);
    const w=dark?unit*.62:unit-Math.min(1.4,unit*.05);
    key.style.left=(x-w/2)+'px';
    key.style.width=w+'px';
    if(piece.keyLabels==='scaled'){
      const size=Math.min(dark?11:12,(w-1)/(dark?1.85:1.45));
      key.style.fontSize=Math.max(7,size)+'px';
      if(size>=(dark?8:8.5)||m%12===0)key.textContent=noteName(m);
    }else key.textContent=dark&&unit<42?'':noteName(m);
    key.dataset.m=m;
    key.onclick=e=>{if(!e.detail)audition(m,'keyboard');};
    const data={m,key,dark,x,w,active:-1};
    lookup.set(m,data);
    if(!dark)ix++;
    return data;
  });
  $('keys').replaceChildren(...keys.map(k=>k.key));
}
function audition(m,id){
  if(held.get(id)===m)return;
  unlock();
  held.set(id,m);
  audio.playNote(m,m<57?0:1,now(),.53,track?.voice||piece.defaultVoice||'solo',false,1,true);
  handleWaitNoteOn(m);
  render();
  setTimeout(()=>{if(held.get(id)===m){held.delete(id);waitCtrl.onNoteOff(m);render();}},420);
}
function touch(e){
  const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.key');
  if(el)audition(+el.dataset.m,e.pointerId);
}
$('keys').onpointerdown=e=>{
  if(e.button!==0)return;
  e.preventDefault();$('keys').setPointerCapture(e.pointerId);touch(e);
};
$('keys').onpointermove=e=>{if($('keys').hasPointerCapture(e.pointerId))touch(e);};
$('keys').onlostpointercapture=e=>{held.delete(e.pointerId);render();};
function fit(){
  const ratio=Math.min(3,window.devicePixelRatio||1);
  width=roll.getBoundingClientRect().width;height=roll.clientHeight;
  if(!width||!height)return;
  roll.width=Math.round(width*ratio);roll.height=Math.round(height*ratio);
  pen.setTransform(ratio,0,0,ratio,0,0);
  makeKeys();render();
}
function draw(){
  drawPianoRoll(pen,{
    width,height,unit,keys,lookup,track,following,preview,rollNotes,visibleNotes,
    position,lookahead,rate,piece,leftHandEnabled:enabled(0),color,
    waitWaiting:waitCtrl.enabled&&waitCtrl.waiting,
    monoFont:getComputedStyle(document.documentElement).getPropertyValue("--mono")
  });
}
function render(){
  if(!track||!width)return;
  const active=visibleNotes.filter(n=>n.start<=position&&position<n.end).sort((a,b)=>a.m-b.m);
  const lastAttack=stops.findLast(t=>t<=position);
  const manual=[...held.values()];
  for(const k of keys){
    const n=active.find(n=>n.m===k.m);
    const state=manual.includes(k.m)?2:n?n.hand:-1;
    const sustained=!!n&&state!==2&&n.start<lastAttack;
    const midiLive=midiState.pressed.has(k.m);
    const midiSustained=!midiLive&&midiState.sustained.has(k.m);
    const midiWrong=waitCtrl.wrong.has(k.m);
    const waitTarget=waitCtrl.enabled&&waitCtrl.waiting&&waitCtrl.required.has(k.m)&&!waitCtrl.matched.has(k.m);
    if(k.held!==sustained){
      k.held=sustained;
      k.key.classList.toggle('held',sustained);
    }
    if(k.midiLive!==midiLive){k.midiLive=midiLive;k.key.classList.toggle('midi-live',midiLive);}
    if(k.midiSustained!==midiSustained){k.midiSustained=midiSustained;k.key.classList.toggle('midi-sustained',midiSustained);}
    if(k.midiWrong!==midiWrong){k.midiWrong=midiWrong;k.key.classList.toggle('midi-wrong',midiWrong);}
    if(k.waitTarget!==waitTarget){k.waitTarget=waitTarget;k.key.classList.toggle('wait-target',waitTarget);}
    if(k.active===state)continue;
    k.active=state;
    k.key.classList.toggle('active',state>=0);
    k.key.classList.toggle('manual',state===2);
    k.key.classList.toggle('left',state===0);
    k.key.classList.toggle('right',state===1);
    if(k.dark&&piece.keyLabels!=='scaled')k.key.textContent=(unit>=42||(state>=0||midiLive)&&unit>=32)?noteName(k.m):'';
  }
  $('keys').classList.toggle('sustain-down',midiState.sustainDown);
  for(const h of [0,1]){
    const value=enabled(h)?active.filter(n=>n.hand===h).map(n=>
      n.start<lastAttack?`<span class="held">${n.label}</span>`:n.label
    ).join(' ')||'—':'Off';
    const label=$(h?'rh':'lh');
    if(label.innerHTML!==value){label.innerHTML=value;$(h?'rs':'ls').innerHTML=value;}
  }
  const pos=Math.min(track.length-.001,position);
  const measure=Math.floor(pos/track.meter),count=Math.floor(pos%track.meter);
  const beat=pad(track.numbers?.[measure]??measure+1)+' · '+(1+count);
  if($('beat').textContent!==beat){
    $('beat').textContent=beat;
    if(!$('meter').hidden){
      $('meter').querySelectorAll('i').forEach((dot,i)=>dot.classList.toggle('current',i===count));
    }
    if(track.times)speedLabel();
  }
  const elapsed=time(timeAt(track,position));
  if($('elapsed').textContent!==elapsed)$('elapsed').textContent=elapsed;
  $('seek').value=position;
  $('seek').style.setProperty('--pos',position/track.length*100+'%');
  $('seek').setAttribute('aria-valuetext',`${elapsed}, bar ${beat.replace(' · ',', beat ')}`);
  draw();
}
function updatePlay(){
  setIcon('play',playing?'pause':'start');
  const label=playing?'Pause':'Play';
  $('play').title=label+' (Space)';
  $('play').setAttribute('aria-label',label);
}
function pause(){
  playing=false;
  cancelAnimationFrame(frame);silence();updatePlay();
}
function setVisible(){
  visibleNotes=track.notes.filter(n=>enabled(n.hand));
  stops=[...new Set(visibleNotes.map(n=>n.start))];
  following=getPressed('loop')?track:(suite[chapter].phrases[part+1]??suite[chapter+1]?.phrases[0]);
  if(track.times)lookahead=14;
  else if(track.notes.some(n=>n.end-n.start<.32))lookahead=4;
  else lookahead=track.bpm>120?6:5;
  preview=following?following.notes.filter(n=>n.start<lookahead):[];
  rollNotes=visibleNotes.concat(preview.filter(n=>enabled(n.hand)).map(n=>({
    ...n,start:n.start+track.length,end:n.end+track.length
  })));
}
function speedLabel(){
  const i=Math.min(track.length-1,Math.floor(position));
  const bpm=track.times?(60*(track.beatUnit??.5))/(track.times[i+1]-track.times[i]):track.bpm;
  $('rate').textContent=rate+'×';
  $('bpm').textContent=Math.round(bpm*rate)+' BPM';
}
function updateMilestoneBadge(){
  if(!piece)return;
  const el=$('milestoneBadge');
  const m=practiceStore.getMilestone(piece.id,chapter,part);
  if(!m){
    el.hidden=true;
    el.textContent='';
    return;
  }
  el.hidden=false;
  const best=m.bestRate?` · ${m.bestRate}×`:'';
  el.textContent=m.waitCompletions?`✓ Wait ${m.completions}×${best}`:`✓ ${m.completions}×${best}`;
  el.title=`Completed ${m.completions} ${m.completions===1?'time':'times'}${m.waitCompletions?` (${m.waitCompletions} in Wait Mode)`:''}`;
}
function updateWaitStatus(extra=''){
  const dot=$('midiDot');
  dot.classList.toggle('connected',midiConnected);
  dot.classList.toggle('waiting',waitCtrl.enabled&&waitCtrl.waiting);
  if(waitCtrl.enabled&&waitCtrl.waiting){
    const rem=waitCtrl.remaining().map(noteName).join(' ');
    $('message').textContent=extra||`Wait Mode: play ${rem}`;
  }else if(extra){
    $('message').textContent=extra;
  }else if($('message').textContent.startsWith('Wait Mode:')){
    $('message').textContent='';
  }
  updateMidiReadout();
}
function handleWaitNoteOn(midi){
  if(!waitCtrl.enabled||!waitCtrl.waiting)return;
  const res=waitCtrl.onNoteOn(midi);
  if(res.completed){
    const nextIdx=track.notes.findIndex(n=>n.start>position+1e-6);
    clock={
      anchor:now()-timeAt(track,position)/rate,
      cursor:nextIdx===-1?track.notes.length:nextIdx,
      nextClick:Math.ceil(position+1e-6)
    };
    queued=null;
    updateWaitStatus('');
  }else if(res.wrong){
    const rem=waitCtrl.remaining().map(noteName).join(' ');
    updateWaitStatus(`Wait Mode: play ${rem} (pressed ${noteName(midi)})`);
  }else if(res.matched){
    const rem=waitCtrl.remaining().map(noteName).join(' ');
    updateWaitStatus(`Wait Mode: play ${rem}`);
  }
}
function updateMidiReadout(){
  const badge=$('sustainBadge');
  const showPedal=midiConnected||midiState.sustainDown||midiState.sustainValue>0;
  badge.hidden=!showPedal;
  badge.classList.toggle('down',midiState.sustainDown);
  badge.textContent=midiState.sustainDown?'Pedal down':'Pedal';
  const live=[...midiState.pressed].sort((a,b)=>a-b).map(noteName);
  const sust=[...midiState.sustained].sort((a,b)=>a-b).map(noteName);
  $('midiLiveReadout').textContent=live.length?live.join(' '):(sust.length?`${sust.join(' ')} (held)`:'—');
  $('midiSustainReadout').textContent=`${midiState.sustainDown?'Down':'Up'} (${midiState.sustainValue})`;
  $('midiWaitReadout').textContent=waitCtrl.enabled?(waitCtrl.waiting?`Waiting: ${waitCtrl.remaining().map(noteName).join(' ')}`:'On'):'Off';
  if(piece){
    const stats=practiceStore.getPieceStats(piece.id);
    const totalPhrases=suite.reduce((n,s)=>n+s.phrases.length,0);
    $('midiProgressSummary').textContent=stats.practicedPhrases
      ?`${stats.practicedPhrases} / ${totalPhrases} phrases practiced in ${piece.title} (${stats.totalCompletions} runs${stats.waitCompletions?`, ${stats.waitCompletions} Wait Mode`:''}).`
      :`No phrases completed in ${piece.title} yet.`;
  }
}
function handleMidiData(data){
  const res=midiState.handleMessage(data);
  if(!res.event)return;
  if(res.event.type==='noteon'){
    if(midiMonitor&&!getPressed('mute')){
      unlock();
      if(audio.isReady()){
        const vel=Math.max(0.3,Math.min(1.1,(res.event.velocity||90)/100));
        const dur=midiState.sustainDown?1.4:0.55;
        audio.playNote(res.event.midi,res.event.midi<57?0:1,now(),dur,track?.voice||piece.defaultVoice||'piano',false,vel,true);
      }
    }
    handleWaitNoteOn(res.event.midi);
  }else if(res.event.type==='noteoff'){
    waitCtrl.onNoteOff(res.event.midi);
  }
  updateMidiReadout();
  render();
}
function updateMidiDialogUi(){
  const box=$('midiStatusBox');
  const connectBtn=$('midiConnectBtn');
  const disconnectBtn=$('midiDisconnectBtn');
  const sel=$('midiInputSelect');
  if(midiConnected){
    const names=midiInputs.map(i=>i.name).join(', ');
    box.className='midiStatusBox ok';
    box.textContent=midiInputs.length
      ?`Connected (${midiInputs.length} ${midiInputs.length===1?'input':'inputs'}): ${names}`
      :'MIDI connected. Plug in or power on a USB/Bluetooth MIDI keyboard to see it here.';
    connectBtn.hidden=true;
    disconnectBtn.hidden=false;
    sel.disabled=false;
    sel.replaceChildren(new Option('All connected MIDI inputs',''),...midiInputs.map(i=>new Option(i.name,i.id)));
    sel.value=midiManager.selectedInputId;
    $('midiBtnLabel').textContent=midiInputs.length?'MIDI':'MIDI (0)';
  }else{
    box.className=midiEnv.supported?'midiStatusBox':'midiStatusBox warn';
    box.textContent=midiEnv.guidance;
    connectBtn.hidden=false;
    connectBtn.disabled=!midiEnv.supported;
    disconnectBtn.hidden=true;
    sel.disabled=true;
    sel.replaceChildren(new Option('All connected MIDI inputs',''));
    $('midiBtnLabel').textContent='MIDI';
  }
  $('midiDot').classList.toggle('connected',midiConnected);
  $('midiDot').classList.toggle('waiting',waitCtrl.enabled&&waitCtrl.waiting);
  updateMidiReadout();
}
const midiManager=createMidiManager({
  requestMIDIAccess:typeof navigator.requestMIDIAccess==='function'?opts=>navigator.requestMIDIAccess(opts):null,
  onMessage:data=>handleMidiData(data),
  onStateChange:({connected,inputs})=>{
    midiConnected=connected;
    midiInputs=inputs;
    if(!connected)midiState.reset();
    updateMidiDialogUi();
    render();
  }
});
function renderMidiBrowserTable(){
  const tbody=$('midiBrowserRows');
  tbody.replaceChildren(...MIDI_BROWSER_MATRIX.map(row=>{
    const tr=document.createElement('tr');
    const b=document.createElement('td');b.textContent=row.browser;
    const s=document.createElement('td');s.textContent=row.support;
    const n=document.createElement('td');n.textContent=row.notes;
    tr.append(b,s,n);
    return tr;
  }));
}
renderMidiBrowserTable();
function loadTrack(i,j){
  chapter=i;part=j;
  const section=suite[i];
  track=section.phrases[j];
  position=0;
  phraseStartedClean=false;
  $('beat').textContent='';
  Array.from($('parts').children).forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
  $('phrases').replaceChildren(...section.phrases.map((ph,k)=>new Option(`${ph.range?'Bars '+ph.range:pad(k+1)}   ${ph.title}  ·  ${time(ph.at)}`,k)));
  $('phrases').value=String(j);
  $('title').textContent=track.title;
  $('index').textContent=track.range?'Bars '+track.range:`${pad(j+1)} / ${pad(section.phrases.length)}`;
  const hasVideo=Boolean(piece.video);
  $('watch').hidden=!hasVideo;
  if(hasVideo){
    $('watch').href=youtube(track.at);
    $('stamp').textContent='Listen at '+time(track.at);
  }
  $('tip').textContent=track.tip;
  $('duration').textContent=time(timeAt(track,track.length));
  $('seek').max=track.length;
  setVisible();
  waitCtrl.resetPhrase(0,stops);
  updateWaitStatus('');
  updateMilestoneBadge();
  savePracticeState();
  speedLabel();fit();
}
function choose(i,j){
  pause();loadTrack(i,j);
  if($('parts').contains(document.activeElement))document.activeElement.blur();
}
function adjacent(direction){
  const j=part+direction;
  if(j>=0&&j<suite[chapter].phrases.length){
    loadTrack(chapter,j);return true;
  }
  const i=chapter+direction;
  if(i<0||i>=suite.length)return false;
  loadTrack(i,direction>0?0:suite[i].phrases.length-1);return true;
}
function animate(){
  if(!playing)return;
  if(waitCtrl.enabled&&waitCtrl.waiting){
    clock.anchor=now()-timeAt(track,position)/rate;
    render();
    frame=requestAnimationFrame(animate);
    return;
  }
  const t=now();
  if(t>=clock.anchor+duration(track)){
    if(phraseStartedClean){
      practiceStore.recordCompletion(piece.id,chapter,part,{rate,waitMode:waitCtrl.enabled});
      updateMilestoneBadge();
      updateMidiReadout();
    }
    const anchor=clock.anchor+duration(track);
    if(getPressed('loop')){
      position=0;
      phraseStartedClean=true;
      waitCtrl.resetPhrase(0,stops);
    }else if(!adjacent(1)){
      pause();position=track.length;render();return;
    }else{
      phraseStartedClean=true;
    }
    clock=queued??{anchor,cursor:0,nextClick:0};
    queued=null;
  }
  const nextPos=beatAt(track,Math.max(0,(t-clock.anchor)*rate));
  if(waitCtrl.enabled){
    const pending=waitCtrl.findPendingStop(stops,position,nextPos);
    if(pending!=null){
      const req=waitCtrl.targetNotesAt(visibleNotes,pending);
      if(req.length){
        position=pending;
        silence();
        waitCtrl.enterStop(pending,req);
        updateWaitStatus();
        render();
        frame=requestAnimationFrame(animate);
        return;
      }
    }
  }
  position=nextPos;
  schedule();render();
  frame=requestAnimationFrame(animate);
}
function play(){
  if(playing){pause();return;}
  unlock();
  if(position>=track.length){
    position=0;
    waitCtrl.resetPhrase(0,stops);
  }
  if(position<=.01)phraseStartedClean=true;
  playing=true;
  updatePlay();startClock();
  if(waitCtrl.enabled){
    const pending=waitCtrl.findPendingStop(stops,position,position);
    if(pending!=null){
      const req=waitCtrl.targetNotesAt(visibleNotes,pending);
      if(req.length){
        silence();
        waitCtrl.enterStop(pending,req);
        updateWaitStatus();
      }
    }
  }
  animate();
}
function seek(beat){
  position=Math.max(0,Math.min(track.length,beat));
  phraseStartedClean=position<=.01;
  waitCtrl.resetPhrase(position,stops);
  updateWaitStatus('');
  if(playing)startClock();
  render();
}
function step(direction){
  pause();unlock();
  let dest=direction>0?stops.find(t=>t>position+.001):stops.findLast(t=>t<position-.001);
  if(dest==null){
    if(!getPressed('loop')&&!adjacent(direction))return;
    dest=direction>0?stops[0]:stops.at(-1);
  }
  seek(dest);
  if(audio.isReady()){
    audio.resetBus();
    for(const n of visibleNotes){
      if(n.start!==dest)continue;
      const remaining=(timeAt(track,n.end)-timeAt(track,dest))/rate;
      audio.playNote(n.m,n.hand,now(),Math.min(.72,remaining),track.voice,false,1,false);
    }
  }
}
$('play').onclick=play;
$('prev').onclick=()=>step(-1);
$('forward').onclick=()=>step(1);
$('loop').onclick=()=>{
  toggle('loop');setVisible();fit();
  if(playing&&queued)startClock();
  savePracticeState();
};
$('waitMode').onclick=()=>{
  toggle('waitMode');
  const on=getPressed('waitMode');
  waitCtrl.setEnabled(on);
  waitCtrl.resetPhrase(position,stops);
  if(on&&playing){
    silence();
    const pending=waitCtrl.findPendingStop(stops,position,position);
    if(pending!=null){
      const req=waitCtrl.targetNotesAt(visibleNotes,pending);
      if(req.length)waitCtrl.enterStop(pending,req);
    }
  }
  updateWaitStatus(on&&!waitCtrl.waiting?'Wait Mode on: press Play and play each highlighted note or chord.':'');
  savePracticeState();
  render();
};
$('metronome').onclick=()=>{toggle('metronome');savePracticeState();};
$('mute').onclick=()=>{
  toggle('mute');const muted=getPressed('mute');
  $('mute').title=muted?'Unmute':'Mute';
  setIcon('mute',muted?'muted':'speaker');
  audio.setMuted(muted);
};
$('speed').onchange=e=>{
  rate=Number(e.target.value);speedLabel();
  if(playing)startClock();
  savePracticeState();
  render();
  e.target.blur();
};
$('phrases').onchange=e=>{choose(chapter,Number(e.target.value));e.target.blur();};
$('seek').oninput=e=>seek(Number(e.target.value));
$('seek').onchange=e=>e.target.blur();
for(const h of [0,1]){
  const id=h?'right':'left';
  $(id).onclick=()=>{
    if(!enabled(1-h))toggle(h?'left':'right');
    toggle(id);setVisible();silence();
    waitCtrl.resetPhrase(position,stops);
    updateWaitStatus('');
    if(playing)startClock();
    savePracticeState();
    render();
  };
}
function closeOnBackdrop(dialog){
  dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
}
$('help').onclick=()=>{pause();$('guide').showModal();};
$('dismiss').onclick=()=>$('guide').close();
$('midiBtn').onclick=()=>{updateMidiDialogUi();$('midiDialog').showModal();};
$('closeMidi').onclick=()=>$('midiDialog').close();
$('midiConnectBtn').onclick=async()=>{
  try{
    await midiManager.connect(practiceStore.getState().midiInputId);
    savePracticeState();
  }catch(err){
    $('midiStatusBox').className='midiStatusBox warn';
    $('midiStatusBox').textContent=err?.message||'Could not access MIDI devices.';
  }
};
$('midiDisconnectBtn').onclick=()=>{
  midiManager.disconnect();
  savePracticeState();
};
$('midiInputSelect').onchange=e=>{
  midiManager.selectInput(e.target.value);
  savePracticeState();
};
$('midiMonitorToggle').onchange=e=>{
  midiMonitor=e.target.checked;
  savePracticeState();
};
$('resetProgressBtn').onclick=()=>{
  practiceStore.clearMilestones();
  updateMilestoneBadge();
  updateMidiReadout();
};
closeOnBackdrop($('guide'));
closeOnBackdrop($('themesDialog'));
closeOnBackdrop($('importDialog'));
closeOnBackdrop($('exportDialog'));
closeOnBackdrop($('midiDialog'));
document.querySelectorAll('a').forEach(a=>a.addEventListener('click',pause));
document.addEventListener('click',e=>{if(e.detail>0)e.target.closest('button')?.blur();});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||$('guide').open||$('themesDialog').open||$('importDialog').open||$('exportDialog').open||$('midiDialog').open||e.target.matches('select,input,textarea'))return;
  if(e.code==='Space'&&e.target.matches('button,a'))return;
  const actions={Space:play,ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),Home:()=>seek(0),KeyL:()=>$('loop').click(),KeyM:()=>$('metronome').click(),KeyW:()=>$('waitMode').click()};
  if(!actions[e.code])return;
  e.preventDefault();
  if(!e.repeat||e.code.startsWith('Arrow'))actions[e.code]();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function renderMeter(label,groups){
  const el=$('meter');
  const show=Boolean(label&&groups?.length);
  el.hidden=!show;
  if(!show){el.replaceChildren();return;}
  const total=groups.reduce((a,b)=>a+b,0);
  const starts=new Set(groupOffsets(groups));
  const grouped=groups.length>1?`${groups.slice(0,-1).join(', ')} and ${groups.at(-1)}`:String(groups[0]);
  el.setAttribute('aria-label',`${label}, grouped in ${grouped}`);
  el.title=`Group ${total} counts into ${groups.join(' + ')}`;
  const dots=document.createElement('span');
  dots.setAttribute('aria-hidden','true');
  for(let i=0;i<total;i++){
    const dot=document.createElement('i');
    if(starts.has(i))dot.classList.add('group-start');
    dots.append(dot);
  }
  el.replaceChildren(label+' ',dots);
}
function renderGuide(copy){
  const choose=$('guideChoose');
  const lead=document.createElement('strong');
  lead.textContent=copy.choose.lead;
  if(piece.video&&copy.choose.linkText){
    const link=document.createElement('a');
    link.href=youtube();
    link.target='_blank';
    link.rel='noopener';
    link.textContent=copy.choose.linkText;
    link.addEventListener('click',pause);
    choose.replaceChildren(lead,copy.choose.beforeLink,link,copy.choose.afterLink);
  }else{
    choose.replaceChildren(lead,copy.choose.beforeLink+(copy.choose.afterLink||''));
  }
  const meter=$('guideMeter');
  if(copy.meter){
    const meterLead=document.createElement('strong');
    meterLead.textContent=copy.meter.lead;
    meter.hidden=false;
    meter.replaceChildren(meterLead,copy.meter.body);
  }else{
    meter.hidden=true;
    meter.replaceChildren();
  }
  $('guideSustain').textContent=copy.sustain||'';
  $('guideSound').textContent=copy.sound;
}
function phraseGroup(section,i){
  const group=document.createElement('div');
  const header=document.createElement('h3');
  header.textContent=section.name;
  group.append(header);
  const picked=piece.phraseListMode==='highlights'?piece.highlights?.[i]:null;
  const list=picked?picked.map(title=>section.phrases.find(p=>p.title===title)).filter(Boolean):section.phrases;
  for(const ph of list){
    const j=section.phrases.indexOf(ph);
    const b=document.createElement('button');
    const stamp=document.createElement('time');
    stamp.textContent=time(ph.at);
    if(ph.range){
      const range=document.createElement('span');
      range.className='range';
      range.textContent=ph.range;
      b.append(range);
    }
    b.append(ph.title);
    const milestone=practiceStore.getMilestone(piece.id,i,j);
    if(milestone){
      const badge=document.createElement('span');
      badge.className='themeMilestone';
      badge.textContent=milestone.waitCompletions?'★':'✓';
      badge.title=`Practiced ${milestone.completions}× (best ${milestone.bestRate}×)`;
      b.append(badge);
    }
    b.append(stamp);
    b.setAttribute('aria-current',ph===track);
    b.onclick=()=>{$('themesDialog').close();choose(i,j);$('play').focus({preventScroll:true});$('play').blur();};
    group.append(b);
  }
  return group;
}
$('themes').onclick=()=>{
  pause();
  $('themeList').replaceChildren(...suite.map(phraseGroup));
  $('themesDialog').showModal();
  $('themeList').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
};
$('closeThemes').onclick=()=>$('themesDialog').close();
function loadPiece(savedPos){
  pause();
  const saved=practiceStore.getState();
  const hash=location.hash==='#souvenir-of-china'?'souvenir-de-chine':location.hash.slice(1);
  const id=Object.hasOwn(pieces,hash)?hash:(!hash&&Object.hasOwn(pieces,saved.lastPiece)?saved.lastPiece:'etude-16');
  piece=pieces[id];
  suite=piece.sections;
  fullRange=noteRange(suite.flatMap(section=>section.phrases.flatMap(ph=>ph.notes)));
  const glass=piece.theme==='glass';
  document.body.classList.toggle('glass',glass);
  if(!glass){
    if(!$('stripes').hasChildNodes())drawLandscapes({fieldLines:$("fieldLines"),stripes:$("stripes"),distant:$("distant"),mills:$("mills"),near:$("near")});
    $('artwork').setAttribute('href','#'+piece.artwork);
  }
  document.title=piece.title+' • Interactive keyboard';
  $('piece').value=id;
  $('artist').textContent=piece.artist;
  $('pieceTitle').textContent=piece.title;
  const hasVideo=Boolean(piece.video);
  $('recording').hidden=!hasVideo;
  $('recordingSep').hidden=!hasVideo;
  if(hasVideo){
    $('recording').href=youtube();
    $('recordingLabel').textContent=piece.sourceLabel;
  }
  const allowExport=canExportPiece(piece);
  $('exportBtn').disabled=!allowExport;
  $('exportBtn').title=allowExport
    ?'Export this local score or current phrase as a Standard MIDI File (.mid)'
    :'MIDI export is disabled for built-in copyrighted arrangements without verified rights.';
  $('footerNote').textContent=piece.footerText;
  $('themesTitle').textContent=$('themesLabel').textContent=piece.themesLabel;
  $('themeList').classList.toggle('arrangement',piece.phraseListMode==='arrangement');
  $('beatLabel').textContent=piece.beatLabel;
  renderMeter(piece.meterLabel,piece.beatGroups);
  renderGuide(piece.guideCopy);
  $('parts').style.setProperty('--sections',suite.length);
  $('parts').replaceChildren(...suite.map(sectionButton));
  $('themesDialog').close();
  $('guide').close();
  $('importDialog').close();
  $('exportDialog').close();
  $('midiDialog').close();
  held.clear();
  const useSaved=savedPos&&saved.lastPiece===id;
  const startCh=useSaved?Math.min(saved.chapter,suite.length-1):0;
  const startPt=useSaved?Math.min(saved.part,suite[startCh].phrases.length-1):0;
  loadTrack(startCh,startPt);
}
function downloadMidiBytes(bytes,filename){
  const safe=cleanText(filename,80).replace(/[^a-zA-Z0-9._ -]+/g,'-').replace(/\s+/g,'-')||'score';
  const name=safe.toLowerCase().endsWith('.mid')?safe:safe+'.mid';
  const blob=new Blob([bytes],{type:'audio/midi'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
let pendingImport=null;
let pendingFileName='';
function showImportError(msg){
  const el=$('importError');
  el.textContent=msg||'';
  el.hidden=!msg;
}
function renderTrackMapControls(){
  const mode=$('importHandMode').value;
  $('importSplitWrap').hidden=mode==='tracks';
  const wrap=$('importTrackMap');
  wrap.hidden=mode!=='tracks'||!pendingImport;
  if(wrap.hidden){wrap.replaceChildren();return;}
  wrap.replaceChildren();
  const splitMidi=Number($('importSplit').value)||60;
  for(const t of pendingImport.tracks){
    const row=document.createElement('div');
    row.className='trackRow';
    const label=document.createElement('span');
    label.textContent=`${t.name} (${t.noteCount} notes)`;
    const sel=document.createElement('select');
    sel.dataset.trackKey=t.key;
    sel.setAttribute('aria-label',`Hand for ${t.name}`);
    sel.append(new Option('Right hand','1'),new Option('Left hand','0'));
    const defaultLeft=(t.staff&&t.staff>=2)||/\b(left|lh|bass|lower|bottom)\b/i.test(t.name)||(!t.staff&&t.avgMidi<splitMidi);
    sel.value=defaultLeft?'0':'1';
    row.append(label,sel);
    wrap.append(row);
  }
}
function renderLocalLibrary(){
  const locals=Object.values(pieces).filter(p=>p.origin==='local');
  $('localLibrarySection').hidden=!locals.length;
  const list=$('localLibraryList');
  list.replaceChildren();
  for(const item of locals){
    const row=document.createElement('div');
    row.className='localItem';
    const meta=document.createElement('div');
    meta.className='localMeta';
    const title=document.createElement('strong');
    title.textContent=item.title;
    const sub=document.createElement('span');
    const phraseCount=item.sections.reduce((n,s)=>n+s.phrases.length,0);
    sub.textContent=`${item.artist} · ${phraseCount} phrases · ${item.handSummary||'Local'}`;
    meta.append(title,sub);
    const actions=document.createElement('div');
    actions.className='localActions';
    const openBtn=document.createElement('button');
    openBtn.type='button';openBtn.className='btnSecondary';openBtn.textContent='Open';
    openBtn.onclick=()=>{$('importDialog').close();location.hash=item.id;loadPiece();};
    const expBtn=document.createElement('button');
    expBtn.type='button';expBtn.className='btnSecondary';expBtn.textContent='Export .mid';
    expBtn.onclick=()=>{
      try{downloadMidiBytes(exportPieceToMidi(item),item.title);}
      catch(err){showImportError(err.message);}
    };
    const delBtn=document.createElement('button');
    delBtn.type='button';delBtn.className='btnDanger';delBtn.textContent='Delete';
    delBtn.onclick=async()=>{
      await localStore.remove(item.id);
      delete pieces[item.id];
      const wasCurrent=piece?.id===item.id;
      renderPieceSelect(wasCurrent?'etude-16':$('piece').value);
      renderLocalLibrary();
      if(wasCurrent){location.hash='etude-16';loadPiece();}
    };
    actions.append(openBtn,expBtn,delBtn);
    row.append(meta,actions);
    list.append(row);
  }
}
async function handleScoreFile(file){
  showImportError('');
  pendingImport=null;
  $('importOptions').hidden=true;
  if(!file)return;
  if(file.size>SCORE_IO_LIMITS.maxFileBytes){
    showImportError('File exceeds the 10 MB size limit.');
    return;
  }
  try{
    const buf=await file.arrayBuffer();
    const parsed=await parseScoreFile(buf,file.name);
    pendingImport=parsed;
    pendingFileName=file.name;
    const sig=parsed.timeSignatures[0];
    const bpm=Math.round(parsed.tempos[0]?.bpm||120);
    const fmt=parsed.format.toUpperCase();
    $('importSummary').textContent=`${fmt} · ${parsed.notes.length} notes · ${sig.numerator}/${sig.denominator} · ${bpm} BPM · ${parsed.tracks.length} ${parsed.tracks.length===1?'track':'tracks'}`;
    $('importName').value=parsed.title;
    $('importArtist').value=parsed.artist||'Local score';
    $('importHandMode').value='auto';
    $('importSplit').value='60';
    $('importBars').value='4';
    renderTrackMapControls();
    $('importOptions').hidden=false;
  }catch(err){
    showImportError(err?.message||'Could not read this score file.');
  }
}
$('importBtn').onclick=()=>{
  pause();
  showImportError('');
  renderLocalLibrary();
  $('importDialog').showModal();
};
$('closeImport').onclick=()=>$('importDialog').close();
$('scoreFile').onchange=e=>{handleScoreFile(e.target.files?.[0]);e.target.value='';};
$('importHandMode').onchange=renderTrackMapControls;
const dropZone=$('dropZone');
dropZone.ondragover=e=>{e.preventDefault();dropZone.classList.add('dragover');};
dropZone.ondragleave=()=>dropZone.classList.remove('dragover');
dropZone.ondrop=e=>{
  e.preventDefault();dropZone.classList.remove('dragover');
  handleScoreFile(e.dataTransfer?.files?.[0]);
};
$('importOptions').onsubmit=async e=>{
  e.preventDefault();
  if(!pendingImport)return;
  showImportError('');
  try{
    const handMode=$('importHandMode').value;
    const leftTracks=[],rightTracks=[];
    if(handMode==='tracks'){
      for(const sel of $('importTrackMap').querySelectorAll('select')){
        if(sel.value==='0')leftTracks.push(sel.dataset.trackKey);
        else rightTracks.push(sel.dataset.trackKey);
      }
    }
    const localPiece=buildLocalPiece(pendingImport,{
      title:$('importName').value,
      artist:$('importArtist').value,
      barsPerPhrase:Number($('importBars').value)||4,
      handMode,
      splitMidi:Number($('importSplit').value)||60,
      leftTracks,
      rightTracks,
      sourceFile:pendingFileName
    });
    await localStore.save(localPiece);
    pieces[localPiece.id]=localPiece;
    renderPieceSelect(localPiece.id);
    renderLocalLibrary();
    pendingImport=null;
    $('importOptions').hidden=true;
    $('importDialog').close();
    location.hash=localPiece.id;
    loadPiece();
    $('message').textContent=localStore.persistent
      ?`Imported "${localPiece.title}" locally in this browser (never uploaded).`
      :`Imported "${localPiece.title}" for this session (IndexedDB unavailable).`;
  }catch(err){
    showImportError(err?.message||'Could not save imported score.');
  }
};
$('exportBtn').onclick=()=>{
  if(!canExportPiece(piece))return;
  pause();
  const phraseCount=suite.reduce((n,s)=>n+s.phrases.length,0);
  $('exportDesc').textContent=`Export "${piece.title}" as a Standard MIDI File (.mid) with separate Right Hand and Left Hand tracks.`;
  $('exportPhraseMeta').textContent=track.title;
  $('exportPieceMeta').textContent=`${phraseCount} ${phraseCount===1?'phrase':'phrases'}`;
  $('exportDialog').showModal();
};
$('closeExport').onclick=()=>$('exportDialog').close();
$('exportPhraseBtn').onclick=()=>{
  try{
    downloadMidiBytes(exportPhraseToMidi(piece,track),`${piece.title}-${track.title}`);
    $('exportDialog').close();
    $('message').textContent=`Exported "${track.title}" as .mid.`;
  }catch(err){$('message').textContent=err.message;}
};
$('exportPieceBtn').onclick=()=>{
  try{
    downloadMidiBytes(exportPieceToMidi(piece),piece.title);
    $('exportDialog').close();
    $('message').textContent=`Exported "${piece.title}" as .mid.`;
  }catch(err){$('message').textContent=err.message;}
};
function applySavedPreferences(){
  const saved=practiceStore.getState();
  rate=saved.rate;
  $('speed').value=String(saved.rate).replace(/^0\./,'.');
  $('left').setAttribute('aria-pressed',saved.left);
  $('right').setAttribute('aria-pressed',saved.right);
  $('loop').setAttribute('aria-pressed',saved.loop);
  $('metronome').setAttribute('aria-pressed',saved.metronome);
  $('waitMode').setAttribute('aria-pressed',saved.waitMode);
  waitCtrl.setEnabled(saved.waitMode);
  midiMonitor=saved.midiMonitor;
  $('midiMonitorToggle').checked=saved.midiMonitor;
  updateMidiDialogUi();
}
$('piece').onchange=e=>{location.hash=e.target.value;e.target.blur();};
window.addEventListener('hashchange',()=>loadPiece(false));
applySavedPreferences();
loadPiece(true);
restoringState=false;
localStore.list().then(saved=>{
  if(!saved.length)return;
  for(const item of saved)pieces[item.id]=item;
  const hash=location.hash.slice(1);
  const last=practiceStore.getState().lastPiece;
  const targetId=Object.hasOwn(pieces,hash)?hash:(!hash&&Object.hasOwn(pieces,last)?last:$('piece').value);
  renderPieceSelect(targetId);
  if(Object.hasOwn(pieces,targetId)&&piece?.id!==targetId)loadPiece(!hash);
}).catch(()=>{});
new ResizeObserver(fit).observe(roll);

