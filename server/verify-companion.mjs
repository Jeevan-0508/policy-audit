#!/usr/bin/env node
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {verifyCompanion} from './companion.mjs';
async function bounded(path,max){
 if(!path)throw new Error('Missing local file path.');
 const p=resolve(path),s=await stat(p);if(!s.isFile()||s.size<1||s.size>max)throw new Error('Invalid bounded local file.');
 const b=await readFile(p);if(b.length>max)throw new Error('File limit exceeded.');
 return b;
}
try{
 const [kind,systemId,artifact,trustPath,checkpointPath,publicKeyPath,...extra]=process.argv.slice(2);
 if(extra.length||!['agent-receipt','causal-proof'].includes(kind))throw new Error('Usage: node server/verify-companion.mjs <agent-receipt|causal-proof> <system-id> <artifact.json> [trust.json or -] [checkpoint.json public.pem]');
 const bytes=await bounded(artifact,kind==='agent-receipt'?1_000_000:10_000_000);
 if(kind==='causal-proof'&&trustPath&&trustPath!=='-')throw new Error('Causal Proof uses a separate checkpoint and public key, not receipt trust JSON.');
 if(kind==='agent-receipt'&&(checkpointPath||publicKeyPath))throw new Error('Agent Receipt uses configured trusted public keys.');
 const trust=kind==='agent-receipt'&&trustPath&&trustPath!=='-'?JSON.parse((await bounded(trustPath,100_000)).toString('utf8')):undefined;
 const checkpoint=checkpointPath?await bounded(checkpointPath,100_000):undefined;
 const publicKey=publicKeyPath?await bounded(publicKeyPath,20_000):undefined;
 const result=await verifyCompanion({kind,systemId,bytes,trust,checkpoint,publicKey,receiptRoot:process.env.AGENT_RECEIPT_DIR,causalRoot:process.env.CAUSAL_PROOF_DIR});
 console.log(JSON.stringify(result,null,2));if(!result.admissible)process.exitCode=1;
}catch(err){console.error((err instanceof Error)?err.message:'Companion verification failed.');process.exitCode=2;}
