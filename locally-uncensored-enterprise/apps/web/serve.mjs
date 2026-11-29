import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {handleLocalToolsHttp} from './devsuite-http.mjs';
import {handlePdfHttp} from './pdf-http.mjs';
import {handleChatHttp} from './chat-http.mjs';
import {handleTrainingHttp} from './training-http.mjs';
import {handleStorageHttp} from './storage-http.mjs';
import {handleImageHttp} from './image-http.mjs';
import {handleImageQueueHttp} from './image-queue-http.mjs';
import {handleMediaQueue,getLocalMediaQueue} from './media-queue.mjs';
import {handleEngineHttp} from './engine-policy.mjs';
import {DeviceReadGate,createDeviceReadHandler} from './device-read-gate.mjs';
import {readPrivateConfig} from './service-read-runtime.mjs';
import {readTelemetry} from './media-ops.mjs';
import {handleMaintenance} from './media-maintenance.mjs';
import {handleVideoHttp} from './video-http.mjs';
import {handleRegistryHttp} from './registry-http.mjs';
import {handleMobileHttp} from './mobile-http.mjs';
import {handleOmegaStudioHttp} from './omega-studio-http.mjs';
import {createServiceReadHandler} from './service-read-http.mjs';
import {loadReadRuntime} from './service-read-runtime.mjs';
import {Oidc,Permit} from '../../backend/src/auth/security.mjs';
let readRuntime;
const handleServiceRead=createServiceReadHandler({runtime:()=>readRuntime??(readRuntime=loadReadRuntime(process.env,{Oidc,Permit}))});
import {handleStudioHttp} from './studio-http.mjs';
import {handleMediaPreviewHttp} from './media-preview-http.mjs';
import {handleModelsHttp} from './models-http.mjs';
import {handleModelEvalHttp} from './model-eval-http.mjs';
import {handleKnowledgeHttp} from './knowledge-http.mjs';
import {handleComputeHttp} from './compute-http.mjs';
import {handleExperimentHttp} from './experiment-http.mjs';
const files={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.mjs':'app.mjs','/modules/catalog.mjs':'modules/catalog.mjs','/modules/workspace.mjs':'modules/workspace.mjs','/modules/review-client.mjs':'modules/review-client.mjs','/modules/builder.mjs':'modules/builder.mjs','/modules/codespace-bundle.mjs':'modules/codespace-bundle.mjs','/modules/integration-browser.mjs':'modules/integration-browser.mjs','/modules/catalog-index.mjs':'modules/catalog-index.mjs','/modules/enterprise-utilities.mjs':'modules/enterprise-utilities.mjs','/modules/catalog-browser.mjs':'modules/catalog-browser.mjs','/modules/json-tools.mjs':'modules/json-tools.mjs','/modules/json-inspect.mjs':'modules/json-inspect.mjs','/modules/raster-pdf.mjs':'modules/raster-pdf.mjs','/modules/pricing.mjs':'modules/pricing.mjs','/modules/converter.mjs':'modules/converter.mjs','/modules/awesome-local-llm.md':'modules/awesome-local-llm.md','/modules/cloud-ui.mjs':'modules/cloud-ui.mjs','/modules/awesome-browser.mjs':'modules/awesome-browser.mjs','/modules/definitions.mjs':'modules/definitions.mjs','/modules/devsuite-browser.mjs':'modules/devsuite-browser.mjs','/modules/pdf-browser.mjs':'modules/pdf-browser.mjs','/modules/chat-browser.mjs':'modules/chat-browser.mjs','/modules/training-browser.mjs':'modules/training-browser.mjs','/modules/operations-browser.mjs':'modules/operations-browser.mjs','/modules/storage-browser.mjs':'modules/storage-browser.mjs','/modules/photo-browser.mjs':'modules/photo-browser.mjs','/modules/audio-browser.mjs':'modules/audio-browser.mjs','/modules/game-browser.mjs':'modules/game-browser.mjs','/modules/image-browser.mjs':'modules/image-browser.mjs','/modules/image-queue-browser.mjs':'modules/image-queue-browser.mjs','/modules/video-browser.mjs':'modules/video-browser.mjs','/modules/media-queue-browser.mjs':'modules/media-queue-browser.mjs','/modules/media-command-browser.mjs':'modules/media-command-browser.mjs','/modules/media-graph.mjs':'modules/media-graph.mjs','/modules/engine-voice-browser.mjs':'modules/engine-voice-browser.mjs','/modules/registry-browser.mjs':'modules/registry-browser.mjs','/modules/mobile-browser.mjs':'modules/mobile-browser.mjs','/modules/omega-studio-browser.mjs':'modules/omega-studio-browser.mjs','/modules/contracts.mjs':'modules/contracts.mjs','/modules/narrative.mjs':'modules/narrative.mjs','/modules/playtest.mjs':'modules/playtest.mjs','/modules/service-read-browser.mjs':'modules/service-read-browser.mjs','/modules/audio.mjs':'modules/audio.mjs','/modules/photo.mjs':'modules/photo.mjs','/modules/studio-browser.mjs':'modules/studio-browser.mjs','/modules/media-browser.mjs':'modules/media-browser.mjs','/modules/models-browser.mjs':'modules/models-browser.mjs','/modules/model-eval-browser.mjs':'modules/model-eval-browser.mjs','/modules/knowledge-browser.mjs':'modules/knowledge-browser.mjs','/modules/compute-browser.mjs':'modules/compute-browser.mjs','/modules/experiment-browser.mjs':'modules/experiment-browser.mjs'};
let deviceRuntime;
const getDeviceRuntime=()=>{if(!process.env.OMEGA_DEVICE_READ_CONFIG)return null;if(!deviceRuntime){const e=process.env,devices=JSON.parse(readPrivateConfig(e.OMEGA_DEVICE_READ_CONFIG)),oidc=new Oidc({issuer:e.OMEGA_OIDC_ISSUER,audience:e.OMEGA_OIDC_AUDIENCE,client:e.OMEGA_OIDC_CLIENT}),permit=new Permit({url:e.OMEGA_PDP_URL,apiKey:readPrivateConfig(e.OMEGA_PDP_KEY_FILE).trim()}),gate=new DeviceReadGate({directory:e.OMEGA_DEVICE_READ_DIR,devices,authorize:(p,r)=>permit.allowed(p,p.tenant,'read','gpu-'+r)});deviceRuntime={oidc,gate};process.once('exit',()=>gate.close())}return deviceRuntime};
const handleDeviceRead=createDeviceReadHandler({runtime:getDeviceRuntime,read:async id=>{const q=getLocalMediaQueue(),w=q?.list().workers.find(x=>x.id===id);if(!w)throw Error('Unavailable');return {id,enabled:Boolean(w.enabled),occupied:Boolean(w.occupied),telemetry:await readTelemetry(w.port)}}});
const port=Number(process.env.WEB_PORT??4173),reviewPort=Number(process.env.REVIEW_PORT??3001),cloudPort=Number(process.env.CLOUD_PORT??3002),auditPort=Number(process.env.AUDIT_PORT??3003);
if(![port,reviewPort,cloudPort,auditPort].every(p=>Number.isInteger(p)&&p>0&&p<=65535)||new Set([port,reviewPort,cloudPort,auditPort]).size!==4)throw Error('Invalid port configuration');
if(process.env.OMEGA_MEDIA_QUEUE_DIR&&process.env.OMEGA_IMAGE_QUEUE_DIR)throw Error('Conflicting media queue modes');
const reviewRoutes=new Set(['/api/reviews/get','/api/reviews/submit','/api/reviews/decide']);
const cloudRoutes=new Set(['/api/cloud/credential','/api/cloud/forget','/api/cloud/status','/api/cloud/approve','/api/cloud/stream']);
const auditRoutes=new Set(['/api/audit/list','/api/audit/stream']);
const server=createServer({requestTimeout:15000,headersTimeout:5000,maxHeaderSize:24576},async(req,res)=>{
 res.setHeader('x-content-type-options','nosniff');res.setHeader('cache-control','no-store');res.setHeader('referrer-policy','no-referrer');res.setHeader('x-frame-options','DENY');
 const fail=n=>{if(res.headersSent)res.destroy();else{res.statusCode=n;res.end('Request unavailable')}};
 try{
  if(req.method==='GET'&&Object.hasOwn(files,req.url)){
   const f=files[req.url];res.setHeader('content-type',f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.css')?'text/css; charset=utf-8':f.endsWith('.md')?'text/plain; charset=utf-8':'text/javascript; charset=utf-8');res.end(await readFile(new URL('dist/'+f,import.meta.url)));return;
  }
  if(await handleLocalToolsHttp(req,res,port))return;
  if(await handlePdfHttp(req,res,port))return;
  if(await handleChatHttp(req,res,port))return;
  if(await handleTrainingHttp(req,res,port))return;
  if(await handleStorageHttp(req,res,port))return;
  if(await handleMaintenance(req,res,port,getLocalMediaQueue))return;
  if(await handleDeviceRead(req,res,port))return;
  if(await handleEngineHttp(req,res,port))return;
  if(await handleMediaQueue(req,res,port))return;
  if(await handleImageQueueHttp(req,res,port))return;
  if(await handleImageHttp(req,res,port))return;
  if(await handleVideoHttp(req,res,port))return;
  if(await handleRegistryHttp(req,res,port))return;
  if(await handleMobileHttp(req,res,port))return;
  if(await handleOmegaStudioHttp(req,res,port))return;
  if(await handleServiceRead(req,res,port))return;
  if(await handleStudioHttp(req,res,port))return;
  if(await handleMediaPreviewHttp(req,res,port))return;
  if(await handleModelsHttp(req,res,port))return;
  if(await handleModelEvalHttp(req,res,port))return;
  if(await handleKnowledgeHttp(req,res,port))return;
  if(await handleComputeHttp(req,res,port))return;
  if(await handleExperimentHttp(req,res,port))return;
  const cloud=cloudRoutes.has(req.url),review=reviewRoutes.has(req.url),audit=auditRoutes.has(req.url);
  if(req.method!=='POST'||(!cloud&&!review&&!audit))return fail(404);
  if(req.headers.origin!==`http://127.0.0.1:${port}`&&req.headers.origin!==`http://localhost:${port}`)return fail(403);
  if(!/^Bearer [A-Za-z0-9_.-]+$/.test(req.headers.authorization??'')||req.headers['content-type']!=='application/json')return fail(401);
  let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>(audit?4096:cloud?73728:16384))return fail(413);chunks.push(c)}
  const url=`http://127.0.0.1:${cloud?cloudPort:audit?auditPort:reviewPort}${req.url}`;
  const ctl=new AbortController();const abort=()=>ctl.abort();res.once('close',abort);
  try{
   const upstream=await fetch(url,{method:'POST',headers:{authorization:req.headers.authorization,'content-type':'application/json',origin:req.headers.origin},body:Buffer.concat(chunks),redirect:'error',signal:AbortSignal.any([ctl.signal,AbortSignal.timeout(cloud?90000:audit&&req.url==='/api/audit/stream'?65000:10000)])});
   if(!upstream.ok)return fail(upstream.status);
   if((cloud&&req.url==='/api/cloud/stream')||(audit&&req.url==='/api/audit/stream')){
    if(!upstream.headers.get('content-type')?.startsWith('text/event-stream'))return fail(502);
    res.statusCode=200;res.setHeader('content-type','text/event-stream; charset=utf-8');res.setHeader('x-accel-buffering','no');
    const reader=upstream.body.getReader();let size=0;
    try{while(!res.destroyed){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2097152){await reader.cancel();return fail(502)}if(!res.write(value))await new Promise((resolve,reject)=>{res.once('drain',resolve);res.once('close',()=>reject(Error('closed')))});}}finally{reader.releaseLock()}
    if(!res.destroyed)res.end();return;
   }
   const reader=upstream.body.getReader();let size=0;const out=[];
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1048576){await reader.cancel();return fail(502)}out.push(value)}}finally{reader.releaseLock()}
   res.statusCode=upstream.status;res.setHeader('content-type','application/json; charset=utf-8');res.end(Buffer.concat(out));
  }finally{res.off('close',abort)}
 }catch{fail(502)}
});
server.maxConnections=32;server.listen(port,'127.0.0.1');
