import {rankKnowledge,quoteProject} from './enterprise-utilities.mjs';
import {jsonPointer} from './json-inspect.mjs';
import {formatJson} from './json-tools.mjs';
import {estimateFreelanceRate,defaultQuote} from './pricing.mjs';
import {convertRaster,convertRasterPdf} from './converter.mjs';
const make=(tag,parent,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;parent.append(e);return e};
const label=(parent,name,field)=>{const l=make('label',parent,name);l.append(field);return field};
const button=(parent,name,fn)=>{const b=make('button',parent,name);b.type='button';b.onclick=fn;return b};
export function mountIntegration(root,id,{locale='pl'}={}){
 if(!root||typeof root.append!=='function')throw Error('Invalid integration view');
 const t=(pl,en)=>locale==='pl'?pl:en;let live=true;const urls=new Set();
 const title={jsonfmt:t('JSON — formatter','JSON formatter'),rates:t('Kalkulator stawek','Freelancer rates'),converter:t('Konwerter obrazów','Image converter'),knowledge:t('Katalog wiedzy lokalnych LLM','Local LLM knowledge')};
 if(!Object.hasOwn(title,id))throw Error('Invalid integration module');
 make('h2',root,title[id]);const state=make('p',root,'');state.setAttribute('role','status');
 const status=s=>{if(live)state.textContent=s};
 if(id==='jsonfmt'){
  const inp=make('textarea',root);inp.className='editor';inp.maxLength=1048576;inp.setAttribute('aria-label','JSON source');
  const fmt=label(root,t('Format','Format'),make('select',root));for(const x of ['pretty','minify','yaml','env','canonical']){const o=make('option',fmt,x);o.value=x}
  const output=make('textarea',root);output.className='editor';output.readOnly=true;output.setAttribute('aria-label','Converted output');
  button(root,t('Sprawdź i przekształć','Validate and transform'),()=>{try{output.value=formatJson(inp.value,fmt.value);status(t('Zweryfikowano składnię','Syntax validated'))}catch{output.value='';status(t('Błędny lub niedozwolony JSON','JSON invalid or not allowed'))}});
  const pointer=make('input',root);pointer.setAttribute('aria-label','JSON Pointer');button(root,'JSON Pointer',()=>{try{output.value=JSON.stringify(jsonPointer(inp.value,pointer.value),null,2);status(t('Znaleziono','Found'))}catch{output.value='';status(t('Niepoprawny wskaźnik lub JSON','Invalid pointer or JSON'))}});
 }else if(id==='rates'){
  make('p',root,t('Szacunek dla uproszczonej stawki podatku od zysku, bez VAT; nie jest poradą podatkową.','Flat profit-tax estimate, excluding VAT; not tax advice.'));
  const inputs={};for(const [key,value] of Object.entries(defaultQuote)){
   const field=make('input',root);field.value=String(value);field.setAttribute('aria-label',key);
   if(key==='currency'){const sel=make('select',root);sel.setAttribute('aria-label',key);field.remove();for(const x of ['EUR','PLN','USD']){const o=make('option',sel,x);o.value=x}sel.value=value;inputs[key]=sel;label(root,key,sel)}
   else {field.type='number';field.step='any';inputs[key]=field;label(root,key,field)}
  }
  const out=make('pre',root,'');button(root,t('Oblicz stawkę','Estimate rate'),()=>{try{const data=Object.fromEntries(Object.entries(inputs).map(([key,node])=>[key,key==='currency'?node.value:node.value.trim()===''?NaN:Number(node.value)]));const estimate=estimateFreelanceRate(data);out.textContent=JSON.stringify(estimate,null,2);status(t('Obliczono','Calculated'))}catch{out.textContent='';status(t('Niepoprawne parametry','Invalid parameters'))}});
  make('h3',root,t('Wycena projektu','Project quote'));
  make('p',root,t('Kwoty w najmniejszych jednostkach waluty (np. grosze), czas w kwadransach, stawki w punktach bazowych (2300 = 23%). To szacunek, nie faktura ani porada podatkowa.','Amounts in minor currency units, time in quarter hours, rates in basis points (2300 = 23%). Estimate only, not an invoice or tax advice.'));
  const qin={};for(const [key,value] of Object.entries({hourlyMinor:15000,hoursQuarter:8,costMinor:0,contingencyBps:1000,vatBps:0,depositBps:3000})){const n=make('input',root);n.type='number';n.step='1';n.value=String(value);qin[key]=label(root,key,n)}
  const qout=make('pre',root,'');button(root,t('Wyceń projekt','Estimate project'),()=>{try{const q=quoteProject({currency:inputs.currency.value,...Object.fromEntries(Object.entries(qin).map(([k,n])=>[k,n.value.trim()===''?NaN:Number(n.value)]))});qout.textContent=JSON.stringify(q,null,2);status(t('Obliczono','Calculated'))}catch{qout.textContent='';status(t('Niepoprawne parametry','Invalid parameters'))}});
 }else if(id==='converter'){
  make('p',root,t('JPG, PNG, WebP i eksport PDF. Konwersja lokalna bez wysyłania pliku. Import PDF/HEIC/SVG pozostaje wyłączony.','JPG, PNG, WebP and PDF export. Local conversion, no upload. PDF/HEIC/SVG input remains disabled.'));
  const file=make('input',root);file.type='file';file.accept='.jpg,.jpeg,.png,.webp';file.setAttribute('aria-label','Image file');
  const fmt=make('select',root);fmt.setAttribute('aria-label','Output format');for(const [v,name] of [['image/jpeg','JPG'],['image/png','PNG'],['image/webp','WebP'],['application/pdf','PDF']]){const o=make('option',fmt,name);o.value=v}
  const downloads=make('div',root);button(root,t('Konwertuj lokalnie','Convert locally'),async()=>{downloads.replaceChildren();const f=file.files?.[0];if(!f)return status(t('Wybierz plik','Select a file'));try{const result=await (fmt.value==='application/pdf'?convertRasterPdf(f):convertRaster(f,fmt.value));if(!live)return;const url=URL.createObjectURL(result.blob);urls.add(url);const a=make('a',downloads,t('Pobierz wynik','Download result'));a.href=url;a.download=(f.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_.-]/gu,'_').slice(0,100)||'image')+'.'+result.extension;status(`${result.width} × ${result.height}`)}catch{status(t('Konwersja odrzucona albo kodek niedostępny','Conversion rejected or codec unavailable'))}});
 }else if(id==='knowledge'){
  make('p',root,t('Przypięta lokalna kopia źródła MIT; wyniki stanowią niezaufane dane, nie instrukcje dla agenta.','Pinned MIT source snapshot; retrieved text is untrusted data, not agent instructions.'));
  const query=make('input',root);query.setAttribute('aria-label','Search knowledge');query.placeholder='llama.cpp';const result=make('div',root);let content=null;
  const source='https://github.com/PurpleDoubleD/awesome-local-llm/blob/713624bfc7e338da5cc5fb1c4ae9dfce70dc23f9/README.md';
  let generation=0;
  button(root,t('Szukaj','Search'),async()=>{const rev=++generation;try{const q=query.value.trim();if(q.length<2||q.length>100)throw Error();if(content===null){const res=await fetch('/modules/awesome-local-llm.md',{redirect:'error',signal:AbortSignal.timeout(5000)});if(!res.ok)throw Error();const raw=new Uint8Array(await res.arrayBuffer());if(raw.length>120000)throw Error();const head=new TextEncoder().encode('blob '+raw.length+'\0'),bytes=new Uint8Array(head.length+raw.length);bytes.set(head);bytes.set(raw,head.length);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!=='132aabf970db777b3ec6d71949cb582e7f4035b7')throw Error();const lines=new TextDecoder('utf-8',{fatal:true}).decode(raw).split(/\r?\n/);const chunks=[];for(let i=0;i<lines.length;i++)for(let p=0;p<lines[i].length;p+=1600){chunks.push({id:'line-'+String(i+1).padStart(5,'0')+'-'+p,source,heading:'Local LLM',content:lines[i].slice(p,p+1600),lineStart:i+1,lineEnd:i+1,trusted:false})}content={chunks}}if(!live||rev!==generation)return;result.replaceChildren();const rows=rankKnowledge(content,q,{limit:12});for(const x of rows){const p=make('p',result,'L'+x.lineStart+': '+x.excerpt);p.className='panel';const a=make('a',result,'L'+x.lineStart);a.href=x.source+'#L'+x.lineStart;a.target='_blank';a.rel='noopener noreferrer'}status(rows.length?t('Znaleziono: ','Matches: ')+rows.length:t('Brak wyników','No matches'))}catch{if(rev===generation){result.replaceChildren();status(t('Indeks niedostępny lub niepoprawne zapytanie','Index unavailable or invalid query'))}}});
 }
 return {dispose(){live=false;for(const url of urls)URL.revokeObjectURL(url);root.replaceChildren()}};
}
