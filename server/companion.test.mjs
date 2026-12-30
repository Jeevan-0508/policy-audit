import {test} from 'node:test';
import assert from 'node:assert/strict';
import {causalFixture} from './test-fixtures.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyCompanion} from './companion.mjs';
const receiptRoot=resolve(process.env.PA_RECEIPT_TEST_ROOT??'../agent-receipt-cinematic-release');
const causalRoot=resolve(process.env.PA_CAUSAL_TEST_ROOT??'../causal-proof-integration');
const systemId='synthetic-inventory-001';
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
 const bytes=causalFixture(causalRoot);
 const result=await verifyCompanion({kind:'causal-proof',bytes,systemId,causalRoot});
 assert.equal(result.verification,'CONSISTENT_UNTRUSTED');
 assert.equal(result.authenticity,'NOT_ESTABLISHED');assert.equal(result.compliance,'NOT_DETERMINED');
 assert.match(result.sourceSha256,/^[a-f0-9]{64}$/);
});
test('one synthetic inventory receives both independent product observations without a compliance verdict',async()=>{
 const {runScenarios}=await import(pathToFileURL(resolve(receiptRoot,'packages/core/src/scenarios.mjs')));
 const [scenario]=runScenarios();
 const r=await verifyCompanion({kind:'agent-receipt',bytes:Buffer.from(JSON.stringify(scenario.package)),systemId,receiptRoot,trust:scenario.package.keyHints});
 const c=await verifyCompanion({kind:'causal-proof',bytes:causalFixture(causalRoot),systemId,causalRoot});
 assert.deepEqual([r,c].map(o=>o.systemId),[systemId,systemId]);
 assert.deepEqual([r,c].map(o=>o.verification),['VERIFIED','CONSISTENT_UNTRUSTED']);
 assert.ok([r,c].every(o=>o.admissible&&o.binding==='OPERATOR_ASSIGNED'&&o.compliance==='NOT_DETERMINED'));
});
