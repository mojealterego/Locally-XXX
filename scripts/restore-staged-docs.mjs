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
function checkedBlob(source,sha,e){if(!DOCS.has(e.path)||e.mode!=='100644'||!Number.isSafeInteger(e.bytes)||e.bytes<1||e.bytes>64*1024**2||!/^[a-f0-9]{40}$/.test(e.git_sha1))deny();const record=git(source,['ls-tree','-z',sha,'--',e.path],1024).toString('utf8');if(record!==e.mode+' blob '+e.git_sha1+'\t'+e.path+'\0')deny();const b=git(source,['cat-file','blob',e.git_sha1],e.bytes+1024);if(b.length!==e.bytes||oid(b)!==e.git_sha1)deny();return b}
function syncFile(path){const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{fsyncSync(fd)}finally{closeSync(fd)}}
export function restoreStagedDocs({root=ROOT,source=join(root,'upstream','locally-uncensored'),expectedSha=PINNED_UPSTREAM_SHA,expectedIndexSha256,apply=false}={}){
 if(typeof apply!=='boolean')deny();const project=dir(resolve(root)),digest=resolveIndexDigest(expectedSha,expectedIndexSha256),options={root:project,expectedSha,expectedIndexSha256:digest};
 const initial=prepareStage({...options,allowMissingDocs:true});if(!initial.missing.length)return {...initial,restored:[]};
 if(!apply)return {...initial,restored:[]};
 const lock=join(project,'.omega-stage-restore.lock'),fd=openSync(lock,'wx',0o600);let temp;const published=[];
 try{
  const before=prepareStage({...options,allowMissingDocs:true});if(!before.missing.length)return {...before,restored:[]};
  const src=dir(resolve(source)),stage=dir(join(project,'migration','staged','locally-uncensored','docs'));
  const index=readIndex(project,digest),entries=new Map(index.files.map(e=>[e.path,e]));
  temp=mkdtempSync(join(project,'.omega-stage-docs-'));
  const plans=before.missing.map((p,i)=>{const e=entries.get(p);if(!e)deny();const bytes=checkedBlob(src,expectedSha,e),from=join(temp,String(i)),to=join(stage,p.slice('docs/'.length));writeFileSync(from,bytes,{flag:'wx',mode:0o644});syncFile(from);return {from,to,p,st:lstatSync(from)}});
  for(const plan of plans){dir(stage);linkSync(plan.from,plan.to);published.push(plan)}
  const result=prepareStage(options);return {...result,restored:published.map(p=>p.p)};
 }catch(e){for(const p of published.reverse()){const st=lstatSync(p.to,{throwIfNoEntry:false});if(st&&st.dev===p.st.dev&&st.ino===p.st.ino)unlinkSync(p.to)}throw e}
 finally{try{if(temp)rmSync(temp,{recursive:true,force:true})}finally{closeSync(fd);unlinkSync(lock)}}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const [action,source,...rest]=process.argv.slice(2);if(!['check','restore'].includes(action)||rest.length||action==='check'&&source!==undefined)deny();console.log(JSON.stringify(restoreStagedDocs({...(source?{source}:{}),apply:action==='restore'}),null,2))}catch(e){console.error(e.message);process.exitCode=1}
}
