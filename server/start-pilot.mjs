#!/usr/bin/env node
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createPilot} from './pilot.mjs';
async function bounded(name,max,optional=false){
 if(!name&&optional)return undefined;if(!name)throw new Error('Required private configuration path missing.');
 const p=resolve(name);const s=await stat(p);if(!s.isFile()||s.size<1||s.size>max)throw new Error('Invalid bounded configuration file.');
 if(process.platform!=='win32'&&(s.mode&0o077)!==0)throw new Error('Private configuration must be owner-access-only.');
 const b=await readFile(p);if(b.length>max)throw new Error('Configuration exceeded size limit.');return b;
}
try{
 const principals=JSON.parse((await bounded(process.env.PA_PRINCIPALS_FILE,100_000)).toString('utf8'));
 const trust=await bounded(process.env.PA_RECEIPT_TRUST_FILE,100_000,true);
 const app=await createPilot({dataDir:process.env.PA_DATA_DIR,storageKey:await bounded(process.env.PA_STORAGE_KEY_FILE,32),distDir:resolve('dist'),principals,
   receiptRoot:process.env.AGENT_RECEIPT_DIR,causalRoot:process.env.CAUSAL_PROOF_DIR,
   receiptTrust:trust?JSON.parse(trust.toString('utf8')):undefined,
   causalCheckpoint:await bounded(process.env.PA_CAUSAL_CHECKPOINT,100_000,true),
   causalPublicKey:await bounded(process.env.PA_CAUSAL_PUBLIC_KEY,20_000,true)});
 const port=Number(process.env.PA_PORT??8789);
 if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid local port.');
 app.server.listen(port,'127.0.0.1',()=>console.log(`Private POLICY//AUDIT pilot: http://127.0.0.1:${port}/policy-audit/`));
 const stop=async()=>{await app.close();process.exit(0);};process.once('SIGINT',stop);process.once('SIGTERM',stop);
}catch(e){console.error(e.message??'Private pilot could not start.');process.exitCode=1;}
