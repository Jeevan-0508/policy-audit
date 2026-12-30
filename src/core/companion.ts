/** A server-produced verification observation, not a compliance determination. */
export interface CompanionObservation {
 schema:'policy-audit-companion/1.0';
 kind:'agent-receipt'|'causal-proof';
 systemId:string;
 sourceSha256:string;
 verifierCommit:string;
 binding:'OPERATOR_ASSIGNED';
 compliance:'NOT_DETERMINED';
 authenticity:'NOT_ESTABLISHED';
 verification:string;
 admissible:boolean;
 trust?:string;
 checks?:Record<string,string|boolean|number>;
}
export function attachCompanionObservations(systemId:string, observations:CompanionObservation[]):CompanionObservation[] {
 return observations.filter(o=>o.schema==='policy-audit-companion/1.0'&&o.systemId===systemId&&o.admissible===true&&o.binding==='OPERATOR_ASSIGNED'&&o.compliance==='NOT_DETERMINED'&&/^[a-f0-9]{64}$/.test(o.sourceSha256)&&((o.kind==='agent-receipt'&&o.verification==='VERIFIED')||(o.kind==='causal-proof'&&['CONSISTENT_UNTRUSTED','TRUSTED_CHECKPOINT_PREFIX'].includes(o.verification)))).map(o=>structuredClone(o));
}
