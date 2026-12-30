import type { AuditResult } from './audit';
import { FRAMEWORK_META } from '../frameworks';

export type FindingReview = {
  disposition:'REVIEWED'|'NEEDS_EVIDENCE'|'REMEDIATION_PLANNED';
  reviewer:string;
  rationale:string;
  reviewedOn:string;
};
/** Reviewer disposition is not an engine verdict or certification decision. */
export function recordFindingReview(result:AuditResult,id:string,review:FindingReview):AuditResult {
  if(!result.findings.some(f=>f.id===id)) throw new Error('Review must refer to an existing finding.');
  if(!['REVIEWED','NEEDS_EVIDENCE','REMEDIATION_PLANNED'].includes(review.disposition)
    || !review.reviewer.trim() || review.reviewer.length>160 || !review.rationale.trim() || review.rationale.length>3000
    || !/^\d{4}-\d{2}-\d{2}$/.test(review.reviewedOn)) throw new Error('A valid reviewer, reason, date and disposition are required.');
  return {...result,reviews:{...result.reviews,[id]:{...review,reviewer:review.reviewer.trim(),rationale:review.rationale.trim()}}};
}
function ordered(value:unknown):unknown {
  if(Array.isArray(value)) return value.map(ordered);
  if(value && typeof value==='object') return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>[k,ordered(v)]));
  return value;
}
async function digest(payload:unknown):Promise<string> {
 const raw=new TextEncoder().encode(JSON.stringify(ordered(payload)));
 const buf=await crypto.subtle.digest('SHA-256',raw);
 return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function buildPortableReport(result:AuditResult){
 const payload={
   schema:'policy-audit-report/1.0', disclosure:'redacted-metadata-only',
   limitation:'Digest establishes consistency of this export, not source authenticity, signatures, or legal compliance.',
   run:structuredClone(result.run),
   scope:result.scope?{systemId:result.scope.systemId,reviewDate:result.scope.reviewDate,
     decisions:result.scope.decisions.map(d=>({requirementId:d.requirementId,status:d.status,reviewedOn:d.reviewedOn}))}:null,
   sources:result.run.frameworkIds.map(id=>({id,version:FRAMEWORK_META[id].version,referenceUrl:FRAMEWORK_META[id].referenceUrl,authority:FRAMEWORK_META[id].authority})),
   documents:result.documents.map(d=>({id:d.id,hash:d.hash,hashAlgorithm:d.hashAlgorithm,sizeBytes:d.sizeBytes,uploadedAt:d.uploadedAt})),
   evidence:result.evidence.map(e=>({id:e.id,documentId:e.documentId,controlIds:e.controlIds,polarity:e.polarity,confidence:e.confidence,page:e.page})),
   requirementStatuses:{...result.requirementStatuses},
   coverage:structuredClone(result.coverage),
   findings:result.findings.map(f=>({id:f.id,type:f.type,severity:f.severity,status:f.status,controlId:f.controlId,requirementIds:f.requirementIds,sourceDocumentIds:f.sourceDocumentIds,evidenceIds:f.evidenceIds,riskScore:f.riskScore})),
   companions:(result.companionObservations??[]).map(o=>({kind:o.kind,systemId:o.systemId,sourceSha256:o.sourceSha256,verification:o.verification,verifierCommit:o.verifierCommit,binding:o.binding,compliance:o.compliance,authenticity:o.authenticity,trust:o.trust})),
   reviews:Object.entries(result.reviews??{}).map(([findingId,r])=>({findingId,disposition:r.disposition,reviewedOn:r.reviewedOn})).sort((a,b)=>a.findingId.localeCompare(b.findingId)),
 };
 return {payload,integrity:{algorithm:'SHA-256',digest:await digest(payload),signed:false}};
}
export type PortableReport=Awaited<ReturnType<typeof buildPortableReport>>;
export async function verifyReportDigest(report:PortableReport):Promise<boolean>{
 return report?.payload?.schema==='policy-audit-report/1.0' && report.integrity?.algorithm==='SHA-256' && report.integrity.signed===false
   && /^[a-f0-9]{64}$/.test(report.integrity.digest) && await digest(report.payload)===report.integrity.digest;
}
