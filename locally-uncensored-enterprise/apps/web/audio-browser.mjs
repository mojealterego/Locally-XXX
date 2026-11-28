import {mountEngineVoice} from './engine-voice-browser.mjs';
import {readWav,editWav,MAX_AUDIO_BYTES} from './audio.mjs';
export function mountAudioStudio(root,{locale='pl'}={}){
 if(!root||typeof root.append!=='function'||!['pl','en'].includes(locale))throw Error('Invalid audio mount');
 const t=(pl,en)=>locale==='pl'?pl:en,el=(tag,value,parent=root)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;parent.append(n);return n};let active=true,revision=0,source=null,url=null;
 el('h2',t('Studio audio — edycja WAV','Audio Studio — WAV editing'));
 el('p',t('Lokalna edycja PCM16 WAV mono/stereo (32 MiB). Przycinanie, wzmocnienie, normalizacja szczytowa przed regulacją gain. Eksport usuwa dodatkowe metadane. STT/TTS w osobnym panelu; bez generowania muzyki.','Local mono/stereo PCM16 WAV editing (32 MiB). Trim, gain, peak normalization before gain. Export removes ancillary metadata. Separate STT/TTS panel; no music generation.'));
 const file=el('input',undefined,el('label',t('Plik WAV','WAV file')));file.type='file';file.accept='.wav,audio/wav';
 const fields={};for(const [id,pl,en,min,max,step] of [['startMs','Początek (ms)','Start (ms)',0,0,1],['endMs','Koniec (ms)','End (ms)',1,1,1],['gainDb','Wzmocnienie (dB)','Gain (dB)',-24,24,0.1]]){const n=el('input',undefined,el('label',t(pl,en)));n.type='number';n.min=String(min);n.max=String(max);n.step=String(step);n.value='0';fields[id]=n}
 const normalize=el('input',undefined,el('label',t('Normalizacja szczytowa','Peak normalization')));normalize.type='checkbox';const run=el('button',t('Przetwórz','Process'));run.type='button';run.disabled=true;const status=el('p','');status.setAttribute('role','status');const output=el('div');
 function clear(){if(url){URL.revokeObjectURL(url);url=null}output.replaceChildren()}
 for(const f of [...Object.values(fields),normalize])f.oninput=clear;
 file.onchange=async()=>{const rev=++revision;clear();source=null;run.disabled=true;const f=file.files[0];if(!f||f.size>MAX_AUDIO_BYTES){status.textContent=t('Wybierz poprawny WAV.','Select a valid WAV.');return}try{const bytes=new Uint8Array(await f.arrayBuffer()),info=readWav(bytes);if(!active||rev!==revision)return;source=bytes;fields.startMs.max=fields.endMs.max=String(info.durationMs);fields.startMs.value='0';fields.endMs.value=String(info.durationMs);status.textContent=info.rate+' Hz · '+info.channels+' ch · '+info.durationMs+' ms';run.disabled=false}catch{if(active&&rev===revision)status.textContent=t('Format nieobsługiwany lub uszkodzony.','Unsupported or corrupt format.')}};
 run.onclick=()=>{if(!active||!source)return;clear();try{const options=Object.fromEntries(Object.entries(fields).map(([k,n])=>[k,n.value.trim()===''?NaN:Number(n.value)]));options.normalize=normalize.checked;const bytes=editWav(source,options),info=readWav(bytes);url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));const link=el('a',t('Pobierz WAV','Download WAV'),output);link.href=url;link.download='omega-audio.wav';status.textContent=info.frames+' frames · '+info.durationMs+' ms'}catch{status.textContent=t('Nieprawidłowy zakres lub parametry.','Invalid range or settings.')}};
 const voice=mountEngineVoice(root,{locale});
 return {dispose(){voice.dispose();active=false;revision++;source=null;clear();file.value='';run.disabled=true}};
}
