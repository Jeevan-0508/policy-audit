import { expect,test } from 'bun:test';
import { matchRequirement } from './match';
import { ALL_REQUIREMENTS } from '../frameworks';
import type { Evidence } from '../types';
const requirement = ALL_REQUIREMENTS.find(x=>x.id==='REQ-EUAI-HO-001')!;
const ev = (polarity:Evidence['polarity'], text:string):Evidence=>({id:'ev1',documentId:'doc1',documentName:'test.txt',text,keyStatement:text,classificationMethod:'deterministic',evidenceType:'policy_statement',polarity,controlIds:['human-oversight'],tags:[],confidence:.95,extractionConfidence:.95,extractedAt:'2026-12-30T00:00:00Z'});
const all = 'The override/stop capability, operator authorization gate, audit trail of interventions, named oversight role and operator training record are documented.';
test('explicit negative evidence is not affirmatively supported even if expectation terms occur',()=>{
 expect(matchRequirement(requirement,[ev('negative',all)]).status).not.toBe('SUPPORTED');
});
test('conditional evidence is not affirmative support',()=>{
 expect(matchRequirement(requirement,[ev('conditional',all)]).status).not.toBe('SUPPORTED');
});
test('contradictory candidate evidence is not full support',()=>{
 expect(matchRequirement(requirement,[ev('affirmative',all),{...ev('negative',all),id:'ev2'}]).status).not.toBe('SUPPORTED');
});
