import {DatabaseSync} from 'node:sqlite';
import {resolve,dirname} from 'node:path';
import {lstatSync,realpathSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
import {MediaQueue} from './media-queue.mjs';
import {buildImageWorkflow} from './image-runner.mjs';
import {inspectHistory} from './media-ops.mjs';
import {recoverComfy} from './media-scheduler.mjs';
import {purge,migrateQueued,reconcile,listModels} from './media-maintenance.mjs';
const [op,...args]=process.argv.slice(2),ctl=new AbortController(),stop=()=>ctl.abort();let q,legacy;const emit=v=>console.log(JSON.stringify(v));const deny=()=>{throw Error('DENIED')};function legacyOpen(path){const p=resolve(path),s=lstatSync(p),d=lstatSync(dirname(p));if(realpathSync(p)!==p||!s.isFile()||s.nlink!==1||s.uid!==process.getuid()||s.mode&0o077||!d.isDirectory()||d.uid!==process.getuid()||d.mode&0o077||p===resolve(process.env.OMEGA_MEDIA_QUEUE_DIR,'media-jobs.sqlite'))deny();return new DatabaseSync(p,{readOnly:true})}
process.on('SIGINT',stop);process.on('SIGTERM',stop);try{if(op==='--models'&&args.length===2){emit(await listModels(Number(args[0]),args[1],{signal:ctl.signal}))}else{if(!process.env.OMEGA_MEDIA_QUEUE_DIR||process.env.OMEGA_IMAGE_QUEUE_DIR)deny();q=new MediaQueue(process.env.OMEGA_MEDIA_QUEUE_DIR);if(op==='--purge'&&args.length===2&&args[1]==='--approve-delete')emit({purged:purge(q.db,args[0],true)});else if(op==='--migrate-queued'&&args.length===3&&args[2]==='--legacy-stopped-and-idle'){legacy=legacyOpen(args[0]);emit(migrateQueued(legacy,q,buildImageWorkflow,Number(args[1]),true))}else if(op==='--supervise'&&args.length===0){while(!ctl.signal.aborted){emit(await reconcile(q,{inspect:inspectHistory,recover:recoverComfy,signal:ctl.signal}));await sleep(15000,undefined,{signal:ctl.signal})}}else deny()}}catch(e){if(!ctl.signal.aborted){console.error('MEDIA_MAINTENANCE_FAILED');process.exitCode=1}}finally{legacy?.close();q?.close();process.off('SIGINT',stop);process.off('SIGTERM',stop)}
