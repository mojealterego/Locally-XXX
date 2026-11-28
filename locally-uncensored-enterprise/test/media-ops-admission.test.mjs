import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {MediaQueue} from '../apps/web/media-queue.mjs';
const id=n=>'12345678-1234-4234-8234-123456789ab'+n;
test('MO-10 atomic VRAM admission, FIFO and legacy claim compatibility',()=>{const dir=mkdtempSync(join(tmpdir(),'media-ops-'));let a,b;try{a=new MediaQueue(dir,()=>100);b=new MediaQueue(dir,()=>100);const wf=a.register({id:'wan-test',kind:'video',minVram:4096,promptNode:'1',outputNode:'2',outputKey:'videos',graph:{'1':{class_type:'Text',inputs:{text:''}},'2':{class_type:'Save',inputs:{video:['1',0]}}}});a.worker({id:'small',port:8188,vram:8192,enabled:true});a.worker({id:'large',port:8189,vram:16384,enabled:true});a.enqueue({id:id(1),workflow:wf,prompt:'one'});a.enqueue({id:id(2),workflow:wf,prompt:'two'});assert.equal(a.claimNext(new Map()),null);assert.throws(()=>a.claimNext(new Map([['small',NaN]])));assert.equal(a.list().jobs[0].status,'QUEUED');const c=a.claimNext(new Map([['small',2048],['large',8192]]));assert.equal(c.worker.id,'large');assert.equal(c.id,id(1));assert.equal(b.claimNext(new Map([['large',8192]])),null);assert.equal(b.claimNext().worker.id,'small');assert.equal(a.list().jobs[1].status,'RUNNING')}finally{b?.close();a?.close();rmSync(dir,{recursive:true,force:true})}});
