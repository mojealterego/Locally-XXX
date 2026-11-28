import {recordProgress} from './media-maintenance.mjs';
import {readTelemetry,eligibleWorkers,checkWorkflow,inspectHistory,watchProgress,sshArgs,families} from './media-ops.mjs';
import {openSync,readSync,closeSync,fstatSync,lstatSync,realpathSync,constants} from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const args=process.argv.slice(2),ctl=new AbortController(),stop=()=>ctl.abort();
const deny=()=>{throw Error('MEDIA_OPS_DENIED')};
const integer=(s,min,max)=>{if(typeof s!=='string'||!/^\d{1,7}$/.test(s))deny();const n=Number(s);if(n<min||n>max)deny();return n};
function file(path,secret=false){const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);try{const st=fstatSync(fd);if(!st.isFile()||st.size>131072||secret&&(st.uid!==process.getuid()||(st.mode&0o077)||st.nlink!==1))deny();const b=Buffer.alloc(131073);let n=0;while(n<b.length){const k=readSync(fd,b,n,b.length-n,null);if(!k)break;n+=k}if(n>131072)deny();return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(0,n)))}finally{closeSync(fd)}}
function trustedFile(path,secret=false){const s=lstatSync(path);if(realpathSync(path)!==path||!s.isFile()||s.nlink!==1||![0,process.getuid()].includes(s.uid)||s.mode&(secret?0o077:0o022))deny()}
const emit=value=>console.log(JSON.stringify(value));
async function tunnel(path){const c=file(path,true),argv=sshArgs(c),bin=process.env.OMEGA_SSH_BIN??'/usr/bin/ssh';if(!bin.startsWith('/'))deny();trustedFile(c.key,true);trustedFile(c.knownHosts);trustedFile(bin);if(ctl.signal.aborted)deny();const child=spawn(bin,['-o','ConnectTimeout=10',...argv],{shell:false,stdio:['ignore','inherit','inherit'],env:{PATH:'/usr/bin:/bin',LANG:'C',HOME:process.env.HOME??'/nonexistent'}});const kill=()=>child.kill('SIGTERM');ctl.signal.addEventListener('abort',kill,{once:true});try{await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',(code,signal)=>code===0||ctl.signal.aborted&&signal==='SIGTERM'?resolve():reject(Error('SSH_EXIT')));if(ctl.signal.aborted)kill()})}finally{ctl.signal.removeEventListener('abort',kill)}}
let q;process.on('SIGINT',stop);process.on('SIGTERM',stop);
try{const [op,...a]=args;
 if(op==='--families'&&a.length===0)emit(families);
 else if(op==='--telemetry'&&a.length===1)emit(await readTelemetry(integer(a[0],1,65535),{signal:ctl.signal}));
 else if(op==='--tunnel'&&a.length===1)await tunnel(a[0]);
 else if(['--manage','--register','--inspect','--recover-success'].includes(op)){
  if(!process.env.OMEGA_MEDIA_QUEUE_DIR||process.env.OMEGA_IMAGE_QUEUE_DIR)deny();const {MediaQueue,runComfy}=await import('./media-queue.mjs');const {MediaScheduler,recoverComfy}=await import('./media-scheduler.mjs');q=new MediaQueue(process.env.OMEGA_MEDIA_QUEUE_DIR);
  if(op==='--register'&&a.length===3){const [family,path,port]=a,spec=file(path),signal=AbortSignal.any([ctl.signal,AbortSignal.timeout(30000)]);const count=await checkWorkflow(integer(port,1,65535),spec,family,{signal});signal.throwIfAborted();emit({digest:q.register(spec),checkedNodes:count,family})}
  else if((op==='--inspect'||op==='--recover-success')&&a.length===1){const c=q.recoveryClaim(a[0]);if(!c)deny();const status=await inspectHistory(c.worker.port,c.id,{signal:ctl.signal});const recovered=op==='--recover-success'&&status==='SUCCESS_RECORDED'?await recoverComfy(q,c.id,{signal:ctl.signal}):false;emit({id:c.id,status,recovered});if(op==='--recover-success'&&!recovered)process.exitCode=2}
  else if(op==='--manage'&&a.length===2&&a[0]==='--approve-all-queued'){const maxParallel=integer(a[1],1,16);let caps=new Map();const adapter={claimNext:()=>q.claimNext(caps),complete:(...v)=>q.complete(...v),unknown:(...v)=>q.unknown(...v)};const runner=async(c,{signal})=>{let close=()=>{},last=0;try{try{close=await watchProgress(c.worker.port,c.id,event=>{const now=Date.now();if(event.type==='progress'&&now-last<250)return;last=now;recordProgress(q.db,c.id,event,now);emit({job:c.id,worker:c.worker.id,...event})},{signal})}catch{}signal.throwIfAborted();return await runComfy(c,{signal})}finally{close()}};const scheduler=new MediaScheduler(adapter,{runner,maxParallel});try{while(!ctl.signal.aborted){caps=await eligibleWorkers(q.list().workers,{signal:ctl.signal,requireTemperature:process.env.OMEGA_MEDIA_REQUIRE_TEMPERATURE==='1'});if(ctl.signal.aborted)break;scheduler.tick();await sleep(1000,undefined,{signal:ctl.signal})}}catch(e){if(!ctl.signal.aborted||e.name!=='AbortError')throw e}finally{await scheduler.stop({abort:true})}}
  else deny();
 }else deny();
}catch{console.error('MEDIA_OPS_FAILED');process.exitCode=1}finally{process.off('SIGINT',stop);process.off('SIGTERM',stop);q?.close()}
