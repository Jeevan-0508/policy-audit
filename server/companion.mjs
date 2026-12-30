import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

export const PINS=Object.freeze({
 'agent-receipt':'6c5fb3dd50b249ed556b2c951aafc01061c2719d',
 'causal-proof':'1889966fccecd8283c97c08e149ec2f9f004854f',
});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function run(bin,args,cwd){
 const r=spawnSync(bin,args,{cwd,encoding:'utf8',timeout:20000,maxBuffer:256*1024,windowsHide:true,shell:false});
 if(r.error) throw new Error('Companion verifier unavailable.');
 return r;
}
async function confirmCheckout(root,kind){
 if(typeof root!=='string'||!root)throw new Error('Companion verifier checkout is not configured.');
 const path=await realpath(root);
 const revision=run('git',['rev-parse','HEAD'],path);
 const changed=run('git',['status','--porcelain','--untracked-files=no'],path);
 if(revision.status!==0||revision.stdout.trim()!==PINS[kind]||changed.status!==0||changed.stdout.trim()) throw new Error('Companion verifier checkout is not the pinned clean release.');
 return path;
}
/** Verify raw bytes, using only the explicitly configured released companion code and external trust.
 * A local operator assigns the system ID; that association is not independently proven by the companion.
 * No document text, private identifiers from source, or raw artifact is copied into the observation.
 */
export async function verifyCompanion({kind,bytes,systemId,receiptRoot,causalRoot,trust,checkpoint,publicKey}){
 if(!Object.hasOwn(PINS,kind)||typeof systemId!=='string'||!systemId.trim()||systemId.length>160)throw new Error('Unsupported companion kind or system ID.');
 if(!Buffer.isBuffer(bytes)||bytes.length===0||bytes.length>(kind==='agent-receipt'?1_000_000:10_000_000))throw new Error('Artifact exceeds bounded input limit.');
 const root=await confirmCheckout(kind==='agent-receipt'?receiptRoot:causalRoot,kind);
 const observed={schema:'policy-audit-companion/1.0',kind,systemId,sourceSha256:sha(bytes),verifierCommit:PINS[kind],binding:'OPERATOR_ASSIGNED',compliance:'NOT_DETERMINED',authenticity:'NOT_ESTABLISHED'};
 if(kind==='agent-receipt'){
  if(!trust || typeof trust!=='object' || Array.isArray(trust) || Object.keys(trust).length===0) return {...observed,verification:'UNTRUSTED',admissible:false};
  const {verifyPackage}=await import(pathToFileURL(join(root,'packages/core/src/index.mjs')));
  let result;
  try {result=verifyPackage(JSON.parse(bytes.toString('utf8')),{trustedKeys:trust});}
  catch {return {...observed,verification:'INVALID',admissible:false};}
  const statuses=['VERIFIED','FAILED','INDETERMINATE','NOT_CHECKED'];
  const status= v=>statuses.includes(v)?v:'NOT_CHECKED';
  const overall=status(result.overall);
  return {...observed,verification:overall,admissible:overall==='VERIFIED',
    trust:'OPERATOR_CONFIGURED_KEYS',checks:{integrity:status(result.integrity),signatures:status(result.signatures),authorization:status(result.authorization?.status),outcome:status(result.outcome?.status),completeness:status(result.completeness)}};
 }
 if(Boolean(checkpoint)!==Boolean(publicKey))throw new Error('Checkpoint and independently obtained public key must be supplied together.');
 const temp=await mkdtemp(join(tmpdir(),'pa-companion-'));
 try{
  const path=join(temp,'package.json');await writeFile(path,bytes);
  const args=[join(root,'scripts/verify-package.mjs'),path];
  if(checkpoint&&publicKey){
    if(!Buffer.isBuffer(checkpoint)||checkpoint.length>100000||!Buffer.isBuffer(publicKey)||publicKey.length>20000)throw new Error('Invalid bounded checkpoint or public key.');
    const cp=join(temp,'checkpoint.json'),pk=join(temp,'public.pem');await writeFile(cp,checkpoint);await writeFile(pk,publicKey);args.push('--checkpoint',cp,'--public-key',pk);
  }
  const r=run(process.execPath,args,root);
  if(r.status!==0)return {...observed,verification:'INVALID',admissible:false};
  let result; try{result=JSON.parse(r.stdout);}catch{return {...observed,verification:'INVALID',admissible:false};}
  if(result.valid!==true||result.structuralValid!==true||result.semanticValid!==true)return {...observed,verification:'INVALID',admissible:false};
  const anchored=result.trust==='trusted_checkpoint_prefix';
  return {...observed,verification:anchored?'TRUSTED_CHECKPOINT_PREFIX':'CONSISTENT_UNTRUSTED',admissible:true,trust:anchored?'OPERATOR_CONFIGURED_CHECKPOINT_KEY':'SELF_CONSISTENCY_ONLY',
   checks:{structural:true,semantic:true,anchoredCount:result.anchoredCount,unanchoredCount:result.unanchoredCount}};
 }finally{await rm(temp,{recursive:true,force:true});}
}
