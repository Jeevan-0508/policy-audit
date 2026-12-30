#!/usr/bin/env node
import {createHash,randomBytes} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const [directory,...extra]=process.argv.slice(2);
if(!directory||extra.length){console.error('Usage: node server/init-pilot.mjs <new-private-directory-outside-repo>');process.exit(2);}
try{
 const path=resolve(directory);await mkdir(path,{mode:0o700});
 const principals=[],handoff=[];
 for(const role of ['admin','operator','auditor']){
  const token=randomBytes(32).toString('hex');
  principals.push({id:role,role,tokenSha256:createHash('sha256').update(token).digest('hex')});
  handoff.push({id:role,token});
 }
 await writeFile(join(path,'storage.key'),randomBytes(32),{flag:'wx',mode:0o600});
 await writeFile(join(path,'principals.json'),JSON.stringify(principals,null,2),{flag:'wx',mode:0o600});
 console.log('Private pilot role credentials (one-time display; deliver individually and store securely):');
 for(const item of handoff)console.log(item.id+': '+item.token);
 console.log('Principal configuration written. No plaintext credentials were saved.');
}catch(err){console.error('Initialization failed: use a new private directory.');process.exitCode=1;}
