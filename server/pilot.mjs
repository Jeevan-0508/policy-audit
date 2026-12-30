import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID,timingSafeEqual,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
import {mkdir,chmod,readFile,stat,realpath} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {verifyCompanion} from './companion.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
const ROLE=new Set(['admin','operator','auditor']);
const maxBody=14_000_000;
const LIMITS='Local pilot: role-token authentication, operator-managed encrypted source storage, operator-assigned source binding and hash-chain consistency; not production identity/KMS, independent custody or legal certification.';
function boundedText(v,max){return typeof v==='string'&&v.trim().length>0&&v.trim().length<=max;}
function send(res,status,value){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(value));}
function validatePrincipals(principals){
 if(!Array.isArray(principals)||!principals.length||principals.length>100||!principals.some(p=>p.role==='admin'))throw new Error('Configured principals with an administrator are required.');
 if(principals.some(p=>!boundedText(p.id,160)||!ROLE.has(p.role)||!(/^[a-f0-9]{64}$/).test(p.tokenSha256)))throw new Error('Invalid configured principal.');
 if(new Set(principals.map(p=>p.id)).size!==principals.length||new Set(principals.map(p=>p.tokenSha256)).size!==principals.length)throw new Error('Principal IDs and token digests must be unique.');
 return principals.map(p=>({...p}));
}
function authenticate(req,principals){
 const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization??'');
 if(!match)return null;
 const supplied=Buffer.from(hash(match[1]),'hex');
 return principals.find(p=>timingSafeEqual(supplied,Buffer.from(p.tokenSha256,'hex')))??null;
}
async function body(req){
 if((req.headers['content-type']??'').split(';')[0]!=='application/json')throw Object.assign(new Error('JSON required.'),{status:415});
 if(Number(req.headers['content-length']??0)>maxBody)throw Object.assign(new Error('Request too large.'),{status:413});
 const chunks=[];let size=0;
 for await(const part of req){size+=part.length;if(size>maxBody)throw Object.assign(new Error('Request too large.'),{status:413});chunks.push(part);}
 try{const parsed=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error();return parsed;}
 catch{throw Object.assign(new Error('Invalid JSON.'),{status:400});}
}
function decodeArtifact(v){
 if(typeof v!=='string'||v.length>13_333_340||!(/^[A-Za-z0-9+/]+={0,2}$/).test(v)||v.length%4!==0)throw Object.assign(new Error('Invalid bounded base64 artifact.'),{status:400});
 const bytes=Buffer.from(v,'base64');if(bytes.toString('base64')!==v)throw Object.assign(new Error('Invalid base64 artifact.'),{status:400});return bytes;
}
export async function createPilot(config){
 const principals=validatePrincipals(config.principals);
 if(!Buffer.isBuffer(config.storageKey)||config.storageKey.length!==32)throw new Error('A separate 32-byte storage encryption key is required.');
 const key=Buffer.from(config.storageKey);
 const encrypt=(bytes,context)=>{const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(context));return Buffer.concat([iv,cipher.update(bytes),cipher.final(),cipher.getAuthTag()]);};
 const decrypt=(bytes,context)=>{const b=Buffer.from(bytes);if(b.length<28)throw new Error('Invalid encrypted record.');const decipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));decipher.setAAD(Buffer.from(context));decipher.setAuthTag(b.subarray(b.length-16));return Buffer.concat([decipher.update(b.subarray(12,b.length-16)),decipher.final()]);};

 if(!config.dataDir)throw new Error('Explicit private data directory is required.');
 await mkdir(config.dataDir,{recursive:true,mode:0o700});
 if(process.platform!=='win32')await chmod(config.dataDir,0o700);
 const dbPath=join(await realpath(config.dataDir),'policy-audit.sqlite');
 const staticRoot=config.distDir?await realpath(config.distDir):null;
 if(staticRoot&&resolve(dbPath).startsWith(staticRoot+sep))throw new Error('Private data directory must not be within public static assets.');
 const db=new DatabaseSync(dbPath);
 if(process.platform!=='win32')await chmod(dbPath,0o600);
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS systems(id TEXT PRIMARY KEY, metadata BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS access(system_id TEXT NOT NULL REFERENCES systems(id),principal_id TEXT NOT NULL,role TEXT NOT NULL,PRIMARY KEY(system_id,principal_id));
 CREATE TABLE IF NOT EXISTS observations(system_id TEXT NOT NULL REFERENCES systems(id),kind TEXT NOT NULL,source_hash TEXT NOT NULL,payload TEXT NOT NULL,source_bytes BLOB NOT NULL,PRIMARY KEY(system_id,kind,source_hash));
 CREATE TABLE IF NOT EXISTS audit(system_id TEXT NOT NULL REFERENCES systems(id),seq INTEGER NOT NULL,payload TEXT NOT NULL,previous_hash TEXT NOT NULL,event_hash TEXT NOT NULL,PRIMARY KEY(system_id,seq));`);

 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 const getSystem=id=>{const row=db.prepare('SELECT metadata FROM systems WHERE id=?').get(id);return row?JSON.parse(decrypt(row.metadata,'system:'+id).toString('utf8')):null;};
 const rights=(id,p)=>{if(p.role==='admin')return 'admin';const membership=db.prepare('SELECT role FROM access WHERE system_id=? AND principal_id=?').get(id,p.id)?.role;return membership===p.role?membership:null;};
 function append(id,actor,action,detail){
  const prev=db.prepare('SELECT seq,event_hash FROM audit WHERE system_id=? ORDER BY seq DESC LIMIT 1').get(id);
  const seq=(prev?.seq??0)+1,previous=prev?.event_hash??'GENESIS';
  const payload=JSON.stringify({systemId:id,sequence:seq,actor,action,detail,recordedAt:new Date().toISOString()});
  db.prepare('INSERT INTO audit VALUES(?,?,?,?,?)').run(id,seq,payload,previous,hash(previous+'\n'+payload));
 }
 function summary(id){
  const system=getSystem(id);
  const rows=db.prepare('SELECT kind,source_hash,payload,source_bytes FROM observations WHERE system_id=? ORDER BY kind,source_hash').all(id);
  const events=db.prepare('SELECT seq,payload,previous_hash,event_hash FROM audit WHERE system_id=? ORDER BY seq').all(id);
  let previous='GENESIS',valid=events.length>0,seq=0;const accounted=new Map();
  for(const event of events){
   seq++;
   if(event.seq!==seq||event.previous_hash!==previous||event.event_hash!==hash(previous+'\n'+event.payload))valid=false;
   try{const parsed=JSON.parse(event.payload);if(parsed.systemId!==id||parsed.sequence!==seq)valid=false;if(parsed.action==='system.created'&&parsed.detail.metadataDigest!==hash(JSON.stringify(system)))valid=false;if(parsed.action==='companion.recorded')accounted.set(parsed.detail.kind+':'+parsed.detail.sourceSha256,parsed.detail.observationDigest);}
   catch{valid=false;}previous=event.event_hash;
  }
  for(const row of rows)if(accounted.get(row.kind+':'+row.source_hash)!==hash(row.payload)||hash(decrypt(row.source_bytes,'source:'+id+':'+row.kind+':'+row.source_hash))!==row.source_hash)valid=false;
  if(accounted.size!==rows.length)valid=false;
  return {system,observations:rows.map(r=>JSON.parse(r.payload)),auditIntegrity:valid?'CONSISTENT':'INCONSISTENT',eventCount:events.length,headDigest:previous,limitations:LIMITS};
 }
 async function staticFile(req,res,path){
  if(!staticRoot||req.method!=='GET'||(!path.startsWith('/policy-audit/')&&path!=='/'))return false;
  const rel=path==='/'?'index.html':path.slice('/policy-audit/'.length)||'index.html';
  // Fixed local built files only, no private paths or directory listing.
  let f=resolve(staticRoot,rel);
  if(!f.startsWith(staticRoot+sep))return false;
  try{const real=await realpath(f);if(!real.startsWith(staticRoot+sep)||(await stat(real)).isDirectory())throw new Error();f=real;}
  catch{if(extname(rel))return false;f=join(staticRoot,'index.html');}
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'}[extname(f)]??'application/octet-stream';
  res.writeHead(200,{'content-type':mime,'x-content-type-options':'nosniff','cache-control':'no-cache','content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'"});res.end(await readFile(f));return true;
 }
 const server=http.createServer(async(req,res)=>{
  try{
   if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??''))return send(res,403,{error:'Local pilot only.'});
   const host=req.headers.host??'';
   if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))return send(res,403,{error:'Local host only.'});
   if(req.headers.origin&&req.headers.origin!==('http://'+host))return send(res,403,{error:'Same-origin requests only.'});
   const path=new URL(req.url??'/','http://127.0.0.1').pathname;
   if(!path.startsWith('/api/')){if(await staticFile(req,res,path))return;return send(res,404,{error:'Not found.'});}
   const p=authenticate(req,principals);if(!p)return send(res,401,{error:'Authentication required.'});
   if(path==='/api/me'&&req.method==='GET')return send(res,200,{id:p.id,role:p.role,limitations:LIMITS});
   if(path==='/api/systems'&&req.method==='GET'){
    const rows=db.prepare('SELECT id,metadata FROM systems ORDER BY id').all();
    return send(res,200,rows.filter(r=>rights(r.id,p)).map(r=>({...JSON.parse(decrypt(r.metadata,'system:'+r.id).toString('utf8')),accessRole:rights(r.id,p)})));
   }
   if(path==='/api/systems'&&req.method==='POST'){
    if(p.role!=='admin')return send(res,403,{error:'Administrator required.'});
    const v=await body(req);
    if(!boundedText(v.name,160)||!boundedText(v.owner,160)||!boundedText(v.purpose,1000)||!Array.isArray(v.operators)||!Array.isArray(v.auditors)||v.operators.length+v.auditors.length>100)return send(res,400,{error:'System name, owner, purpose and explicit role assignments required.'});
    const assignments=[...v.operators.map(id=>({id,role:'operator'})),...v.auditors.map(id=>({id,role:'auditor'}))];
    if(new Set(assignments.map(x=>x.id)).size!==assignments.length||assignments.some(x=>!principals.some(y=>y.id===x.id&&y.role===x.role)))return send(res,400,{error:'Use existing principals with their configured roles.'});
    const metadata={id:randomUUID(),name:v.name.trim(),owner:v.owner.trim(),purpose:v.purpose.trim(),createdAt:new Date().toISOString()};
    tx(()=>{db.prepare('INSERT INTO systems VALUES(?,?)').run(metadata.id,encrypt(Buffer.from(JSON.stringify(metadata)),'system:'+metadata.id));for(const a of assignments)db.prepare('INSERT INTO access VALUES(?,?,?)').run(metadata.id,a.id,a.role);append(metadata.id,p.id,'system.created',{systemId:metadata.id,metadataDigest:hash(JSON.stringify(metadata))});});
    return send(res,201,metadata);
   }
   const match=/^\/api\/systems\/([a-f0-9-]{36})(\/companion)?$/.exec(path);
   if(!match)return send(res,404,{error:'Not found.'});
   const [,id,companion]=match;const role=rights(id,p);
   if(!getSystem(id)||!role)return send(res,404,{error:'Not found.'});
   if(!companion&&req.method==='GET')return send(res,200,summary(id));
   if(companion&&req.method==='POST'){
    if(role!=='operator')return send(res,403,{error:'Assigned operator required.'});
    const v=await body(req);if(!['agent-receipt','causal-proof'].includes(v.kind))return send(res,400,{error:'Unsupported companion type.'});
    const bytes=decodeArtifact(v.artifactBase64);
    const observation=await verifyCompanion({kind:v.kind,bytes,systemId:id,receiptRoot:config.receiptRoot,causalRoot:config.causalRoot,trust:config.receiptTrust,checkpoint:config.causalCheckpoint,publicKey:config.causalPublicKey});
    if(!observation.admissible)return send(res,422,{verification:observation.verification,error:'Artifact not admitted.'});
    const exists=db.prepare('SELECT 1 FROM observations WHERE system_id=? AND kind=? AND source_hash=?').get(id,v.kind,observation.sourceSha256);
    if(exists)return send(res,409,{error:'Observation already exists.'});
    const payload=JSON.stringify(observation);
    tx(()=>{db.prepare('INSERT INTO observations VALUES(?,?,?,?,?)').run(id,v.kind,observation.sourceSha256,payload,encrypt(bytes,'source:'+id+':'+v.kind+':'+observation.sourceSha256));append(id,p.id,'companion.recorded',{kind:v.kind,sourceSha256:observation.sourceSha256,observationDigest:hash(payload)});});
    return send(res,201,observation);
   }
   return send(res,405,{error:'Method not allowed.'});
  }catch(err){
   if(!res.headersSent)send(res,err.status??500,{error:err.status?err.message:'Private pilot operation failed.'});else res.end();
  }
 });
 server.requestTimeout=30000;server.headersTimeout=10000;
 return {server,close:async()=>{if(server.listening)await new Promise(r=>server.close(r));db.close();}};
}
