import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {DeviceReadGate,requestBytes,createDeviceReadHandler} from '../apps/web/device-read-gate.mjs';
import {dependencyInventory} from '../integrations/src/dependency-inventory.mjs';
import {jpegPdf} from '../integrations/src/raster-pdf.mjs';
import {strictJson,canonicalJson,jsonPointer} from '../integrations/src/json-inspect.mjs';
const tenant='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const p={tenant,subject:'owner',expires:1100};
const nonce='0123456789abcdef0123456789abcdef';
const {privateKey,publicKey}=generateKeyPairSync('ed25519');
function gate(t,allow=async()=>true){const dir=mkdtempSync(join(tmpdir(),'ztna-'));const g=new DeviceReadGate({directory:dir,devices:[{id:'phone',tenant,subject:'owner',key:publicKey.export({type:'spki',format:'pem'}),resources:['gpu-a']}],authorize:allow,clock:()=>1000});t.after(()=>{g.close();rmSync(dir,{recursive:true,force:true})});return g}
function req(over={}){const q={device:'phone',resource:'gpu-a',nonce,stamp:1000,...over};return {...q,signature:sign(null,requestBytes(p,q),privateKey).toString('base64url')}}
test('ZT-01 device signature, policy, durable replay exclusion',async t=>{const g=gate(t);assert.equal(await g.check(p,req()),true);await assert.rejects(g.check(p,req()));assert.equal(g.db.prepare('SELECT count(*) n FROM device_audit').get().n,1)});
test('ZT-02 expired principal, resource substitution, denied PDP and revoked device',async t=>{const g=gate(t);await assert.rejects(g.check({...p,expires:1000},req()));await assert.rejects(g.check(p,{...req(),resource:'gpu-b'}));await assert.rejects(g.check({...p,tenant:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'},req()));g.revoke('phone');await assert.rejects(g.check(p,req()));const no=gate(t,async()=>false);await assert.rejects(no.check(p,req()))});
test('SB-01 manifest inventory deterministic, no false resolved version or license',()=>{const inputs=[{path:'b/package.json',manifest:{name:'b',dependencies:{express:'^4.0.0'}}},{path:'a/package.json',manifest:{name:'a',license:'MIT',devDependencies:{typescript:'5.8.3'}}}];const a=dependencyInventory(inputs);assert.deepEqual(a,dependencyInventory(inputs.reverse()));assert.equal(a.resolution,'unresolved-manifests');assert.equal(a.packages[0].dependencies[0].range,'5.8.3');assert.equal(a.packages[1].license,null);assert.throws(()=>dependencyInventory([inputs[0],inputs[0]]))});
test('CV-01 JPEG PDF has correct xref and dimensions; malformed JPEG denied',()=>{const jpg=Buffer.from('ffd8ffc00011080002000303011100021100031100ffd9','hex');const pdf=Buffer.from(jpegPdf(jpg,3,2));const s=pdf.toString('latin1'),offset=Number(/startxref\n(\d+)/.exec(s)[1]);assert.equal(s.slice(offset,offset+4),'xref');assert.match(s,/\/Width 3 \/Height 2/);assert.throws(()=>jpegPdf(jpg,2,3));assert.throws(()=>jpegPdf(Buffer.from('bad'),3,2))});
test('JS-01 rejects duplicate escaped keys, unsafe numbers, prototype keys and syntax',()=>{for(const s of ['{"a":1,"\\u0061":2}','1e999','9007199254740993','{"__proto__":1}','[1,]'])assert.throws(()=>strictJson(s));assert.deepEqual(strictJson('{"a":[1,true,null]}'),{a:[1,true,null]})});
test('JS-02 stable canonical JSON and RFC6901 pointer semantics',()=>{assert.equal(canonicalJson('{"z":0,"a":{"b":2,"a":1}}'),'{"a":{"a":1,"b":2},"z":0}\n');assert.equal(jsonPointer('{"a/b":{"~key":[false]}}','/a~1b/~0key/0'),false);for(const p of ['/a~2b','/a~1b/~0key/00','/missing'])assert.throws(()=>jsonPointer('{"a/b":{"~key":[false]}}',p))});
import {createServer} from 'node:http';
test('ZT-03 actual HTTP read boundary, origin and bearer checks',async t=>{const g=gate(t);const h=createDeviceReadHandler({runtime:()=>({gate:g,oidc:{verify:async token=>{if(token!=='token')throw Error();return {...p,expires:Math.floor(Date.now()/1000)+60}}}}),read:async id=>({id})});const s=createServer((req,res)=>h(req,res,s.address().port));await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>s.close(r)));const url='http://127.0.0.1:'+s.address().port;const call=(origin,token)=>fetch(url+'/api/local/device/read',{method:'POST',headers:{origin,authorization:'Bearer '+token,'content-type':'application/json','x-omega-device':'1'},body:JSON.stringify(req())});assert.equal((await call('http://evil.test','token')).status,403);assert.equal((await call(url,'wrong')).status,401);const r=await call(url,'token');assert.equal(r.status,200);assert.deepEqual(await r.json(),{id:'gpu-a'});assert.equal((await call(url,'token')).status,403)});
