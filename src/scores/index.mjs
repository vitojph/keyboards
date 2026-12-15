import { enrichPiecePracticeData } from "../engine/practice-ergonomics.mjs";
import { etude16 } from "./etude-16.mjs";
import { industrialRevolution, industrialHighlights } from "./industrial-revolution.mjs";
import { oxygene2, oxygene4 } from "./oxygene.mjs";
import { equinoxe4, equinoxe5 } from "./equinoxe.mjs";
import { magneticFields1, magneticFields2 } from "./magnetic-fields.mjs";
import { souvenirDeChine } from "./souvenir-de-chine.mjs";
import { secondRendezVous, fourthRendezVous } from "./rendez-vous.mjs";
import { techniqueDrills } from "./technique-drills.mjs";

function jarre(id,title,video,sections,options={}){
  const isHighlights=options.phraseListMode==='highlights';
  return {
    origin:'builtin',
    exportable:false,
    artist:'Jean-Michel Jarre',
    title,
    english:options.english,
    video,
    sections,
    theme:'jarre',
    artwork:options.artwork||'art-'+id.replace(/-\d+$/,''),
    defaultVoice:'solo',
    spellings:options.spellings||'piano',
    meterLabel:null,
    beatGroups:null,
    beatLabel:'Bar · Beat',
    countUnit:'beat',
    sourceLabel:'Original recording',
    footerText:'Two-hand arrangement from the original audio · Effects and percussion omitted',
    phraseListMode:options.phraseListMode||'arrangement',
    themesLabel:isHighlights?'Main themes':'All phrases',
    highlights:options.highlights||null,
    delayedEntryHint:false,
    keyRange:{mode:'adaptive',maxLow:36,mobileMaxLow:48},
    keyLabels:'compact',
    guideCopy:{
      choose:{
        lead:'Choose a section, then a phrase.',
        beforeLink:' The times follow the ',
        linkText:'original recording',
        afterLink:isHighlights
          ?'. Each phrase links to its approximate start. Choose Main themes for shortcuts to melodies and solos. Playback skips the sound effects at the start of Part One.'
          :'. Each phrase links to its approximate start. Choose All phrases to jump to any passage. These arrangements skip some introductions, repeats and sound effects.'
      },
      meter:null,
      sustain:'',
      sound:'This practice version combines several synth parts. Chord shapes, octaves, rhythms and tempos are approximate. The browser synthesizes the sound. Use the recording links to hear the original layers.'
    }
  };
}
const pieces={
  'etude-16':{
    origin:'builtin',
    exportable:false,
    artist:'Philip Glass',
    title:'Étude No. 16',
    video:'_VWVC39ljOI',
    sections:etude16,
    theme:'glass',
    artwork:'ribbon',
    defaultVoice:'piano',
    spellings:'piano',
    meterLabel:'7/8',
    beatGroups:[3,2,2],
    beatLabel:'Bar · Count',
    countUnit:'count',
    sourceLabel:'Video score',
    footerText:'Practice transcription from Allo Trope’s video score · Synthesized piano',
    phraseListMode:'list',
    themesLabel:'All phrases',
    highlights:null,
    delayedEntryHint:true,
    keyRange:{mode:'fixed',low:24,high:98,mobileMaxLow:48,mobilePad:2},
    keyLabels:'scaled',
    guideCopy:{
      choose:{
        lead:'Choose a phrase.',
        beforeLink:' Bar numbers follow ',
        linkText:'Allo Trope’s video score',
        afterLink:'. Playback follows the repeats and both endings. Use All phrases to jump to either pass.'
      },
      meter:{
        lead:'Count 7/8 in three groups.',
        body:' Count 1 2 3 · 4 5 · 6 7. The metronome accents 1, 4 and 6. The tempo is in quarter notes per minute. The last two phrases slow down as in the video.'
      },
      sustain:'Use the sustain pedal to carry high octaves while you move to the lower notes. ',
      sound:'The browser synthesizes the piano. Dynamics, pedal and note releases are approximate. Each video link opens near the start of the selected phrase.'
    }
  },
  'oxygene-2':jarre('oxygene-2','Oxygène 2','Pq9syWwgSEA',oxygene2()),
  'oxygene-4':jarre('oxygene-4','Oxygène 4','KEZjFfk6fIQ',oxygene4()),
  'equinoxe-4':jarre('equinoxe-4','Équinoxe 4','JqZs3i0QOr4',equinoxe4()),
  'equinoxe-5':jarre('equinoxe-5','Équinoxe 5','7BtWhkk42wc',equinoxe5()),
  'magnetic-fields-1':jarre('magnetic-fields-1','Magnetic Fields 1','ZdCCPVt-tOI',magneticFields1()),
  'magnetic-fields-2':jarre('magnetic-fields-2','Magnetic Fields 2','6GplAHmMNoA',magneticFields2()),
  'souvenir-de-chine':jarre('souvenir-de-chine','Souvenir de Chine','JLNS_xE_OyM',souvenirDeChine(),{english:'Souvenir of China'}),
  'rendez-vous-2':jarre('rendez-vous-2','Second Rendez-Vous','-5LkP8Q8lH8',secondRendezVous()),
  'rendez-vous-4':jarre('rendez-vous-4','Fourth Rendez-Vous','i6JajLLJUtU',fourthRendezVous()),
  'industrial-revolution':jarre('industrial-revolution','Industrial Revolution','kM2a7q-uhhA',industrialRevolution,{
    spellings:'sharps',
    phraseListMode:'highlights',
    highlights:industrialHighlights
  }),
  'technique-drills':{
    origin:'original',
    exportable:true,
    artist:'Original Technique Drills',
    title:'Technique Drills',
    video:null,
    sections:techniqueDrills(),
    theme:'glass',
    artwork:'ribbon',
    defaultVoice:'piano',
    spellings:'piano',
    meterLabel:null,
    beatGroups:null,
    beatLabel:'Bar · Beat',
    countUnit:'beat',
    sourceLabel:'Original drill',
    footerText:'Original copyright-safe technique drills · Cleared for local MIDI export',
    phraseListMode:'list',
    themesLabel:'All drills',
    highlights:null,
    delayedEntryHint:false,
    keyRange:{mode:'adaptive',maxLow:36,mobileMaxLow:48},
    keyLabels:'compact',
    guideCopy:{
      choose:{
        lead:'Choose a drill section, then an exercise.',
        beforeLink:' These six original exercises practice 7/8 rocking pulses, 3-against-2 polyrhythms, pedal leaps, octave-pulse bass, synth arpeggios, and offbeat stabs.',
        linkText:'',
        afterLink:''
      },
      meter:null,
      sustain:'Use the sustain pedal on the Pedal & register leaps drill to connect low octaves with high chords. ',
      sound:'All drills in this pack are original exercises synthesized in your browser and cleared for Standard MIDI File (.mid) export.'
    }
  }
};

for (const entry of Object.values(pieces)) {
  enrichPiecePracticeData(entry);
}

export { etude16, industrialRevolution, industrialHighlights, jarre, techniqueDrills, pieces };
