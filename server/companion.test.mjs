import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyCompanion} from './companion.mjs';
const receiptRoot=resolve('../agent-receipt-cinematic-release');
const causalRoot=resolve('../causal-proof-integration');
const systemId='synthetic-inventory-001';
function causalFixture(){
 const require=createRequire(resolve(causalRoot,'package.json')),ts=require('typescript');
 const original=require.extensions['.ts'],trustedRoot=resolve(causalRoot,'lib');
 require.extensions['.ts']=(mod,filename)=>{
   if(!resolve(filename).startsWith(trustedRoot+'/'))throw new Error('Untrusted fixture source');
   mod._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
 };
 const temp=mkdtempSync(resolve(tmpdir(),'pa-causal-fixture-'));
 try {
   const {demoInvestigation}=require(resolve(trustedRoot,'domain/demo.ts'));
   const {openInvestigationRepository}=require(resolve(trustedRoot,'persistence/sqlite.ts'));
   const {exportInvestigationPackage}=require(resolve(trustedRoot,'persistence/package.ts'));
   const repo=openInvestigationRepository({filename:resolve(temp,'synthetic.sqlite'),now:()=> '2026-04-08T12:00:00.000Z'});
   try{repo.createInvestigation(structuredClone(demoInvestigation));return Buffer.from(JSON.stringify(exportInvestigationPackage(repo,demoInvestigation.id,'2026-04-08T12:05:00.000Z')));}
   finally{repo.close();}
 }finally{if(original)require.extensions['.ts']=original;else delete require.extensions['.ts'];rmSync(temp,{recursive:true,force:true});}
}
test('real Agent Receipt verifier admits genuine evidence only with configured demo trust',async()=>{
 const {runScenarios}=await import(pathToFileURL(resolve(receiptRoot,'packages/core/src/scenarios.mjs')));
 const [scenario]=runScenarios();
 const bytes=Buffer.from(JSON.stringify(scenario.package));
 const result=await verifyCompanion({kind:'agent-receipt',bytes,systemId,receiptRoot,trust:scenario.package.keyHints});
 assert.equal(result.kind,'agent-receipt');assert.equal(result.verification,'VERIFIED');
 assert.equal(result.binding,'OPERATOR_ASSIGNED');assert.equal(result.compliance,'NOT_DETERMINED');
 const untrusted=await verifyCompanion({kind:'agent-receipt',bytes,systemId,receiptRoot});
 assert.notEqual(untrusted.verification,'VERIFIED');
});
test('real Causal Proof verifier checks exported synthetic package without claiming authenticity',async()=>{
 const bytes=causalFixture();
 const result=await verifyCompanion({kind:'causal-proof',bytes,systemId,causalRoot});
 assert.equal(result.verification,'CONSISTENT_UNTRUSTED');
 assert.equal(result.authenticity,'NOT_ESTABLISHED');assert.equal(result.compliance,'NOT_DETERMINED');
 assert.match(result.sourceSha256,/^[a-f0-9]{64}$/);
});
test('one synthetic inventory receives both independent product observations without a compliance verdict',async()=>{
 const {runScenarios}=await import(pathToFileURL(resolve(receiptRoot,'packages/core/src/scenarios.mjs')));
 const [scenario]=runScenarios();
 const r=await verifyCompanion({kind:'agent-receipt',bytes:Buffer.from(JSON.stringify(scenario.package)),systemId,receiptRoot,trust:scenario.package.keyHints});
 const c=await verifyCompanion({kind:'causal-proof',bytes:causalFixture(),systemId,causalRoot});
 assert.deepEqual([r,c].map(o=>o.systemId),[systemId,systemId]);
 assert.deepEqual([r,c].map(o=>o.verification),['VERIFIED','CONSISTENT_UNTRUSTED']);
 assert.ok([r,c].every(o=>o.admissible&&o.binding==='OPERATOR_ASSIGNED'&&o.compliance==='NOT_DETERMINED'));
});
