const MIDI_STORAGE_KEY='keyboards.practice.v1';
const VALID_PRACTICE_RATES=[0.25,0.5,0.75,0.9,1,1.25];
function isValidPracticeRate(v){
  const n=Number(v);
  if(!Number.isFinite(n)||n<0.25||n>1.25)return false;
  return Math.abs(Math.round(n*20)/20-n)<1e-6;
}
const MIDI_BROWSER_MATRIX=[
  {browser:'Chrome (Desktop 43+, Android 43+)',support:'Native Web MIDI',notes:'Requires HTTPS or localhost (127.0.0.1).'},
  {browser:'Edge (Desktop 79+)',support:'Native Web MIDI',notes:'Requires HTTPS or localhost (127.0.0.1).'},
  {browser:'Firefox (Desktop 108+)',support:'Native Web MIDI',notes:'Requires HTTPS or localhost; not supported on Firefox for Android.'},
  {browser:'Safari (macOS & iOS/iPadOS)',support:'No native support',notes:'Use Chrome, Edge, or Firefox on desktop, or a CoreMIDI extension / Web MIDI browser on iOS.'}
];

function isMidiSecureContext(loc,explicitSecure){
  const proto=loc?.protocol||'';
  const host=(loc?.hostname||'').toLowerCase();
  if(proto==='https:')return true;
  if(proto==='http:'&&(host==='localhost'||host==='127.0.0.1'||host==='[::1]'||host==='::1'||host.endsWith('.localhost')))return true;
  if(proto==='file:')return false;
  return Boolean(explicitSecure);
}

function getMidiEnvironmentStatus(nav,loc,explicitSecure){
  const ua=String(nav?.userAgent||'');
  const secureContext=isMidiSecureContext(loc,explicitSecure);
  const hasApi=typeof nav?.requestMIDIAccess==='function';
  const isIOS=/iPad|iPhone|iPod/i.test(ua);
  const isSafari=/Safari/i.test(ua)&&!/Chrome|Chromium|Edg|Firefox|FxiOS|CriOS/i.test(ua);
  const isAndroidFirefox=/Android/i.test(ua)&&/Firefox/i.test(ua);
  const browser=isIOS?'iOS / iPadOS':isSafari?'Safari':isAndroidFirefox?'Firefox for Android':/Edg\//i.test(ua)?'Edge':/Firefox\//i.test(ua)?'Firefox':/Chrome\//i.test(ua)?'Chrome':'This browser';

  if(!secureContext){
    return {
      supported:false,
      secureContext:false,
      browser,
      reason:'insecure-context',
      guidance:'Web MIDI requires HTTPS or localhost (127.0.0.1). Run "npm run serve" locally or open this page over HTTPS.'
    };
  }
  if(!hasApi){
    if(isIOS||isSafari){
      return {
        supported:false,
        secureContext:true,
        browser,
        reason:'unsupported-safari',
        guidance:'Safari and iOS do not natively support the Web MIDI API. Use desktop Chrome (43+), Edge (79+), or Firefox (108+) over HTTPS or localhost, or use a CoreMIDI extension or Web MIDI browser on iOS.'
      };
    }
    if(isAndroidFirefox){
      return {
        supported:false,
        secureContext:true,
        browser,
        reason:'unsupported-mobile-firefox',
        guidance:'Firefox for Android does not support Web MIDI. Use Chrome on Android, or desktop Chrome, Edge, or Firefox (108+) over HTTPS or localhost.'
      };
    }
    return {
      supported:false,
      secureContext:true,
      browser,
      reason:'unsupported-browser',
      guidance:'This browser does not expose navigator.requestMIDIAccess(). Use desktop Chrome (43+), Edge (79+), Firefox (108+), or Chrome on Android over HTTPS or localhost.'
    };
  }
  return {
    supported:true,
    secureContext:true,
    browser,
    reason:'ok',
    guidance:'Web MIDI is ready in this browser. Connect a USB or Bluetooth MIDI keyboard and click Connect MIDI.'
  };
}

function parseMidiMessage(data){
  if(!data||typeof data.length!=='number'||data.length<1)return null;
  const status=Number(data[0])&0xff;
  const cmd=status&0xf0;
  const channel=status&0x0f;
  if(cmd===0x90||cmd===0x80){
    if(data.length<3)return null;
    const midi=Number(data[1])&0x7f;
    const velocity=Number(data[2])&0x7f;
    if(cmd===0x90&&velocity>0)return {type:'noteon',channel,midi,velocity};
    return {type:'noteoff',channel,midi,velocity:cmd===0x90?0:velocity};
  }
  if(cmd===0xb0){
    if(data.length<3)return null;
    const controller=Number(data[1])&0x7f;
    const value=Number(data[2])&0x7f;
    if(controller===64)return {type:'sustain',channel,controller:64,value,down:value>=64};
    if(controller===120||controller===123)return {type:'allnotesoff',channel,controller};
    return {type:'cc',channel,controller,value};
  }
  return null;
}

function createMidiInputState(){
  const pressed=new Set();
  const sustained=new Set();
  let sustainDown=false;
  let sustainValue=0;
  let lastEvent=null;

  return {
    pressed,
    sustained,
    get sustainDown(){return sustainDown;},
    get sustainValue(){return sustainValue;},
    get lastEvent(){return lastEvent;},
    handleMessage(data){
      const event=parseMidiMessage(data);
      if(!event)return {event:null,soundingChanged:false,sustainChanged:false,releasedByPedal:[]};
      lastEvent=event;
      let soundingChanged=false;
      let sustainChanged=false;
      const releasedByPedal=[];
      if(event.type==='noteon'){
        if(!pressed.has(event.midi))soundingChanged=true;
        pressed.add(event.midi);
        sustained.delete(event.midi);
      }else if(event.type==='noteoff'){
        if(pressed.delete(event.midi)){
          if(sustainDown)sustained.add(event.midi);
          else soundingChanged=true;
        }
      }else if(event.type==='sustain'){
        const prevDown=sustainDown;
        sustainChanged=prevDown!==event.down||sustainValue!==event.value;
        sustainValue=event.value;
        sustainDown=event.down;
        if(prevDown&&!sustainDown&&sustained.size){
          for(const m of sustained)releasedByPedal.push(m);
          sustained.clear();
          soundingChanged=true;
        }
      }else if(event.type==='allnotesoff'){
        if(pressed.size||sustained.size)soundingChanged=true;
        pressed.clear();
        sustained.clear();
      }
      return {event,soundingChanged,sustainChanged,releasedByPedal};
    },
    sounding(){
      const out=new Set(pressed);
      for(const m of sustained)out.add(m);
      return out;
    },
    reset(){
      pressed.clear();
      sustained.clear();
      sustainDown=false;
      sustainValue=0;
      lastEvent=null;
    }
  };
}

function createWaitController(){
  let enabled=false;
  let waiting=false;
  let targetStop=null;
  const required=new Set();
  const matched=new Set();
  const wrong=new Set();
  const completedStops=new Set();
  let mistakes=0;
  let satisfiedCount=0;

  function clearActive(){
    waiting=false;
    targetStop=null;
    required.clear();
    matched.clear();
    wrong.clear();
  }

  return {
    get enabled(){return enabled;},
    get waiting(){return waiting;},
    get targetStop(){return targetStop;},
    required,
    matched,
    wrong,
    completedStops,
    get mistakes(){return mistakes;},
    get satisfiedCount(){return satisfiedCount;},
    setEnabled(flag){
      enabled=Boolean(flag);
      if(!enabled)clearActive();
    },
    targetNotesAt(notes,stopTime){
      const out=new Set();
      for(const n of notes){
        if(Math.abs(n.start-stopTime)<1e-6)out.add(n.m);
      }
      return [...out].sort((a,b)=>a-b);
    },
    findPendingStop(stops,fromPos,toPos){
      for(const t of stops){
        if(t>=fromPos-1e-6&&t<=toPos+1e-6&&!completedStops.has(t))return t;
      }
      return null;
    },
    enterStop(stopTime,requiredMidis){
      clearActive();
      if(!enabled||!requiredMidis.length)return false;
      waiting=true;
      targetStop=stopTime;
      for(const m of requiredMidis)required.add(m);
      return true;
    },
    onNoteOn(midi){
      if(!enabled||!waiting)return {matched:false,wrong:false,completed:false,stop:null};
      if(required.has(midi)){
        matched.add(midi);
        wrong.delete(midi);
        if(matched.size>=required.size){
          const stop=targetStop;
          completedStops.add(stop);
          satisfiedCount++;
          clearActive();
          return {matched:true,wrong:false,completed:true,stop};
        }
        return {matched:true,wrong:false,completed:false,stop:targetStop};
      }
      wrong.add(midi);
      mistakes++;
      return {matched:false,wrong:true,completed:false,stop:targetStop};
    },
    onNoteOff(midi){
      wrong.delete(midi);
    },
    remaining(){
      return [...required].filter(m=>!matched.has(m)).sort((a,b)=>a-b);
    },
    resetPhrase(startPos=0,stops=[]){
      clearActive();
      completedStops.clear();
      mistakes=0;
      satisfiedCount=0;
      for(const t of stops){
        if(t<startPos-1e-6)completedStops.add(t);
      }
    }
  };
}

function createMidiManager({requestMIDIAccess,onMessage,onStateChange}={}){
  let access=null;
  let selectedInputId='';
  const attached=new Set();

  function listInputs(){
    if(!access?.inputs)return [];
    const list=[];
    for(const input of access.inputs.values()){
      if(input.state&&input.state!=='connected')continue;
      list.push({
        id:String(input.id||''),
        name:String(input.name||'MIDI input'),
        manufacturer:String(input.manufacturer||''),
        state:String(input.state||'connected')
      });
    }
    return list;
  }

  function detachAll(){
    for(const input of attached){
      try{input.onmidimessage=null;}catch{}
    }
    attached.clear();
  }

  function bindInputs(){
    detachAll();
    if(!access?.inputs)return listInputs();
    const inputs=listInputs();
    if(selectedInputId&&!inputs.some(i=>i.id===selectedInputId))selectedInputId='';
    for(const input of access.inputs.values()){
      if(input.state&&input.state!=='connected')continue;
      if(selectedInputId&&input.id!==selectedInputId)continue;
      input.onmidimessage=e=>{
        if(e?.data&&onMessage)onMessage(e.data,input);
      };
      attached.add(input);
    }
    return inputs;
  }

  function notify(){
    if(onStateChange)onStateChange({connected:Boolean(access),inputs:listInputs(),selectedInputId});
  }

  return {
    get connected(){return Boolean(access);},
    get selectedInputId(){return selectedInputId;},
    listInputs,
    async connect(preferredId=''){
      if(typeof requestMIDIAccess!=='function')throw Error('Web MIDI API is not available in this browser.');
      selectedInputId=String(preferredId||'');
      access=await requestMIDIAccess({sysex:false});
      access.onstatechange=()=>{bindInputs();notify();};
      const inputs=bindInputs();
      notify();
      return inputs;
    },
    selectInput(id=''){
      selectedInputId=String(id||'');
      const inputs=bindInputs();
      notify();
      return inputs;
    },
    disconnect(){
      detachAll();
      if(access){
        try{access.onstatechange=null;}catch{}
      }
      access=null;
      notify();
    }
  };
}

function createPracticeStore(storage=typeof localStorage!=='undefined'?localStorage:null,storageKey=MIDI_STORAGE_KEY){
  const defaults=()=>({
    version:1,
    lastPiece:'etude-16',
    chapter:0,
    part:0,
    rate:1,
    left:true,
    right:true,
    loop:false,
    metronome:false,
    waitMode:false,
    midiMonitor:true,
    midiInputId:'',
    countIn:false,
    tempoRamp:false,
    rampStep:0.05,
    rampTarget:1,
    showFingering:true,
    showChords:true,
    pedalSound:true,
    milestones:{}
  });

  function sanitizeMilestone(raw){
    if(!raw||typeof raw!=='object')return null;
    const completions=Math.max(0,Math.floor(Number(raw.completions)||0));
    const waitCompletions=Math.max(0,Math.floor(Number(raw.waitCompletions)||0));
    const bestRate=isValidPracticeRate(raw.bestRate)?Number(raw.bestRate):0;
    const lastPracticed=Math.max(0,Math.floor(Number(raw.lastPracticed)||0));
    if(!completions&&!waitCompletions)return null;
    return {completions,waitCompletions,bestRate,lastPracticed};
  }

  function load(){
    const base=defaults();
    if(!storage||typeof storage.getItem!=='function')return base;
    try{
      const raw=storage.getItem(storageKey);
      if(!raw)return base;
      const parsed=JSON.parse(raw);
      if(!parsed||typeof parsed!=='object')return base;
      if(typeof parsed.lastPiece==='string'&&parsed.lastPiece.trim())base.lastPiece=parsed.lastPiece.trim();
      if(Number.isInteger(parsed.chapter)&&parsed.chapter>=0)base.chapter=parsed.chapter;
      if(Number.isInteger(parsed.part)&&parsed.part>=0)base.part=parsed.part;
      if(isValidPracticeRate(parsed.rate))base.rate=Number(parsed.rate);
      if(typeof parsed.left==='boolean')base.left=parsed.left;
      if(typeof parsed.right==='boolean')base.right=parsed.right;
      if(!base.left&&!base.right)base.right=true;
      if(typeof parsed.loop==='boolean')base.loop=parsed.loop;
      if(typeof parsed.metronome==='boolean')base.metronome=parsed.metronome;
      if(typeof parsed.waitMode==='boolean')base.waitMode=parsed.waitMode;
      if(typeof parsed.midiMonitor==='boolean')base.midiMonitor=parsed.midiMonitor;
      if(typeof parsed.midiInputId==='string')base.midiInputId=parsed.midiInputId;
      if(typeof parsed.countIn==='boolean')base.countIn=parsed.countIn;
      if(typeof parsed.tempoRamp==='boolean')base.tempoRamp=parsed.tempoRamp;
      if(parsed.rampStep===0.05||parsed.rampStep===0.1)base.rampStep=parsed.rampStep;
      if(isValidPracticeRate(parsed.rampTarget))base.rampTarget=Number(parsed.rampTarget);
      if(typeof parsed.showFingering==='boolean')base.showFingering=parsed.showFingering;
      if(typeof parsed.showChords==='boolean')base.showChords=parsed.showChords;
      if(typeof parsed.pedalSound==='boolean')base.pedalSound=parsed.pedalSound;
      if(parsed.milestones&&typeof parsed.milestones==='object'){
        for(const [k,v] of Object.entries(parsed.milestones)){
          const clean=sanitizeMilestone(v);
          if(clean)base.milestones[k]=clean;
        }
      }
    }catch{}
    return base;
  }

  let state=load();
  let persistent=Boolean(storage&&typeof storage.setItem==='function');

  function persist(){
    if(!storage||typeof storage.setItem!=='function'){persistent=false;return false;}
    try{
      storage.setItem(storageKey,JSON.stringify(state));
      persistent=true;
      return true;
    }catch{
      persistent=false;
      return false;
    }
  }

  function milestoneKey(pieceId,chapter,part){
    return `${pieceId}:${chapter}:${part}`;
  }

  return {
    get persistent(){return persistent;},
    getState(){
      return {
        ...state,
        milestones:Object.fromEntries(Object.entries(state.milestones).map(([k,v])=>[k,{...v}]))
      };
    },
    save(patch={}){
      if(typeof patch.lastPiece==='string'&&patch.lastPiece.trim())state.lastPiece=patch.lastPiece.trim();
      if(Number.isInteger(patch.chapter)&&patch.chapter>=0)state.chapter=patch.chapter;
      if(Number.isInteger(patch.part)&&patch.part>=0)state.part=patch.part;
      if(isValidPracticeRate(patch.rate))state.rate=Number(patch.rate);
      if(typeof patch.left==='boolean')state.left=patch.left;
      if(typeof patch.right==='boolean')state.right=patch.right;
      if(!state.left&&!state.right)state.right=true;
      if(typeof patch.loop==='boolean')state.loop=patch.loop;
      if(typeof patch.metronome==='boolean')state.metronome=patch.metronome;
      if(typeof patch.waitMode==='boolean')state.waitMode=patch.waitMode;
      if(typeof patch.midiMonitor==='boolean')state.midiMonitor=patch.midiMonitor;
      if(typeof patch.midiInputId==='string')state.midiInputId=patch.midiInputId;
      if(typeof patch.countIn==='boolean')state.countIn=patch.countIn;
      if(typeof patch.tempoRamp==='boolean')state.tempoRamp=patch.tempoRamp;
      if(patch.rampStep===0.05||patch.rampStep===0.1)state.rampStep=patch.rampStep;
      if(isValidPracticeRate(patch.rampTarget))state.rampTarget=Number(patch.rampTarget);
      if(typeof patch.showFingering==='boolean')state.showFingering=patch.showFingering;
      if(typeof patch.showChords==='boolean')state.showChords=patch.showChords;
      if(typeof patch.pedalSound==='boolean')state.pedalSound=patch.pedalSound;
      persist();
      return this.getState();
    },
    milestoneKey,
    getMilestone(pieceId,chapter,part){
      const m=state.milestones[milestoneKey(pieceId,chapter,part)];
      return m?{...m}:null;
    },
    recordCompletion(pieceId,chapter,part,{rate=1,waitMode=false,timestamp=Date.now()}={}){
      const key=milestoneKey(pieceId,chapter,part);
      const prev=state.milestones[key]||{completions:0,waitCompletions:0,bestRate:0,lastPracticed:0};
      const cleanRate=isValidPracticeRate(rate)?Number(rate):1;
      const next={
        completions:prev.completions+1,
        waitCompletions:prev.waitCompletions+(waitMode?1:0),
        bestRate:Math.max(prev.bestRate,cleanRate),
        lastPracticed:timestamp
      };
      state.milestones[key]=next;
      persist();
      return {...next};
    },
    getPieceStats(pieceId){
      const prefix=pieceId+':';
      let practicedPhrases=0,totalCompletions=0,waitCompletions=0;
      for(const [k,v] of Object.entries(state.milestones)){
        if(!k.startsWith(prefix))continue;
        practicedPhrases++;
        totalCompletions+=v.completions;
        waitCompletions+=v.waitCompletions;
      }
      return {practicedPhrases,totalCompletions,waitCompletions};
    },
    clearMilestones(){
      state.milestones={};
      persist();
    }
  };
}

export {
  MIDI_STORAGE_KEY, VALID_PRACTICE_RATES, MIDI_BROWSER_MATRIX,
  isMidiSecureContext, getMidiEnvironmentStatus, parseMidiMessage,
  createMidiInputState, createWaitController, createMidiManager, createPracticeStore
};
