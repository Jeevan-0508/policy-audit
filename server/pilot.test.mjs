import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomBytes,createHash} from 'node:crypto';
import {createPilot} from './pilot.mjs';
import {causalFixture} from './test-fixtures.mjs';
const token=()=>randomBytes(32).toString('hex');
const digest=v=>createHash('sha256').update(v).digest('hex');
const admin=token(),operator=token(),reviewer=token(),other=token();
const principals=[
 {id:'admin',role:'admin',tokenSha256:digest(admin)},
 {id:'operator',role:'operator',tokenSha256:digest(operator)},
 {id:'reviewer',role:'auditor',tokenSha256:digest(reviewer)},
 {id:'other',role:'operator',tokenSha256:digest(other)},
];
test('private pilot requires authentication, separates system roles, and persists genuine companion observations',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'pa-pilot-test-'));
 const receiptRoot=resolve(process.env.PA_RECEIPT_TEST_ROOT??'../agent-receipt-cinematic-release');
 const causalRoot=resolve(process.env.PA_CAUSAL_TEST_ROOT??'../causal-proof-integration');
 const {runScenarios}=await import(pathToFileURL(resolve(receiptRoot,'packages/core/src/scenarios.mjs')));
 const [scenario]=runScenarios();
 const cfg={dataDir:folder,storageKey:randomBytes(32),principals,receiptRoot,causalRoot,receiptTrust:scenario.package.keyHints};
 let app,base;
 const start=async()=>{app=await createPilot(cfg);await new Promise(r=>app.server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+app.server.address().port;};
 const call=(path,who,method='GET',body)=>fetch(base+path,{method,headers:{...(who?{authorization:'Bearer '+who}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 try{
  await start();
  assert.equal((await call('/api/systems')).status,401);
  assert.equal((await call('/api/systems',operator,'POST',{name:'SYNTHETIC-PRIVATE-NAME',owner:'Team',purpose:'Test',operators:['operator'],auditors:['reviewer']})).status,403);
  const c=await call('/api/systems',admin,'POST',{name:'SYNTHETIC-PRIVATE-NAME',owner:'Team',purpose:'Test',operators:['operator'],auditors:['reviewer']});
  assert.equal(c.status,201);const {id}=await c.json();
  assert.equal((await call('/api/systems/'+id,other)).status,404);
  assert.equal((await call('/api/systems/'+id,reviewer)).status,200);
  const artifact={kind:'agent-receipt',artifactBase64:Buffer.from(JSON.stringify(scenario.package)).toString('base64')};
  assert.equal((await call('/api/systems/'+id+'/companion',reviewer,'POST',artifact)).status,403);
  const imported=await call('/api/systems/'+id+'/companion',operator,'POST',artifact);
  assert.equal(imported.status,201);
  assert.equal((await imported.json()).verification,'VERIFIED');
  const summary=await (await call('/api/systems/'+id,reviewer)).json();
  assert.equal(summary.observations.length,1);assert.equal(summary.auditIntegrity,'CONSISTENT');
  const causal=await call('/api/systems/'+id+'/companion',operator,'POST',{kind:'causal-proof',artifactBase64:causalFixture(causalRoot).toString('base64')});
  assert.equal(causal.status,201);assert.equal((await causal.json()).verification,'CONSISTENT_UNTRUSTED');
  assert.equal((await call('/api/systems/'+id+'/companion',operator,'POST',artifact)).status,409);
  await app.close();assert.ok(!readFileSync(join(folder,'policy-audit.sqlite')).includes(Buffer.from('SYNTHETIC-PRIVATE-NAME')));await start();
  const after=await (await call('/api/systems/'+id,reviewer)).json();
  assert.equal(after.observations.length,2);assert.equal(after.auditIntegrity,'CONSISTENT');
 }finally{if(app)await app.close();rmSync(folder,{recursive:true,force:true});}
});
