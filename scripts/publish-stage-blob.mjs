import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync,realpathSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const PREFIX='migration/staged/locally-uncensored/';
const ASSET=PREFIX+'docs/social-preview.png';
const REMOTE='https://github.com/mojealterego/Locally-XXX.git';
const EXPECTED='4575fa740cfa53d1679c690afcec0f8db39cf773';
const SIZE=4724490;
const hex=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
const digest=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function git(root,args,{input,index,network=false}={}){
 const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('GIT_')&&!['GIT_SSH_COMMAND','GIT_ASKPASS'].includes(k))delete env[k];
 Object.assign(env,{LANG:'C',GIT_TERMINAL_PROMPT:'0',GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1'});
 if(index)env.GIT_INDEX_FILE=index;
 try{return execFileSync('git',['--no-replace-objects','-C',root,...args],{env,input,stdio:[input===undefined?'ignore':'pipe','pipe','pipe'],timeout:network?120000:15000,maxBuffer:16*1024**2}).toString('utf8')}
 catch(e){throw Error(`Git ${args[0]} failed (${e.code??e.status??'unknown'}); no automatic retry`)}
}
function stageTree(root,tree,entries){
 if(!Array.isArray(entries)||!entries.length||entries.length>20000)throw Error('Invalid stage index');
 const expected=new Map();for(const e of entries){if(!e||typeof e.path!=='string'||!e.path||/[\\:\x00-\x1f\x7f]/.test(e.path)||e.path.split('/').some(s=>!s||s==='.'||s==='..'||s.toLowerCase()==='.git')||!['100644','100755'].includes(e.mode)||!hex(e.git_sha1)||!Number.isSafeInteger(e.bytes)||e.bytes<0||expected.has(PREFIX+e.path))throw Error('Invalid stage entry');expected.set(PREFIX+e.path,e)}
 const records=git(root,['ls-tree','-r','-z','-l',tree,'--',PREFIX.slice(0,-1)]).split('\0').filter(Boolean);
 for(const row of records){const m=/^(100644|100755) blob ([a-f0-9]{40}) +([0-9]+)\t(.+)$/s.exec(row);if(!m)throw Error('Invalid stage tree record');const e=expected.get(m[4]);if(!e||e.mode!==m[1]||e.git_sha1!==m[2]||e.bytes!==Number(m[3]))throw Error('Stage tree differs from pinned index');expected.delete(m[4])}
 if(expected.size)throw Error('Stage tree missing indexed files');return records.length;
}
function remoteHead(root){const r=git(root,['ls-remote','--refs','origin','refs/heads/main'],{network:true}).trim();const m=/^([a-f0-9]{40})\trefs\/heads\/main$/.exec(r);if(!m)throw Error('Remote main head unavailable');return m[1]}
export function publishBlob({root,remote,base,path,oid,bytes,entries}){
 root=realpathSync(root);if(path!==ASSET||!hex(base)||!hex(oid)||!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>8*1024**2||digest(bytes)!==oid)throw Error('Invalid recovery digest or target');
 if(git(root,['rev-parse','--show-toplevel']).trim()!==root||git(root,['rev-parse','--abbrev-ref','HEAD']).trim()!=='main')throw Error('Requires trusted main checkout');
 if(git(root,['rev-parse','HEAD']).trim()!==base)throw Error('Local base head changed');
 if(git(root,['status','--porcelain','--untracked-files=no']).trim())throw Error('Tracked checkout/index must be clean');
 const checkRemote=()=>{for(const opts of [[],['--push']])if(git(root,['remote','get-url',...opts,'--all','origin']).trim()!==remote)throw Error('Unexpected origin remote')};
 checkRemote();if(remoteHead(root)!==base)throw Error('Remote base head changed');
 const current=git(root,['ls-tree','-z',base,'--',path]);
 if(current){if(current!==`100644 blob ${oid}\t${path}\0`)throw Error('Existing target differs');return {status:'already-present',commit:base,blob:oid,files:stageTree(root,base,entries)}}
 const dir=mkdtempSync(join(tmpdir(),'omega-mig003-index-')),index=join(dir,'index');
 try{
  const written=git(root,['hash-object','-w','--stdin'],{input:bytes}).trim();if(written!==oid)throw Error('Git object digest mismatch');
  git(root,['read-tree',base],{index});git(root,['update-index','--add','--cacheinfo',`100644,${oid},${path}`],{index});
  const tree=git(root,['write-tree'],{index}).trim();if(!hex(tree))throw Error('Invalid proposed tree');
  const files=stageTree(root,tree,entries);
  if(git(root,['diff-tree','--no-commit-id','--name-only','-r','-z',base,tree])!==path+'\0')throw Error('Proposed commit modifies unexpected paths');
  const commit=git(root,['commit-tree',tree,'-p',base,'-m','fix(migration): publish exact recovered upstream PNG [skip ci]']).trim();if(!hex(commit))throw Error('Invalid commit');
  checkRemote();if(git(root,['rev-parse','HEAD']).trim()!==base||remoteHead(root)!==base)throw Error('Base head changed before push');
  git(root,['push','--porcelain','--atomic','--no-follow-tags','--recurse-submodules=no','origin',`${commit}:refs/heads/main`],{network:true});
  if(remoteHead(root)!==commit)throw Error('Remote readback differs after push; inspect manually');
  return {status:'published',commit,blob:oid,files};
 }finally{rmSync(dir,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const [base,...flags]=process.argv.slice(2);if(!hex(base)||flags.length!==1||flags[0]!=='--apply')throw Error('Usage: node scripts/publish-stage-blob.mjs <expected-main-sha> --apply');
  const root=realpathSync(fileURLToPath(new URL('..',import.meta.url)));
  // Refuse unintended remote before any restoration; the full gate is repeated in publishBlob.
  if(git(root,['remote','get-url','--all','origin']).trim()!==REMOTE||git(root,['remote','get-url','--push','--all','origin']).trim()!==REMOTE||git(root,['rev-parse','HEAD']).trim()!==base||git(root,['rev-parse','--abbrev-ref','HEAD']).trim()!=='main'||git(root,['status','--porcelain','--untracked-files=no']).trim())throw Error('Requires clean, expected main checkout and canonical origin');
  const {restoreStagedDocsFromRecovery}=await import('./restore-staged-docs.mjs');const {prepareStage}=await import('./staged-runtime.mjs');
  restoreStagedDocsFromRecovery({root});const checked=prepareStage({root});if(checked.status!=='complete'||checked.files!==1112||checked.bytes!==19900102)throw Error('Stage not complete');
  const index=readFileSync(join(root,'docs','UPSTREAM_FILE_INDEX.json'));if(createHash('sha256').update(index).digest('hex')!==checked.indexSha256)throw Error('Pinned index changed');
  const asset=join(root,ASSET),st=lstatSync(asset);if(!st.isFile()||st.isSymbolicLink()||st.size!==SIZE)throw Error('Unexpected asset size/type');
  const bytes=readFileSync(asset);if(bytes.length!==SIZE)throw Error('Unexpected asset size');
  console.log(JSON.stringify(publishBlob({root,remote:REMOTE,base,path:ASSET,oid:EXPECTED,bytes,entries:JSON.parse(index.toString('utf8')).files}),null,2));
 }catch(e){console.error(e.message);process.exitCode=1}
}
