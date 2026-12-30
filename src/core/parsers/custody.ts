import type { IngestResult } from './index';

export function addDocumentToCorpus(current: IngestResult[], incoming: IngestResult, systemId: string): IngestResult[] {
  const d=incoming.document;
  if (!systemId || d.sourceSystemId!==systemId || current.some(i=>i.document.sourceSystemId!==systemId)) {
    throw new Error('Evidence belongs to a different or unknown workspace.');
  }
  if(d.hashAlgorithm!=='SHA-256'||!(/^[a-f0-9]{64}$/).test(d.hash)) throw new Error('Evidence is missing a source-byte digest.');
  if(current.some(i=>i.document.hash===d.hash)) throw new Error('Duplicate document bytes already exist in this workspace.');
  if(current.length>=40) throw new Error('Workspace document limit reached (40).');
  // Defensive copies ensure a caller cannot mutate the stored attribution or extracted text.
  return [...current,structuredClone(incoming)];
}
