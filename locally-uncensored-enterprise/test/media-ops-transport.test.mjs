import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {watchProgress} from '../apps/web/media-ops.mjs';
const id='12345678-1234-4234-8234-123456789abc';
const run=promisify(execFile);
async function listen(t,s){await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>s.close(r)));return s.address().port}
function frame(data){const b=Buffer.from(data);if(b.length>125)throw Error('fixture too large');return Buffer.concat([Buffer.from([0x81,b.length]),b])}
test('MO-08 real WebSocket handshake, correlated frame and close',async t=>{const server=createServer();let peer;server.on('upgrade',(req,socket)=>{peer=socket;assert.equal(req.url,'/ws?clientId='+id);const accept=createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');socket.on('data',()=>{});socket.on('error',()=>{})});const port=await listen(t,server);t.after(()=>peer?.destroy());let resolve;const seen=new Promise(r=>resolve=r);const stop=await watchProgress(port,id,resolve);try{assert.ok(peer);peer.write(frame(JSON.stringify({type:'progress',data:{prompt_id:id,value:1,max:3}})));assert.deepEqual(await Promise.race([seen,new Promise((_,reject)=>{const tm=setTimeout(()=>reject(Error('no event')),1000);tm.unref()})]),{type:'progress',value:1,max:3,node:null})}finally{stop();peer?.destroy()}});
test('MO-09 real CLI subprocess uses bounded HTTP telemetry and lists families',async t=>{const server=createServer((req,res)=>{res.end(JSON.stringify(req.url==='/system_stats'?{devices:[{type:'cuda',vram_total:8*1048576,vram_free:4*1048576}]}:{queue_running:[],queue_pending:[]}))});const port=await listen(t,server);const cli=new URL('../apps/web/media-ops-cli.mjs',import.meta.url).pathname;const v=await run(process.execPath,[cli,'--telemetry',String(port)],{timeout:3000});assert.deepEqual(JSON.parse(v.stdout),{totalMiB:8,freeMiB:4,temperatureC:null,utilization:null,idle:true});const f=await run(process.execPath,[cli,'--families'],{timeout:3000});assert.deepEqual(Object.keys(JSON.parse(f.stdout)),['wan','ltx','hunyuan','animatediff']);await assert.rejects(run(process.execPath,[cli,'--telemetry','0'],{timeout:3000}),e=>e.code===1)});
