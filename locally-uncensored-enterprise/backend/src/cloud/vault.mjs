import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {lstatSync,realpathSync,openSync,readSync,closeSync,constants,fstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {validProvider} from './policy.mjs';
const deny=()=>{throw Error('Credential vault unavailable')};
const TENANT=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function privateStat(st,dir=false){if((dir?!st.isDirectory():!st.isFile()||st.nlink!==1)||(st.mode&0o077)!==0||!process.getuid||st.uid!==process.getuid())deny()}
function safeFile(path,dir=false){const abs=resolve(path);if(realpathSync(abs)!==abs)deny();privateStat(lstatSync(abs),dir);return abs}
function verifyFd(fd,path){const st=fstatSync(fd),at=lstatSync(path);privateStat(st);privateStat(at);if(st.dev!==at.dev||st.ino!==at.ino||realpathSync(path)!==path)deny();return st}
export class CredentialVault {
 #key;#db;
 constructor({directory,machineKeyFile}){
  const dir=safeFile(directory,true),key=safeFile(machineKeyFile);
  this.#key=Buffer.alloc(32);try{
   const fd=openSync(key,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);try{if(verifyFd(fd,key).size!==32)deny();let n=0;while(n<32){const k=readSync(fd,this.#key,n,32-n,null);if(!k)deny();n+=k}if(verifyFd(fd,key).size!==32)deny()}finally{closeSync(fd)}
   const dbPath=join(dir,'cloud.sqlite');for(const suffix of ['-journal','-wal','-shm']){try{safeFile(dbPath+suffix)}catch(e){if(e.code!=='ENOENT')throw e}}const f=openSync(dbPath,constants.O_CREAT|constants.O_RDWR|constants.O_NOFOLLOW|constants.O_NONBLOCK,0o600);try{verifyFd(f,dbPath)}finally{closeSync(f)}
   this.#db=new DatabaseSync(dbPath);this.#db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS credentials (tenant TEXT NOT NULL, provider TEXT NOT NULL, iv BLOB NOT NULL, ciphertext BLOB NOT NULL, tag BLOB NOT NULL, PRIMARY KEY(tenant,provider))');
  }catch(e){try{this.#db?.close()}finally{this.#key.fill(0)}throw e}
 }
 #validate(tenant,provider){if(typeof tenant!=='string'||!TENANT.test(tenant))deny();validProvider(provider)}
 set(tenant,provider,secret){this.#validate(tenant,provider);if(typeof secret!=='string'||secret.length<12||secret.length>4096||/[\x00-\x1f\x7f]/.test(secret))deny();const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.#key,iv);cipher.setAAD(Buffer.from(tenant+':'+provider+':v1'));const ciphertext=Buffer.concat([cipher.update(secret,'utf8'),cipher.final()]);const tag=cipher.getAuthTag();this.#db.prepare('INSERT INTO credentials (tenant,provider,iv,ciphertext,tag) VALUES (?,?,?,?,?) ON CONFLICT (tenant,provider) DO UPDATE SET iv=excluded.iv,ciphertext=excluded.ciphertext,tag=excluded.tag').run(tenant,provider,iv,ciphertext,tag)}
 has(tenant,provider){this.#validate(tenant,provider);return !!this.#db.prepare('SELECT 1 FROM credentials WHERE tenant=? AND provider=?').get(tenant,provider)}
 remove(tenant,provider){this.#validate(tenant,provider);this.#db.prepare('DELETE FROM credentials WHERE tenant=? AND provider=?').run(tenant,provider)}
 async using(tenant,provider,run){this.#validate(tenant,provider);if(typeof run!=='function')deny();const v=this.#db.prepare('SELECT iv,ciphertext,tag FROM credentials WHERE tenant=? AND provider=?').get(tenant,provider);if(!v)deny();try{const decipher=createDecipheriv('aes-256-gcm',this.#key,v.iv);decipher.setAAD(Buffer.from(tenant+':'+provider+':v1'));decipher.setAuthTag(v.tag);const content=Buffer.concat([decipher.update(v.ciphertext),decipher.final()]);try{return await run(content.toString('utf8'))}finally{content.fill(0)}}catch{deny()}}
 close(){try{this.#db.close()}finally{this.#key.fill(0)}}
}
