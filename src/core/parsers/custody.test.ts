import { expect,test } from 'bun:test';
import { ingestFile } from './index';
import { runAudit } from '../engine/audit';
import { createSystem } from '../inventory';
import { addDocumentToCorpus } from './custody';
const base={name:'Test system',owner:'Synthetic owner',purpose:'Evidence demonstration',role:'provider' as const,risk:'unknown' as const,reviewDate:'2026-12-30'};

test('source digest covers all exact bytes, independent of file name',async()=>{
  const text='a'.repeat(1_000_001);
  const a=await ingestFile(new File([text+'x'],'a.txt'));
  const b=await ingestFile(new File([text+'y'],'b.txt'));
  const c=await ingestFile(new File([text+'x'],'renamed.txt'));
  expect(a.document.hash).toMatch(/^[a-f0-9]{64}$/);
  expect(a.document.hash).not.toBe(b.document.hash);
  expect(a.document.hash).toBe(c.document.hash);
  expect(a.document.hashAlgorithm).toBe('SHA-256');
});
test('workspace custody rejects exact duplicate bytes but accepts revised contents',async()=>{
  const a=createSystem(base);
  const x=await ingestFile(new File(['A risk policy with more than twenty characters.'],'a.txt'),a.id);
  const y=await ingestFile(new File(['A risk policy with more than twenty characters.'],'copy.txt'),a.id);
  const z=await ingestFile(new File(['A revised risk policy with different content.'],'a.txt'),a.id);
  expect(()=>addDocumentToCorpus([x],y,a.id)).toThrow('Duplicate');
  expect(addDocumentToCorpus([x],z,a.id)).toHaveLength(2);
});
test('evidence is bound to the workspace and old audit snapshots are not modified by later document edits',async()=>{
  const a=createSystem(base),b=createSystem({...base,name:'Other system'});
  const x=await ingestFile(new File(['A risk policy with a named accountable owner.'],'a.txt'),a.id);
  expect(()=>addDocumentToCorpus([],x,b.id)).toThrow('workspace');
  expect(()=>runAudit([x],undefined,b)).toThrow('workspace');
  const result=runAudit([x],undefined,a);
  x.document.filename='modified.txt';x.chunks[0].text='Altered';
  expect(result.documents[0].filename).toBe('a.txt');
  expect(result.evidence[0].text).not.toBe('Altered');
});
