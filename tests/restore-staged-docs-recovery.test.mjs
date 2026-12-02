import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync,symlinkSync,renameSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {restoreStagedDocsFromRecovery} from '../scripts/restore-staged-docs.mjs';
import {prepareStage} from '../scripts/staged-runtime.mjs';
const expectedSha='a'.repeat(40),path='docs/social-preview.png',prefix='migration/recovery/MIG-003/';
const hash=(alg,b)=>createHash(alg).update(b).digest('hex');
const oid=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'mig003-chunks-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const stage=join(root,'migration/staged/locally-uncensored'),recovery=join(root,prefix.slice(0,-1));
 mkdirSync(join(stage,'docs'),{recursive:true});mkdirSync(recovery,{recursive:true});mkdirSync(join(root,'docs'));
 const png=Buffer.alloc(4724490);for(let i=0;i<png.length;i++)png[i]=(i*31+Math.floor(i/257))&255;
 const files={'README.md':Buffer.from('fixture source\n'),'docs/demo.gif':Buffer.alloc(1782428,0x89),[path]:png};
 const entries=Object.entries(files).map(([p,b])=>({path:p,mode:'100644',git_sha1:oid(b),bytes:b.length}));
 const index=Buffer.from(JSON.stringify({schema:1,source_commit:expectedSha,file_count:entries.length,total_bytes:entries.reduce((n,e)=>n+e.bytes,0),files:entries}));
 writeFileSync(join(root,'docs/UPSTREAM_FILE_INDEX.json'),index);for(const p of ['README.md','docs/demo.gif'])writeFileSync(join(stage,p),files[p]);
 const encoded=png.toString('base64'),parts=[];
 for(let i=0;i<4;i++){const name=prefix+'social-preview.png.b64.0'+i,b=Buffer.from(encoded.slice(i*1575000,(i+1)*1575000),'ascii');writeFileSync(join(root,name),b);parts.push({path:name,sha:oid(b),size:b.length})}
 const manifest={format:'base64-concatenated',source_repo:'PurpleDoubleD/locally-uncensored',source_commit:expectedSha,target:'migration/staged/locally-uncensored/'+path,expected_git_blob_sha1:oid(png),expected_bytes:png.length,base64_bytes:encoded.length,parts};
 const save=()=>writeFileSync(join(recovery,'manifest.json'),JSON.stringify(manifest));save();
 return {root,stage,recovery,png,manifest,save,expectedSha,expectedIndexSha256:hash('sha256',index)};
}
function absent(f){assert.equal(existsSync(join(f.stage,path)),false);assert.equal(existsSync(join(f.root,'.omega-stage-restore.lock')),false)}
function changePart(f,i,transform){const p=f.manifest.parts[i],file=join(f.root,p.path),b=transform(readFileSync(file));writeFileSync(file,b);p.sha=oid(b);p.size=b.length;f.save()}
test('MIG-003-C01 offline restore four original-sized chunks and strict stage; idempotent without chunks',t=>{const f=fixture(t),r=restoreStagedDocsFromRecovery(f);assert.equal(r.status,'complete');assert.equal(r.files,3);assert.deepEqual(r.restored,[path]);assert.deepEqual(readFileSync(join(f.stage,path)),f.png);assert.equal(prepareStage(f).status,'complete');rmSync(f.recovery,{recursive:true});assert.deepEqual(restoreStagedDocsFromRecovery(f).restored,[])});
test('MIG-003-C02 corrupt fragment rejected before publication',t=>{const f=fixture(t),p=join(f.root,f.manifest.parts[1].path),b=readFileSync(p);b[0]=b[0]===65?66:65;writeFileSync(p,b);assert.throws(()=>restoreStagedDocsFromRecovery(f));absent(f)});
test('MIG-003-C03 rejects path traversal, reordered parts and wrong source binding',t=>{const f=fixture(t),m=structuredClone(f.manifest);f.manifest.parts[0].path='../outside';f.save();assert.throws(()=>restoreStagedDocsFromRecovery(f));Object.assign(f.manifest,structuredClone(m));f.manifest.parts.reverse();f.save();assert.throws(()=>restoreStagedDocsFromRecovery(f));Object.assign(f.manifest,structuredClone(m));f.manifest.source_commit='b'.repeat(40);f.save();assert.throws(()=>restoreStagedDocsFromRecovery(f));absent(f)});
test('MIG-003-C04 malformed and noncanonical Base64 rejected despite matching part hash',t=>{const f=fixture(t);changePart(f,0,b=>{b[0]=32;return b});assert.throws(()=>restoreStagedDocsFromRecovery(f));absent(f)});
test('MIG-003-C05 correct fragment checksums cannot bypass pinned original SHA',t=>{const f=fixture(t);changePart(f,0,b=>{b[0]=b[0]===65?66:65;return b});assert.throws(()=>restoreStagedDocsFromRecovery(f));absent(f)});
test('MIG-003-C06 rejects symlink to otherwise valid chunk and symlinked recovery directory',t=>{const f=fixture(t),p=join(f.root,f.manifest.parts[0].path),other=join(f.root,'original');renameSync(p,other);symlinkSync(other,p);assert.throws(()=>restoreStagedDocsFromRecovery(f));rmSync(p);renameSync(other,p);const moved=join(f.root,'moved');renameSync(f.recovery,moved);symlinkSync(moved,f.recovery);assert.throws(()=>restoreStagedDocsFromRecovery(f));absent(f)});
test('MIG-003-C07 fail closed for absent GIF, missing chunk and corrupt existing stage',t=>{const f=fixture(t),gif=join(f.stage,'docs/demo.gif'),original=readFileSync(gif);rmSync(gif);assert.throws(()=>restoreStagedDocsFromRecovery(f));writeFileSync(gif,original);rmSync(join(f.root,f.manifest.parts[3].path));assert.throws(()=>restoreStagedDocsFromRecovery(f));writeFileSync(join(f.stage,'README.md'),'corrupt');assert.throws(()=>restoreStagedDocsFromRecovery(f));absent(f)});
test('MIG-003-C08 lock and existing mismatched target remain untouched',t=>{const f=fixture(t),lock=join(f.root,'.omega-stage-restore.lock');writeFileSync(lock,'held');assert.throws(()=>restoreStagedDocsFromRecovery(f));assert.equal(readFileSync(lock,'utf8'),'held');assert.equal(existsSync(join(f.stage,path)),false);rmSync(lock);writeFileSync(join(f.stage,path),'wrong');assert.throws(()=>restoreStagedDocsFromRecovery(f));assert.equal(readFileSync(join(f.stage,path),'utf8'),'wrong')});
test('MIG-003-C09 pinned index cannot be replaced by recovery manifest',t=>{const f=fixture(t);assert.throws(()=>restoreStagedDocsFromRecovery({...f,expectedIndexSha256:'0'.repeat(64)}));f.manifest.expected_git_blob_sha1='0'.repeat(40);f.save();assert.throws(()=>restoreStagedDocsFromRecovery(f));absent(f)});
