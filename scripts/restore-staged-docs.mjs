import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,lstatSync,realpathSync,readSync,writeFileSync,mkdtempSync,linkSync,unlinkSync,rmSync,fstatSync,fsyncSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareStage} from './staged-runtime.mjs';
import {PINNED_UPSTREAM_SHA} from './upstream-gate.mjs';
import {assertIndexBytes,resolveIndexDigest} from './index-trust.mjs';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const DOCS=new Set(['docs/demo.gif','docs/social-preview.png']);
const deny=()=>{throw Error('Staged documentation recovery rejected')};
const oid=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function dir(path){const s=lstatSync(path);if(!s.isDirectory()||s.isSymbolicLink()||realpathSync(path)!==path)deny();return path}
function readIndex(root,digest){const p=join(root,'docs','UPSTREAM_FILE_INDEX.json');const fd=openSync(p,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);try{const s=fstatSync(fd);if(!s.isFile()||s.size>8*1024**2)deny();const b=Buffer.alloc(s.size);let n=0;while(n<b.length){const k=readSync(fd,b,n,b.length-n,n);if(!k)deny();n+=k}const after=fstatSync(fd);if(after.size!==s.size||after.mtimeMs!==s.mtimeMs||after.ctimeMs!==s.ctimeMs)deny();assertIndexBytes(b,digest);return JSON.parse(b.toString('utf8'))}finally{closeSync(fd)}}
function git(source,args,maxBuffer){return execFileSync('git',['--no-replace-objects','-C',source,...args],{shell:false,timeout:15000,maxBuffer,stdio:['ignore','pipe','pipe'],env:{PATH:process.env.PATH,LANG:'C',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1'}})}
function checkEntry(e){if(!e||!DOCS.has(e.path)||e.mode!=='100644'||!Number.isSafeInteger(e.bytes)||e.bytes<1||e.bytes>64*1024**2||!/^[a-f0-9]{40}$/.test(e.git_sha1))deny()}
function checkBytes(e,b){checkEntry(e);if(!Buffer.isBuffer(b)||b.length!==e.bytes||oid(b)!==e.git_sha1)deny();return b}
function checkedBlob(source,sha,e){checkEntry(e);const record=git(source,['ls-tree','-z',sha,'--',e.path],1024).toString('utf8');if(record!==e.mode+' blob '+e.git_sha1+'\t'+e.path+'\0')deny();const b=git(source,['cat-file','blob',e.git_sha1],e.bytes+1024);return checkBytes(e,b)}
function syncFile(path){const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{fsyncSync(fd)}finally{closeSync(fd)}}
function restoreStage({root=ROOT,source=join(root,'upstream','locally-uncensored'),expectedSha=PINNED_UPSTREAM_SHA,expectedIndexSha256,apply=false}={},downloaded){
 if(typeof apply!=='boolean')deny();const project=dir(resolve(root)),digest=resolveIndexDigest(expectedSha,expectedIndexSha256),options={root:project,expectedSha,expectedIndexSha256:digest};
 const initial=prepareStage({...options,allowMissingDocs:true});if(!initial.missing.length)return {...initial,restored:[]};
 if(!apply)return {...initial,restored:[]};
 const lock=join(project,'.omega-stage-restore.lock'),fd=openSync(lock,'wx',0o600);let temp;const published=[];
 try{
  const before=prepareStage({...options,allowMissingDocs:true});if(!before.missing.length)return {...before,restored:[]};
  const src=downloaded?null:dir(resolve(source)),stage=dir(join(project,'migration','staged','locally-uncensored','docs'));
  const index=readIndex(project,digest),entries=new Map(index.files.map(e=>[e.path,e]));
  temp=mkdtempSync(join(project,'.omega-stage-docs-'));
  const plans=before.missing.map((p,i)=>{const e=entries.get(p);if(!e)deny();const bytes=downloaded?checkBytes(e,downloaded.get(p)):checkedBlob(src,expectedSha,e),from=join(temp,String(i)),to=join(stage,p.slice('docs/'.length));writeFileSync(from,bytes,{flag:'wx',mode:0o644});syncFile(from);return {from,to,p,st:lstatSync(from)}});
  for(const plan of plans){dir(stage);linkSync(plan.from,plan.to);published.push(plan)}
  const result=prepareStage(options);return {...result,restored:published.map(p=>p.p)};
 }catch(e){for(const p of published.reverse()){const st=lstatSync(p.to,{throwIfNoEntry:false});if(st&&st.dev===p.st.dev&&st.ino===p.st.ino)unlinkSync(p.to)}throw e}
 finally{try{if(temp)rmSync(temp,{recursive:true,force:true})}finally{closeSync(fd);unlinkSync(lock)}}
}
export function restoreStagedDocs(options={}){return restoreStage(options)}
function awaitAbortable(promise,signal){return new Promise((resolve,reject)=>{
 const finish=(cb,v)=>{signal.removeEventListener('abort',abort);cb(v)},abort=()=>finish(reject,signal.reason);
 signal.addEventListener('abort',abort,{once:true});Promise.resolve(promise).then(v=>finish(resolve,v),e=>finish(reject,e));if(signal.aborted)abort();
})}
// Only the two indexed documentation assets may be fetched. No credential or URL input.
async function downloadBlob(e,sha,fetchImpl,signal){
 checkEntry(e);signal.throwIfAborted();
 const url='https://raw.githubusercontent.com/PurpleDoubleD/locally-uncensored/'+sha+'/'+e.path;
 const res=await awaitAbortable(fetchImpl(url,{method:'GET',redirect:'error',credentials:'omit',cache:'no-store',headers:{'accept-encoding':'identity'},signal}),signal);
 if(res.status!==200||!res.body){await awaitAbortable(res.body?.cancel(),signal).catch(()=>{});deny()}
 const length=res.headers.get('content-length'),encoding=res.headers.get('content-encoding');
 if(length!==null&&(!encoding||encoding==='identity')&&(!/^\d+$/.test(length)||Number(length)!==e.bytes)){await awaitAbortable(res.body.cancel(),signal).catch(()=>{});deny()}
 const reader=res.body.getReader(),out=Buffer.alloc(e.bytes);let n=0;
 try{for(;;){signal.throwIfAborted();const {done,value}=await awaitAbortable(reader.read(),signal);if(done)break;if(!(value instanceof Uint8Array)||n+value.length>out.length)deny();out.set(value,n);n+=value.length}signal.throwIfAborted();if(n!==out.length)deny();return checkBytes(e,out)}finally{await awaitAbortable(reader.cancel(),signal).catch(()=>{});reader.releaseLock()}
}
export async function restoreStagedDocsFromRemote({root=ROOT,expectedSha=PINNED_UPSTREAM_SHA,expectedIndexSha256,fetchImpl=fetch,timeoutMs=30000,signal}={}){
 if(typeof fetchImpl!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>120000||signal!==undefined&&!(signal instanceof AbortSignal))deny();
 const project=dir(resolve(root)),digest=resolveIndexDigest(expectedSha,expectedIndexSha256),options={root:project,expectedSha,expectedIndexSha256:digest};
 const deadline=new AbortController(),timer=setTimeout(()=>deadline.abort(new DOMException('Documentation fetch deadline exceeded','TimeoutError')),timeoutMs),scope=signal?AbortSignal.any([signal,deadline.signal]):deadline.signal;
 try{scope.throwIfAborted();const initial=prepareStage({...options,allowMissingDocs:true});if(!initial.missing.length)return {...initial,restored:[]};
 const entries=new Map(readIndex(project,digest).files.map(e=>[e.path,e])),downloaded=new Map();
 for(const path of initial.missing)downloaded.set(path,await downloadBlob(entries.get(path),expectedSha,fetchImpl,scope));
 scope.throwIfAborted();return restoreStage({...options,apply:true},downloaded)}finally{clearTimeout(timer)}
}
// Offline recovery of the single asset retained as four lossless repository chunks.
const RECOVERY_PREFIX='migration/recovery/MIG-003/',RECOVERY_ASSET='docs/social-preview.png';
function readRecoveryFile(path,limit){
 const lst=lstatSync(path);if(!lst.isFile()||lst.isSymbolicLink()||lst.size>limit)deny();
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const before=fstatSync(fd);if(!before.isFile()||before.dev!==lst.dev||before.ino!==lst.ino||before.size!==lst.size||before.size>limit)deny();
  const b=Buffer.alloc(before.size);let n=0;while(n<b.length){const k=readSync(fd,b,n,b.length-n,n);if(!k)deny();n+=k}
  const after=fstatSync(fd);if(after.size!==before.size||after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs)deny();return b;
 }finally{closeSync(fd)}
}
function recoveryBytes(project,expectedSha,e){
 checkEntry(e);if(e.path!==RECOVERY_ASSET||e.bytes>8*1024**2)deny();
 const recovery=dir(join(project,RECOVERY_PREFIX.slice(0,-1))),m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(readRecoveryFile(join(recovery,'manifest.json'),8192)));
 const encodedSize=4*Math.ceil(e.bytes/3);
 if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).sort().join(',')!=='base64_bytes,expected_bytes,expected_git_blob_sha1,format,parts,source_commit,source_repo,target'||m.format!=='base64-concatenated'||m.source_repo!=='PurpleDoubleD/locally-uncensored'||m.source_commit!==expectedSha||m.target!=='migration/staged/locally-uncensored/'+e.path||m.expected_git_blob_sha1!==e.git_sha1||m.expected_bytes!==e.bytes||m.base64_bytes!==encodedSize||!Array.isArray(m.parts)||m.parts.length!==4)deny();
 const out=Buffer.alloc(e.bytes);let offset=0,encoded=0;
 for(let i=0;i<4;i++){
  const p=m.parts[i],name='social-preview.png.b64.0'+i;
  if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).sort().join(',')!=='path,sha,size'||p.path!==RECOVERY_PREFIX+name||!Number.isSafeInteger(p.size)||p.size<4||p.size>2*1024**2||p.size%4||typeof p.sha!=='string'||!/^[a-f0-9]{40}$/.test(p.sha))deny();
  const bytes=readRecoveryFile(join(recovery,name),p.size);if(bytes.length!==p.size||oid(bytes)!==p.sha)deny();
  const s=bytes.toString('latin1');if(!/^[A-Za-z0-9+/]+={0,2}$/.test(s)||i<3&&s.includes('='))deny();
  const b=Buffer.from(s,'base64');if(b.toString('base64')!==s||offset+b.length>out.length)deny();
  out.set(b,offset);offset+=b.length;encoded+=bytes.length;if(encoded>encodedSize)deny();
 }
 if(offset!==out.length||encoded!==encodedSize)deny();return checkBytes(e,out);
}
export function restoreStagedDocsFromRecovery({root=ROOT,expectedSha=PINNED_UPSTREAM_SHA,expectedIndexSha256}={}){
 const project=dir(resolve(root)),digest=resolveIndexDigest(expectedSha,expectedIndexSha256),options={root:project,expectedSha,expectedIndexSha256:digest};
 const initial=prepareStage({...options,allowMissingDocs:true});if(!initial.missing.length)return {...initial,restored:[]};
 if(initial.missing.length!==1||initial.missing[0]!==RECOVERY_ASSET)deny();
 const e=readIndex(project,digest).files.find(e=>e.path===RECOVERY_ASSET),b=recoveryBytes(project,expectedSha,e);
 return restoreStage({...options,apply:true},new Map([[RECOVERY_ASSET,b]]));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const [action,source,...rest]=process.argv.slice(2);if(!['check','restore','restore-remote','restore-recovery'].includes(action)||rest.length||action!=='restore'&&source!==undefined)deny();const result=action==='restore-recovery'?restoreStagedDocsFromRecovery():action==='restore-remote'?await restoreStagedDocsFromRemote():restoreStagedDocs({...(source?{source}:{}),apply:action==='restore'});console.log(JSON.stringify(result,null,2))}catch(e){console.error(e.message);process.exitCode=1}
}
