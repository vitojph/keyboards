import { naturalPitch, noteOrder, pianoClasses, pitchClasses, resolveOverlaps, spelled } from "./dsl.mjs";

// Zero-upload client-side MIDI (.mid) and MusicXML (.musicxml/.mxl) import,
// hand mapping, bar-based phrase chunking, IndexedDB storage, and authorized MIDI export.
const SCORE_IO_LIMITS={
  maxFileBytes:10*1024*1024,
  maxXmlBytes:20*1024*1024,
  maxZipEntries:256,
  maxCompressionRatio:100,
  maxTracks:64,
  maxNotes:100000,
  maxXmlDepth:64,
  maxXmlNodes:500000,
  minMidi:21,
  maxMidi:108
};
const DEFAULT_BEAT_GROUPS={
  '5/8':[3,2],
  '6/8':[3,3],
  '7/8':[3,2,2],
  '9/8':[3,3,3],
  '12/8':[3,3,3,3]
};
function cleanText(value,maxLen=120){
  return String(value??'').replace(/[\x00-\x1f\x7f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,maxLen);
}
function fileStem(filename){
  const base=String(filename||'').replace(/^.*[\\/]/,'').replace(/\.[^.]+$/,'');
  return cleanText(base.replace(/[_-]+/g,' '),80)||'Imported score';
}
function midiLabel(m,preferSharps=false){
  const names=preferSharps?pitchClasses:pianoClasses;
  return spelled(names[((m%12)+12)%12])+(Math.floor(m/12)-1);
}
function slugifyId(text){
  const slug=cleanText(text,48).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'score';
  return 'local-'+slug+'-'+Math.random().toString(36).slice(2,8);
}
function toUint8Array(input){
  if(input instanceof Uint8Array)return input;
  if(input instanceof ArrayBuffer)return new Uint8Array(input);
  if(ArrayBuffer.isView(input))return new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
  throw Error('Expected binary input.');
}
function decodeUtf8(bytes){
  const text=new TextDecoder('utf-8',{fatal:false}).decode(bytes);
  return text.charCodeAt(0)===0xFEFF?text.slice(1):text;
}
function readAscii(bytes,offset,len){
  let out='';
  for(let i=0;i<len;i++)out+=String.fromCharCode(bytes[offset+i]);
  return out;
}
function readU16BE(b,o){return (b[o]<<8)|b[o+1];}
function readU32BE(b,o){return ((b[o]<<24)>>>0)|(b[o+1]<<16)|(b[o+2]<<8)|b[o+3];}
function readU16LE(b,o){return b[o]|(b[o+1]<<8);}
function readU32LE(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|((b[o+3]<<24)>>>0))>>>0;}
function readVlq(bytes,pos,limit){
  let val=0;
  for(let i=0;i<4;i++){
    if(pos>=limit)throw Error('Unexpected end of MIDI data.');
    const byte=bytes[pos++];
    val=(val<<7)|(byte&0x7f);
    if((byte&0x80)===0)return [val,pos];
  }
  throw Error('Invalid MIDI variable-length value.');
}
function writeVlq(val){
  let n=Math.max(0,Math.floor(val));
  const out=[n&0x7f];
  n>>>=7;
  while(n>0){
    out.push((n&0x7f)|0x80);
    n>>>=7;
  }
  return out.reverse();
}
function parseMidi(input,filename=''){
  const bytes=toUint8Array(input);
  if(bytes.byteLength<14)throw Error('File is too small to be a Standard MIDI File.');
  if(bytes.byteLength>SCORE_IO_LIMITS.maxFileBytes)throw Error('MIDI file exceeds the 10 MB size limit.');
  if(readAscii(bytes,0,4)!=='MThd')throw Error('Invalid MIDI header (expected MThd).');
  const headerLen=readU32BE(bytes,4);
  if(headerLen<6||8+headerLen>bytes.byteLength)throw Error('Corrupt MIDI header length.');
  const format=readU16BE(bytes,8);
  if(format!==0&&format!==1)throw Error('Unsupported MIDI format '+format+' (formats 0 and 1 are supported).');
  const numTracks=readU16BE(bytes,10);
  if(numTracks<1||numTracks>SCORE_IO_LIMITS.maxTracks)throw Error('Unsupported MIDI track count: '+numTracks+'.');
  const division=readU16BE(bytes,12);
  if(division===0||(division&0x8000))throw Error('Unsupported MIDI timing division (SMPTE timecode is not supported).');
  const ticksPerQuarter=division;

  let offset=8+headerLen;
  const tempos=[];
  const timeSignatures=[];
  let keySignature={fifths:0,mode:'major'};
  const rawNotes=[];
  const trackNames=[];
  let firstTrackName='';

  for(let tIndex=0;tIndex<numTracks&&offset+8<=bytes.byteLength;tIndex++){
    const chunkId=readAscii(bytes,offset,4);
    const chunkLen=readU32BE(bytes,offset+4);
    offset+=8;
    if(offset+chunkLen>bytes.byteLength)throw Error('Truncated MIDI track chunk.');
    const end=offset+chunkLen;
    if(chunkId!=='MTrk'){offset=end;tIndex--;continue;}

    let pos=offset,tick=0,runningStatus=0,trackName='';
    const active=new Map();
    while(pos<end){
      let delta;
      [delta,pos]=readVlq(bytes,pos,end);
      tick+=delta;
      if(pos>=end)break;
      let status=bytes[pos];
      if(status&0x80){
        pos++;
        if(status<0xf0)runningStatus=status;
        else runningStatus=0;
      }else{
        if(!runningStatus)throw Error('Invalid MIDI running status.');
        status=runningStatus;
      }

      if(status===0xff){
        if(pos>=end)throw Error('Truncated MIDI meta event.');
        const metaType=bytes[pos++];
        let len;
        [len,pos]=readVlq(bytes,pos,end);
        if(pos+len>end)throw Error('Truncated MIDI meta payload.');
        if(metaType===0x03&&!trackName){
          trackName=cleanText(decodeUtf8(bytes.subarray(pos,pos+len)),80);
          if(!firstTrackName&&trackName)firstTrackName=trackName;
        }else if(metaType===0x51&&len===3){
          const us=(bytes[pos]<<16)|(bytes[pos+1]<<8)|bytes[pos+2];
          if(us>0){
            const bpm=Math.max(20,Math.min(360,60000000/us));
            tempos.push({beat:tick/ticksPerQuarter,bpm});
          }
        }else if(metaType===0x58&&len>=2){
          const numerator=Math.max(1,Math.min(32,bytes[pos]));
          const denominator=Math.pow(2,Math.min(6,bytes[pos+1]));
          timeSignatures.push({beat:tick/ticksPerQuarter,numerator,denominator});
        }else if(metaType===0x59&&len>=2){
          const sf=bytes[pos]>127?bytes[pos]-256:bytes[pos];
          keySignature={fifths:sf,mode:bytes[pos+1]===1?'minor':'major'};
        }
        pos+=len;
        if(metaType===0x2f)break;
        continue;
      }
      if(status===0xf0||status===0xf7){
        let len;
        [len,pos]=readVlq(bytes,pos,end);
        if(pos+len>end)throw Error('Truncated MIDI SysEx event.');
        pos+=len;
        continue;
      }
      const cmd=status&0xf0,ch=status&0x0f;
      const dataLen=(cmd===0xc0||cmd===0xd0)?1:2;
      if(pos+dataLen>end)throw Error('Truncated MIDI channel event.');
      const d1=bytes[pos++];
      const d2=dataLen===2?bytes[pos++]:0;

      if(cmd===0x90&&d2>0){
        const key=ch+':'+d1;
        const list=active.get(key)||[];
        list.push({startTick:tick,velocity:d2});
        active.set(key,list);
      }else if(cmd===0x80||(cmd===0x90&&d2===0)){
        const key=ch+':'+d1;
        const list=active.get(key);
        if(list?.length){
          const open=list.shift();
          if(tick>open.startTick&&rawNotes.length<SCORE_IO_LIMITS.maxNotes){
            rawNotes.push({
              m:d1,
              start:open.startTick/ticksPerQuarter,
              end:tick/ticksPerQuarter,
              velocity:open.velocity,
              channel:ch,
              trackKey:'t'+tIndex,
              trackName:trackName||`Track ${tIndex+1}`,
              staff:null
            });
          }
        }
      }
    }
    // Close any unclosed notes at track end.
    for(const [key,list] of active){
      const [chStr,midiStr]=key.split(':');
      for(const open of list){
        const endTick=Math.max(tick,open.startTick+Math.round(ticksPerQuarter/2));
        if(rawNotes.length<SCORE_IO_LIMITS.maxNotes){
          rawNotes.push({
            m:Number(midiStr),
            start:open.startTick/ticksPerQuarter,
            end:endTick/ticksPerQuarter,
            velocity:open.velocity,
            channel:Number(chStr),
            trackKey:'t'+tIndex,
            trackName:trackName||`Track ${tIndex+1}`,
            staff:null
          });
        }
      }
    }
    trackNames[tIndex]=trackName||`Track ${tIndex+1}`;
    offset=end;
  }

  // Drop GM percussion channel 9 when melodic notes exist.
  const melodic=rawNotes.filter(n=>n.channel!==9);
  const kept=(melodic.length?melodic:rawNotes).filter(n=>n.m>=SCORE_IO_LIMITS.minMidi&&n.m<=SCORE_IO_LIMITS.maxMidi);
  if(!kept.length)throw Error('No playable piano notes (A0–C8) were found in this MIDI file.');

  const preferSharps=keySignature.fifths>0;
  const notes=kept.map(n=>({
    m:n.m,
    start:n.start,
    end:n.end,
    velocity:n.velocity,
    trackKey:n.trackKey,
    staff:null,
    label:midiLabel(n.m,preferSharps)
  })).sort(noteOrder);

  return finalizeParsedScore({
    format:'midi',
    title:firstTrackName||fileStem(filename),
    artist:'',
    ticksPerQuarter,
    tempos,
    timeSignatures,
    keySignature,
    trackNames:new Map(trackNames.map((name,i)=>['t'+i,name])),
    notes
  });
}

function finalizeParsedScore({format,title,artist,ticksPerQuarter,tempos,timeSignatures,keySignature,trackNames,notes}){
  const sortedTempos=(tempos.length?tempos:[{beat:0,bpm:120}]).slice().sort((a,b)=>a.beat-b.beat);
  if(sortedTempos[0].beat>0)sortedTempos.unshift({beat:0,bpm:sortedTempos[0].bpm});
  const sortedSigs=(timeSignatures.length?timeSignatures:[{beat:0,numerator:4,denominator:4}]).slice().sort((a,b)=>a.beat-b.beat);
  if(sortedSigs[0].beat>0)sortedSigs.unshift({beat:0,numerator:sortedSigs[0].numerator,denominator:sortedSigs[0].denominator});

  const trackStats=new Map();
  for(const n of notes){
    let st=trackStats.get(n.trackKey);
    if(!st){
      st={key:n.trackKey,name:trackNames.get(n.trackKey)||n.trackKey,staff:n.staff,noteCount:0,sumMidi:0,minMidi:128,maxMidi:0};
      trackStats.set(n.trackKey,st);
    }
    st.noteCount++;
    st.sumMidi+=n.m;
    if(n.m<st.minMidi)st.minMidi=n.m;
    if(n.m>st.maxMidi)st.maxMidi=n.m;
  }
  const tracks=Array.from(trackStats.values(),st=>({
    key:st.key,
    name:st.name,
    staff:st.staff,
    noteCount:st.noteCount,
    avgMidi:st.sumMidi/st.noteCount,
    minMidi:st.minMidi,
    maxMidi:st.maxMidi
  }));
  return {
    format,
    title:cleanText(title,80)||'Imported score',
    artist:cleanText(artist,80),
    ticksPerQuarter:ticksPerQuarter||480,
    tempos:sortedTempos,
    timeSignatures:sortedSigs,
    keySignature:keySignature||{fifths:0,mode:'major'},
    tracks,
    notes
  };
}

// Safe, zero-dependency XML parser that blocks DOCTYPE internal subsets and ENTITY expansion.
function decodeXmlEntities(str){
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);/g,(_,ent)=>{
    if(ent==='lt')return '<';
    if(ent==='gt')return '>';
    if(ent==='amp')return '&';
    if(ent==='quot')return '"';
    if(ent==='apos')return "'";
    const code=ent[1]==='x'||ent[1]==='X'?parseInt(ent.slice(2),16):parseInt(ent.slice(1),10);
    return Number.isFinite(code)&&code>=0&&code<=0x10ffff?String.fromCodePoint(code):'';
  });
}
function parseXmlSafe(xmlText){
  if(typeof xmlText!=='string')throw Error('Expected XML text.');
  if(xmlText.length>SCORE_IO_LIMITS.maxXmlBytes)throw Error('MusicXML file exceeds the 20 MB size limit.');
  if(/<!\s*ENTITY\b/i.test(xmlText))throw Error('Blocked untrusted XML entity declaration.');
  if(/<!\s*DOCTYPE\b[^>]*\[/i.test(xmlText))throw Error('Blocked untrusted XML DOCTYPE internal subset.');

  const len=xmlText.length;
  let pos=0,nodeCount=0;
  const root={tag:'#root',attrs:{},children:[],text:''};
  const stack=[root];

  while(pos<len){
    const lt=xmlText.indexOf('<',pos);
    if(lt===-1){
      const tail=xmlText.slice(pos);
      if(tail.trim())stack[stack.length-1].text+=decodeXmlEntities(tail);
      break;
    }
    if(lt>pos){
      const chunk=xmlText.slice(pos,lt);
      if(chunk.trim())stack[stack.length-1].text+=decodeXmlEntities(chunk);
    }
    if(xmlText.startsWith('<!--',lt)){
      const end=xmlText.indexOf('-->',lt+4);
      if(end===-1)throw Error('Unterminated XML comment.');
      pos=end+3;continue;
    }
    if(xmlText.startsWith('<![CDATA[',lt)){
      const end=xmlText.indexOf(']]>',lt+9);
      if(end===-1)throw Error('Unterminated XML CDATA section.');
      stack[stack.length-1].text+=xmlText.slice(lt+9,end);
      pos=end+3;continue;
    }
    if(xmlText.startsWith('<?',lt)){
      const end=xmlText.indexOf('?>',lt+2);
      if(end===-1)throw Error('Unterminated XML processing instruction.');
      pos=end+2;continue;
    }
    if(xmlText.startsWith('<!',lt)){
      const end=xmlText.indexOf('>',lt+2);
      if(end===-1)throw Error('Unterminated XML declaration.');
      pos=end+1;continue;
    }
    if(xmlText[lt+1]==='/'){
      const gt=xmlText.indexOf('>',lt+2);
      if(gt===-1)throw Error('Unterminated XML closing tag.');
      const closeTag=xmlText.slice(lt+2,gt).trim();
      if(stack.length<=1||stack[stack.length-1].tag!==closeTag){
        throw Error('Mismatched XML closing tag: </'+closeTag+'>.');
      }
      stack.pop();
      pos=gt+1;continue;
    }
    // Opening or self-closing tag
    let i=lt+1;
    while(i<len&&!/[\s/>]/.test(xmlText[i]))i++;
    const tag=xmlText.slice(lt+1,i);
    if(!tag)throw Error('Malformed XML tag.');
    const attrs={};
    let selfClose=false;
    while(i<len){
      while(i<len&&/\s/.test(xmlText[i]))i++;
      if(xmlText[i]==='/'){
        if(xmlText[i+1]!=='>')throw Error('Malformed XML self-closing tag.');
        selfClose=true;i+=2;break;
      }
      if(xmlText[i]==='>'){i++;break;}
      const nameStart=i;
      while(i<len&&!/[\s=/>]/.test(xmlText[i]))i++;
      const attrName=xmlText.slice(nameStart,i);
      while(i<len&&/\s/.test(xmlText[i]))i++;
      if(xmlText[i]!=='='){attrs[attrName]='';continue;}
      i++;
      while(i<len&&/\s/.test(xmlText[i]))i++;
      const quote=xmlText[i];
      if(quote!=='"'&&quote!=="'")throw Error('Unquoted XML attribute value.');
      i++;
      const valStart=i;
      const valEnd=xmlText.indexOf(quote,valStart);
      if(valEnd===-1)throw Error('Unterminated XML attribute value.');
      attrs[attrName]=decodeXmlEntities(xmlText.slice(valStart,valEnd));
      i=valEnd+1;
    }
    nodeCount++;
    if(nodeCount>SCORE_IO_LIMITS.maxXmlNodes)throw Error('XML exceeds maximum node limit.');
    const node={tag,attrs,children:[],text:''};
    stack[stack.length-1].children.push(node);
    if(!selfClose){
      if(stack.length>=SCORE_IO_LIMITS.maxXmlDepth)throw Error('XML nesting exceeds maximum depth.');
      stack.push(node);
    }
    pos=i;
  }
  if(stack.length!==1)throw Error('Unclosed XML tag: <'+stack[stack.length-1].tag+'>.');
  if(!root.children.length)throw Error('XML document has no root element.');
  return root.children[0];
}
function xmlChild(node,tag){return node?.children.find(c=>c.tag===tag)||null;}
function xmlChildren(node,tag){return node?node.children.filter(c=>c.tag===tag):[];}
function xmlText(node,tag){return (tag?xmlChild(node,tag):node)?.text?.trim()||'';}

function isSafeZipPath(name){
  if(!name||name.includes('\0')||name.startsWith('/')||name.startsWith('\\')||/^[a-zA-Z]:/.test(name))return false;
  const parts=name.replace(/\\/g,'/').split('/');
  return parts.every(p=>p!=='..'&&p!=='.');
}
async function inflateRawBounded(compressed,maxBytes){
  if(typeof DecompressionStream!=='function')throw Error('Compressed .mxl files require DecompressionStream support in this browser.');
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader=stream.getReader();
  const chunks=[];
  let total=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>maxBytes)throw Error('Decompressed .mxl entry exceeds the 20 MB safety limit.');
      chunks.push(value);
    }
  }finally{
    reader.releaseLock();
  }
  const out=new Uint8Array(total);
  let off=0;
  for(const c of chunks){out.set(c,off);off+=c.byteLength;}
  return out;
}
async function extractMxlXml(input){
  const bytes=toUint8Array(input);
  if(bytes.byteLength<22)throw Error('File is too small to be a valid .mxl archive.');
  if(bytes.byteLength>SCORE_IO_LIMITS.maxFileBytes)throw Error('.mxl archive exceeds the 10 MB size limit.');
  // Locate End of Central Directory (0x06054b50).
  const minPos=Math.max(0,bytes.byteLength-65557);
  let eocd=-1;
  for(let i=bytes.byteLength-22;i>=minPos;i--){
    if(readU32LE(bytes,i)===0x06054b50){eocd=i;break;}
  }
  if(eocd===-1)throw Error('Invalid .mxl archive: missing ZIP central directory.');
  const entryCount=readU16LE(bytes,eocd+10);
  if(entryCount<1||entryCount>SCORE_IO_LIMITS.maxZipEntries)throw Error('Unsupported .mxl entry count: '+entryCount+'.');
  const cdSize=readU32LE(bytes,eocd+12);
  const cdOffset=readU32LE(bytes,eocd+16);
  if(cdOffset+cdSize>bytes.byteLength)throw Error('Corrupt .mxl central directory bounds.');

  const entries=new Map();
  let pos=cdOffset;
  for(let i=0;i<entryCount;i++){
    if(pos+46>cdOffset+cdSize||readU32LE(bytes,pos)!==0x02014b50)throw Error('Corrupt .mxl central directory entry.');
    const method=readU16LE(bytes,pos+10);
    const compSize=readU32LE(bytes,pos+20);
    const uncompSize=readU32LE(bytes,pos+24);
    const nameLen=readU16LE(bytes,pos+28);
    const extraLen=readU16LE(bytes,pos+30);
    const commentLen=readU16LE(bytes,pos+32);
    const localHeaderOff=readU32LE(bytes,pos+42);
    if(pos+46+nameLen>bytes.byteLength)throw Error('Truncated .mxl entry name.');
    const name=decodeUtf8(bytes.subarray(pos+46,pos+46+nameLen)).replace(/\\/g,'/');
    pos+=46+nameLen+extraLen+commentLen;
    if(!isSafeZipPath(name))throw Error('Blocked unsafe archive path: '+cleanText(name,60));
    if(uncompSize>SCORE_IO_LIMITS.maxXmlBytes)throw Error('Archive entry exceeds the 20 MB size limit.');
    if(compSize>0&&uncompSize/compSize>SCORE_IO_LIMITS.maxCompressionRatio){
      throw Error('Blocked suspiciously high compression ratio in .mxl archive.');
    }
    if(compSize===0&&uncompSize>0)throw Error('Corrupt .mxl entry size.');
    entries.set(name,{name,method,compSize,uncompSize,localHeaderOff});
  }

  async function readEntry(entry){
    const lh=entry.localHeaderOff;
    if(lh+30>bytes.byteLength||readU32LE(bytes,lh)!==0x04034b50)throw Error('Corrupt .mxl local file header.');
    const nameLen=readU16LE(bytes,lh+26);
    const extraLen=readU16LE(bytes,lh+28);
    const dataStart=lh+30+nameLen+extraLen;
    if(dataStart+entry.compSize>bytes.byteLength)throw Error('Truncated .mxl compressed payload.');
    const slice=bytes.subarray(dataStart,dataStart+entry.compSize);
    if(entry.method===0)return slice;
    if(entry.method===8)return inflateRawBounded(slice,SCORE_IO_LIMITS.maxXmlBytes);
    throw Error('Unsupported ZIP compression method '+entry.method+' in .mxl archive.');
  }

  let rootPath='';
  const containerEntry=entries.get('META-INF/container.xml');
  if(containerEntry){
    const containerXml=decodeUtf8(await readEntry(containerEntry));
    const doc=parseXmlSafe(containerXml);
    const rootfiles=xmlChild(doc,'rootfiles');
    const rootfile=xmlChild(rootfiles,'rootfile');
    rootPath=(rootfile?.attrs['full-path']||'').replace(/\\/g,'/');
    if(rootPath&&!isSafeZipPath(rootPath))throw Error('Blocked unsafe MusicXML rootfile path.');
  }
  const target=rootPath?entries.get(rootPath):Array.from(entries.values()).find(e=>
    !e.name.startsWith('META-INF/')&&/\.(musicxml|xml)$/i.test(e.name)
  );
  if(!target)throw Error('Could not locate a MusicXML score inside this .mxl archive.');
  return decodeUtf8(await readEntry(target));
}

const BEAT_UNIT_QUARTERS={whole:4,half:2,quarter:1,eighth:0.5,'16th':0.25,'32nd':0.125};
function parseMusicXml(xmlSource,filename=''){
  const root=parseXmlSafe(xmlSource);
  if(root.tag!=='score-partwise'){
    throw Error('Unsupported MusicXML root <'+root.tag+'> (score-partwise is supported).');
  }
  const workTitle=xmlText(xmlChild(root,'work'),'work-title')||xmlText(root,'movement-title');
  const ident=xmlChild(root,'identification');
  const creatorNode=ident?xmlChildren(ident,'creator').find(c=>c.attrs.type==='composer')||xmlChild(ident,'creator'):null;
  const artist=creatorNode?.text?.trim()||'';

  const partList=xmlChild(root,'part-list');
  const partMeta=new Map();
  for(const sp of xmlChildren(partList,'score-part')){
    partMeta.set(sp.attrs.id||'',cleanText(xmlText(sp,'part-name')||sp.attrs.id||'Part',60));
  }

  const parts=xmlChildren(root,'part');
  if(!parts.length)throw Error('No <part> elements found in MusicXML score.');
  if(parts.length>SCORE_IO_LIMITS.maxTracks)throw Error('MusicXML score exceeds maximum part count.');

  const tempos=[];
  const timeSignatures=[];
  let keySignature={fifths:0,mode:'major'};
  const trackNames=new Map();
  const rawNotes=[];

  parts.forEach((part,partIdx)=>{
    const partId=part.attrs.id||('P'+(partIdx+1));
    const partName=partMeta.get(partId)||`Part ${partIdx+1}`;
    let divisions=1;
    let measureStart=0;
    let curNum=4,curDen=4;
    let stavesCount=1;
    const activeTies=new Map();

    for(const measure of xmlChildren(part,'measure')){
      let cursor=measureStart;
      let lastNoteStart=measureStart;
      let maxCursor=measureStart;

      for(const child of measure.children){
        if(child.tag==='attributes'){
          const divVal=Number(xmlText(child,'divisions'));
          if(divVal>0)divisions=divVal;
          const stVal=Number(xmlText(child,'staves'));
          if(stVal>0)stavesCount=Math.max(stavesCount,stVal);
          const timeNode=xmlChild(child,'time');
          if(timeNode){
            const num=Number(xmlText(timeNode,'beats'));
            const den=Number(xmlText(timeNode,'beat-type'));
            if(num>0&&den>0){
              curNum=num;curDen=den;
              if(partIdx===0)timeSignatures.push({beat:measureStart,numerator:num,denominator:den});
            }
          }
          const keyNode=xmlChild(child,'key');
          if(keyNode&&partIdx===0){
            const fifths=Number(xmlText(keyNode,'fifths'));
            if(Number.isFinite(fifths)){
              keySignature={fifths,mode:xmlText(keyNode,'mode')||'major'};
            }
          }
        }else if(child.tag==='sound'){
          const tempo=Number(child.attrs.tempo);
          if(tempo>0&&partIdx===0)tempos.push({beat:cursor,bpm:Math.max(20,Math.min(360,tempo))});
        }else if(child.tag==='direction'){
          const soundNode=xmlChild(child,'sound');
          let tempo=soundNode?Number(soundNode.attrs.tempo):0;
          if(!tempo){
            const dt=xmlChild(child,'direction-type');
            const met=xmlChild(dt,'metronome');
            if(met){
              const perMin=Number(xmlText(met,'per-minute'));
              const unit=BEAT_UNIT_QUARTERS[xmlText(met,'beat-unit')]||1;
              if(perMin>0)tempo=perMin*unit;
            }
          }
          if(tempo>0&&partIdx===0)tempos.push({beat:cursor,bpm:Math.max(20,Math.min(360,tempo))});
        }else if(child.tag==='backup'){
          const dur=Number(xmlText(child,'duration'))||0;
          cursor=Math.max(measureStart,cursor-dur/divisions);
        }else if(child.tag==='forward'){
          const dur=Number(xmlText(child,'duration'))||0;
          cursor+=dur/divisions;
          if(cursor>maxCursor)maxCursor=cursor;
        }else if(child.tag==='note'){
          if(xmlChild(child,'grace'))continue;
          const dur=Number(xmlText(child,'duration'))||0;
          const durBeats=dur/divisions;
          const isChord=Boolean(xmlChild(child,'chord'));
          const start=isChord?lastNoteStart:cursor;
          const end=start+durBeats;
          if(!isChord){
            lastNoteStart=start;
            cursor=end;
            if(cursor>maxCursor)maxCursor=cursor;
          }
          if(xmlChild(child,'rest'))continue;
          const pitchNode=xmlChild(child,'pitch');
          if(!pitchNode)continue;
          const step=xmlText(pitchNode,'step').toUpperCase();
          const alter=Number(xmlText(pitchNode,'alter')||0);
          const octave=Number(xmlText(pitchNode,'octave'));
          if(!(step in naturalPitch)||!Number.isFinite(octave))continue;
          const m=12*(octave+1)+naturalPitch[step]+Math.round(alter);
          if(m<SCORE_IO_LIMITS.minMidi||m>SCORE_IO_LIMITS.maxMidi)continue;
          const staff=Math.max(1,Number(xmlText(child,'staff')||1));
          const voice=xmlText(child,'voice')||'1';
          const ties=xmlChildren(child,'tie').map(t=>t.attrs.type);
          const tieStop=ties.includes('stop');
          const tieStart=ties.includes('start');
          const tieKey=`${partIdx}:${staff}:${voice}:${m}`;
          const acc=alter>0?'#':alter<0?'b':'';
          const label=spelled(step+acc)+octave;
          const trackKey=stavesCount>1||staff>1?`p${partIdx}:s${staff}`:`p${partIdx}`;
          if(!trackNames.has(trackKey)){
            trackNames.set(trackKey,stavesCount>1||staff>1?`${partName} · Staff ${staff}`:partName);
          }

          if(tieStop&&activeTies.has(tieKey)){
            const existing=activeTies.get(tieKey);
            existing.end=Math.max(existing.end,end);
            if(!tieStart)activeTies.delete(tieKey);
          }else if(durBeats>0&&rawNotes.length<SCORE_IO_LIMITS.maxNotes){
            const noteObj={m,start,end,velocity:88,trackKey,staff:stavesCount>1||staff>1?staff:null,label};
            rawNotes.push(noteObj);
            if(tieStart)activeTies.set(tieKey,noteObj);
          }
        }
      }
      const expectedBarLen=curNum*(4/curDen);
      measureStart=Math.max(maxCursor,measureStart+expectedBarLen);
    }
  });

  if(!rawNotes.length)throw Error('No playable piano notes (A0–C8) were found in this MusicXML file.');
  rawNotes.sort(noteOrder);
  return finalizeParsedScore({
    format:'musicxml',
    title:workTitle||fileStem(filename),
    artist,
    ticksPerQuarter:480,
    tempos,
    timeSignatures,
    keySignature,
    trackNames,
    notes:rawNotes
  });
}

async function parseScoreFile(fileOrBytes,filename=''){
  const lower=String(filename||'').toLowerCase();
  if(lower.endsWith('.mid')||lower.endsWith('.midi')){
    return parseMidi(fileOrBytes,filename);
  }
  if(lower.endsWith('.mxl')){
    const xml=await extractMxlXml(fileOrBytes);
    const parsed=parseMusicXml(xml,filename);
    parsed.format='mxl';
    return parsed;
  }
  if(lower.endsWith('.musicxml')||lower.endsWith('.xml')){
    const text=typeof fileOrBytes==='string'?fileOrBytes:decodeUtf8(toUint8Array(fileOrBytes));
    return parseMusicXml(text,filename);
  }
  // Sniff magic bytes when extension is omitted.
  const bytes=typeof fileOrBytes==='string'?null:toUint8Array(fileOrBytes);
  if(bytes&&bytes.byteLength>=4){
    const magic=readAscii(bytes,0,4);
    if(magic==='MThd')return parseMidi(bytes,filename);
    if(bytes[0]===0x50&&bytes[1]===0x4b)return parseScoreFile(bytes,(filename||'score')+'.mxl');
  }
  const text=typeof fileOrBytes==='string'?fileOrBytes:decodeUtf8(bytes);
  if(text.trimStart().startsWith('<'))return parseMusicXml(text,filename);
  throw Error('Unsupported file format. Choose a .mid, .musicxml, .xml, or .mxl score.');
}

function mapNotesToHands(parsed,options={}){
  const mode=options.mode||'auto';
  const splitMidi=Number.isFinite(options.splitMidi)?options.splitMidi:60;
  const splitName=midiLabel(splitMidi,false);

  if(mode==='split'){
    return {
      summary:`Split at ${splitName}`,
      notes:parsed.notes.map(n=>({...n,hand:n.m<splitMidi?0:1}))
    };
  }
  if(mode==='tracks'){
    const leftSet=new Set(options.leftTracks||[]);
    const rightSet=new Set(options.rightTracks||[]);
    return {
      summary:'Custom track assignment',
      notes:parsed.notes.map(n=>{
        const hand=leftSet.has(n.trackKey)?0:rightSet.has(n.trackKey)?1:(n.m<splitMidi?0:1);
        return {...n,hand};
      })
    };
  }
  // Auto mode: 1) explicit MusicXML staves, 2) multi-track hints/register, 3) split-point fallback.
  const hasStaves=parsed.tracks.some(t=>t.staff===1)&&parsed.tracks.some(t=>t.staff>=2);
  if(hasStaves){
    return {
      summary:'Staff 1 → Right hand, Staff 2 → Left hand',
      notes:parsed.notes.map(n=>({...n,hand:n.staff>=2?0:1}))
    };
  }
  if(parsed.tracks.length>=2){
    const assign=new Map();
    const unassigned=[];
    for(const t of parsed.tracks){
      if(/\b(left|lh|bass|lower|bottom)\b/i.test(t.name))assign.set(t.key,0);
      else if(/\b(right|rh|treble|melody|upper|top|lead)\b/i.test(t.name))assign.set(t.key,1);
      else unassigned.push(t);
    }
    if(unassigned.length){
      unassigned.sort((a,b)=>a.avgMidi-b.avgMidi);
      if(parsed.tracks.length===2&&unassigned.length===2){
        assign.set(unassigned[0].key,0);
        assign.set(unassigned[1].key,1);
      }else{
        for(const t of unassigned)assign.set(t.key,t.avgMidi<splitMidi?0:1);
      }
    }
    return {
      summary:`${parsed.tracks.length} tracks mapped by hand/register`,
      notes:parsed.notes.map(n=>({...n,hand:assign.get(n.trackKey)??(n.m<splitMidi?0:1)}))
    };
  }
  return {
    summary:`Single track split at ${splitName}`,
    notes:parsed.notes.map(n=>({...n,hand:n.m<splitMidi?0:1}))
  };
}

function tempoAtQuarter(tempos,q){
  let bpm=tempos[0]?.bpm||120;
  for(const ev of tempos){
    if(ev.beat<=q+1e-9)bpm=ev.bpm;
    else break;
  }
  return bpm;
}
function quarterTimeSeconds(tempos,targetQ){
  let sec=0,prevQ=0,bpm=tempos[0]?.bpm||120;
  for(const ev of tempos){
    if(ev.beat>=targetQ)break;
    if(ev.beat>prevQ){
      sec+=(ev.beat-prevQ)*(60/bpm);
      prevQ=ev.beat;
    }
    bpm=ev.bpm;
  }
  if(targetQ>prevQ)sec+=(targetQ-prevQ)*(60/bpm);
  return sec;
}

function buildLocalPiece(parsed,options={}){
  const barsPerPhrase=Math.max(1,Math.min(32,Math.round(Number(options.barsPerPhrase)||4)));
  const mapped=mapNotesToHands(parsed,{
    mode:options.handMode||'auto',
    splitMidi:options.splitMidi??60,
    leftTracks:options.leftTracks,
    rightTracks:options.rightTracks
  });
  const sig=parsed.timeSignatures[0]||{numerator:4,denominator:4};
  const sigKey=`${sig.numerator}/${sig.denominator}`;
  const isCompoundEighth=sig.denominator===8&&sig.numerator>=5;
  const beatUnit=isCompoundEighth?0.5:(4/sig.denominator);
  const meter=sig.numerator;
  const beatGroups=DEFAULT_BEAT_GROUPS[sigKey]||null;
  const meterLabel=beatGroups?sigKey:null;
  const barQuarters=meter*beatUnit;

  const lastQuarter=mapped.notes.reduce((m,n)=>Math.max(m,n.end),barQuarters);
  const totalBars=Math.max(1,Math.ceil((lastQuarter-1e-6)/barQuarters));
  const allPhrases=[];

  for(let barIdx=0;barIdx<totalBars;barIdx+=barsPerPhrase){
    const barCount=Math.min(barsPerPhrase,totalBars-barIdx);
    const startQ=barIdx*barQuarters;
    const endQ=(barIdx+barCount)*barQuarters;
    const length=barCount*meter;
    const numbers=Array.from({length:barCount},(_,k)=>barIdx+k+1);
    const range=barCount>1?`${numbers[0]}–${numbers.at(-1)}`:String(numbers[0]);
    const phNotes=[];
    for(const n of mapped.notes){
      if(n.end<=startQ+1e-6||n.start>=endQ-1e-6)continue;
      const s=Math.max(0,(n.start-startQ)/beatUnit);
      const e=Math.min(length,(n.end-startQ)/beatUnit);
      if(e-s<=1e-4)continue;
      phNotes.push({
        hand:n.hand,
        m:n.m,
        label:n.label,
        start:Math.round(s*10000)/10000,
        end:Math.round(e*10000)/10000,
        level:Math.max(.35,Math.min(1.15,(n.velocity||88)/96))
      });
    }
    const resolved=resolveOverlaps(phNotes);
    const baseSec=quarterTimeSeconds(parsed.tempos,startQ);
    const startBpm=tempoAtQuarter(parsed.tempos,startQ);
    const hasTempoChange=parsed.tempos.some(ev=>ev.beat>startQ&&ev.beat<endQ);
    const ph={
      title:`Phrase ${allPhrases.length+1}`,
      range,
      numbers,
      at:Math.round(baseSec*100)/100,
      bpm:Math.round(startBpm*100)/100,
      beatUnit,
      tip:`Imported bars ${range} (${sigKey}, ${mapped.summary}).`,
      notes:resolved,
      voice:'piano',
      meter,
      beatGroups,
      length
    };
    if(hasTempoChange||beatUnit!==1){
      const times=[];
      for(let b=0;b<=length;b++){
        times.push(quarterTimeSeconds(parsed.tempos,startQ+b*beatUnit)-baseSec);
      }
      ph.times=times;
    }
    allPhrases.push(ph);
  }

  // Group phrases into up to 4 sections for clean navigation.
  const sectionCount=allPhrases.length<=4?1:Math.min(4,Math.ceil(allPhrases.length/4));
  const perSection=Math.ceil(allPhrases.length/sectionCount);
  const sections=[];
  for(let s=0;s<allPhrases.length;s+=perSection){
    const slice=allPhrases.slice(s,s+perSection);
    const firstBar=slice[0].numbers[0];
    const lastBar=slice.at(-1).numbers.at(-1);
    sections.push({
      name:sectionCount===1?'Full score':`Bars ${firstBar}–${lastBar}`,
      at:slice[0].at,
      phrases:slice
    });
  }

  const title=cleanText(options.title||parsed.title,80)||'Imported score';
  const artist=cleanText(options.artist||parsed.artist||'Local score',80);
  return {
    id:options.id||slugifyId(title),
    origin:'local',
    exportable:true,
    importedAt:Date.now(),
    sourceFile:cleanText(options.sourceFile||'',120),
    format:parsed.format,
    handSummary:mapped.summary,
    artist,
    title,
    video:null,
    sections,
    theme:'glass',
    artwork:'ribbon',
    defaultVoice:'piano',
    spellings:parsed.keySignature?.fifths>0?'sharps':'piano',
    meterLabel,
    beatGroups,
    beatLabel:isCompoundEighth?'Bar · Count':'Bar · Beat',
    countUnit:isCompoundEighth?'count':'beat',
    sourceLabel:'Local file (private)',
    footerText:'Imported locally in your browser · Stored in IndexedDB · Never uploaded',
    phraseListMode:'list',
    themesLabel:'All phrases',
    highlights:null,
    delayedEntryHint:false,
    keyRange:{mode:'adaptive',maxLow:36,mobileMaxLow:48},
    keyLabels:'scaled',
    guideCopy:{
      choose:{
        lead:'Choose a phrase.',
        beforeLink:' This score was imported locally in your browser and saved only in ',
        linkText:'',
        afterLink:'IndexedDB on this device. Nothing is uploaded.'
      },
      meter:beatGroups?{lead:`Count ${meterLabel}.`,body:` Grouped in ${beatGroups.join(' + ')}.`}:null,
      sustain:'',
      sound:'The browser synthesizes the piano from your local score. You can export this local arrangement back to MIDI at any time.'
    }
  };
}

function canExportPiece(targetPiece){
  return Boolean(targetPiece&&targetPiece.exportable===true);
}
function assertExportable(targetPiece){
  if(!canExportPiece(targetPiece)){
    throw Error('MIDI export is disabled for built-in copyrighted arrangements without verified rights.');
  }
}
function encodeTextBytes(str){
  return Array.from(new TextEncoder().encode(cleanText(str,120)));
}
function buildMidiTrack(events){
  events.sort((a,b)=>a.tick-b.tick||a.order-b.order);
  const body=[];
  let prevTick=0;
  for(const ev of events){
    const delta=Math.max(0,ev.tick-prevTick);
    prevTick=ev.tick;
    body.push(...writeVlq(delta),...ev.bytes);
  }
  body.push(0x00,0xff,0x2f,0x00);
  const len=body.length;
  return [
    0x4d,0x54,0x72,0x6b,
    (len>>>24)&0xff,(len>>>16)&0xff,(len>>>8)&0xff,len&0xff,
    ...body
  ];
}
function parseMeterDenominator(pieceMeta,ph){
  if(pieceMeta?.meterLabel&&pieceMeta.meterLabel.includes('/')){
    const parts=pieceMeta.meterLabel.split('/');
    const den=Number(parts[1]);
    if(den>0&&(den&(den-1))===0)return den;
  }
  if(ph.beatUnit===0.5)return 8;
  return 4;
}
function encodePhrasesToMidi(targetPiece,phraseList,titleOverride){
  assertExportable(targetPiece);
  const ppqn=480;
  const metaEvents=[{tick:0,order:0,bytes:[0xff,0x03,...writeVlq(encodeTextBytes(titleOverride||targetPiece.title).length),...encodeTextBytes(titleOverride||targetPiece.title)]}];
  const rhEvents=[
    {tick:0,order:0,bytes:[0xff,0x03,10,...encodeTextBytes('Right Hand')]},
    {tick:0,order:1,bytes:[0xc0,0x00]}
  ];
  const lhEvents=[
    {tick:0,order:0,bytes:[0xff,0x03,9,...encodeTextBytes('Left Hand')]},
    {tick:0,order:1,bytes:[0xc1,0x00]}
  ];

  let offsetTicks=0;
  let lastTempoUs=-1;
  let lastSig='';
  for(const ph of phraseList){
    const beatUnit=ph.beatUnit??(ph.times?0.5:1);
    const den=parseMeterDenominator(targetPiece,ph);
    const dd=Math.round(Math.log2(den));
    const sigKey=`${ph.meter}/${den}`;
    if(sigKey!==lastSig){
      metaEvents.push({tick:offsetTicks,order:2,bytes:[0xff,0x58,0x04,ph.meter&0xff,dd&0xff,24,8]});
      lastSig=sigKey;
    }
    if(ph.times&&ph.times.length>=2){
      for(let b=0;b<ph.length;b++){
        const dt=ph.times[b+1]-ph.times[b];
        if(dt>0){
          const us=Math.max(100000,Math.min(5000000,Math.round((dt/beatUnit)*1e6)));
          if(Math.abs(us-lastTempoUs)>500){
            metaEvents.push({tick:offsetTicks+Math.round(b*beatUnit*ppqn),order:3,bytes:[0xff,0x51,0x03,(us>>16)&0xff,(us>>8)&0xff,us&0xff]});
            lastTempoUs=us;
          }
        }
      }
    }else{
      const us=Math.max(100000,Math.min(5000000,Math.round(60000000/(ph.bpm||120))));
      if(us!==lastTempoUs){
        metaEvents.push({tick:offsetTicks,order:3,bytes:[0xff,0x51,0x03,(us>>16)&0xff,(us>>8)&0xff,us&0xff]});
        lastTempoUs=us;
      }
    }

    for(const n of ph.notes){
      const startTick=offsetTicks+Math.round(n.start*beatUnit*ppqn);
      const endTick=Math.max(startTick+1,offsetTicks+Math.round(n.end*beatUnit*ppqn));
      const vel=Math.max(1,Math.min(127,Math.round((n.level??0.85)*96)));
      const ch=n.hand===0?1:0;
      const target=n.hand===0?lhEvents:rhEvents;
      target.push({tick:startTick,order:20,bytes:[0x90|ch,n.m&0x7f,vel]});
      target.push({tick:endTick,order:10,bytes:[0x80|ch,n.m&0x7f,0]});
    }
    offsetTicks+=Math.round(ph.length*beatUnit*ppqn);
  }

  const header=[
    0x4d,0x54,0x68,0x64,0x00,0x00,0x00,0x06,
    0x00,0x01,0x00,0x03,(ppqn>>8)&0xff,ppqn&0xff
  ];
  return new Uint8Array([
    ...header,
    ...buildMidiTrack(metaEvents),
    ...buildMidiTrack(rhEvents),
    ...buildMidiTrack(lhEvents)
  ]);
}
function exportPhraseToMidi(targetPiece,ph){
  return encodePhrasesToMidi(targetPiece,[ph],`${targetPiece.title} - ${ph.title}`);
}
function exportPieceToMidi(targetPiece){
  const all=targetPiece.sections.flatMap(s=>s.phrases);
  return encodePhrasesToMidi(targetPiece,all,targetPiece.title);
}

// Local IndexedDB storage (with memory fallback if IndexedDB is unavailable).
function createLocalScoreStore(idbFactory){
  const factory=idbFactory!==undefined?idbFactory:(typeof indexedDB!=='undefined'?indexedDB:null);
  const memory=new Map();
  if(!factory){
    return {
      persistent:false,
      async list(){return Array.from(memory.values());},
      async save(p){memory.set(p.id,structuredClone(p));return p;},
      async remove(id){memory.delete(id);}
    };
  }
  const dbName='keyboards-local-scores';
  const storeName='pieces';
  let dbPromise=null;
  function openDb(){
    if(!dbPromise){
      dbPromise=new Promise((resolve,reject)=>{
        const req=factory.open(dbName,1);
        req.onupgradeneeded=()=>{
          const db=req.result;
          if(!db.objectStoreNames.contains(storeName))db.createObjectStore(storeName,{keyPath:'id'});
        };
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error||Error('Failed to open IndexedDB.'));
      });
    }
    return dbPromise;
  }
  async function runTx(mode,fn){
    const db=await openDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,mode);
      const store=tx.objectStore(storeName);
      let result;
      tx.oncomplete=()=>resolve(result);
      tx.onerror=()=>reject(tx.error||Error('IndexedDB transaction failed.'));
      const req=fn(store);
      if(req)req.onsuccess=()=>{result=req.result;};
    });
  }
  return {
    persistent:true,
    async list(){
      const items=await runTx('readonly',s=>s.getAll());
      return (items||[]).sort((a,b)=>(b.importedAt||0)-(a.importedAt||0));
    },
    async save(p){
      await runTx('readwrite',s=>s.put(p));
      return p;
    },
    async remove(id){
      await runTx('readwrite',s=>s.delete(id));
    }
  };
}

export {
  SCORE_IO_LIMITS, cleanText, fileStem, midiLabel, slugifyId,
  parseMidi, parseXmlSafe, extractMxlXml, parseMusicXml, parseScoreFile,
  mapNotesToHands, buildLocalPiece, canExportPiece, assertExportable,
  encodePhrasesToMidi, exportPhraseToMidi, exportPieceToMidi, createLocalScoreStore
};
