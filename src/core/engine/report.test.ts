import {expect,test} from 'bun:test';
import {createSystem} from '../inventory';
import {ingestFile} from '../parsers';
import {runAudit} from './audit';
import {buildPortableReport,recordFindingReview,verifyReportDigest} from './report';
test('report export redacts private material while binding scope, outcomes, and source digest',async()=>{
 const system=createSystem({name:'PRIVATE-NAME',owner:'PRIVATE-OWNER',purpose:'PRIVATE-PURPOSE',role:'provider',risk:'unknown',reviewDate:'2026-12-30'});
 system.decisions['REQ-EUAI-RM-001']={status:'APPLICABLE',rationale:'PRIVATE-RATIONALE',reviewer:'PRIVATE-REVIEWER',reviewedOn:'2026-12-30'};
 const source=await ingestFile(new File(['PRIVATE-TEXT no evidence of control operation is contained in this source.'],'PRIVATE-FILENAME.txt'),system.id);
 const result=runAudit([source],['eu-ai-act'],system);
 const report=await buildPortableReport(result);
 expect(JSON.stringify(report)).not.toContain('PRIVATE-');
 expect(JSON.stringify(report)).toContain(source.document.hash);
 expect(report.payload.scope?.systemId).toBe(system.id);
 expect(await verifyReportDigest(report)).toBe(true);
 expect(await buildPortableReport(result)).toEqual(report);
});
test('review does not overwrite machine status and records an attributable disposition',async()=>{
 const system=createSystem({name:'Test',owner:'Risk',purpose:'Review',role:'provider',risk:'unknown',reviewDate:'2026-12-30'});
 system.decisions['REQ-EUAI-RM-001']={status:'APPLICABLE',rationale:'Synthetic',reviewer:'Tester',reviewedOn:'2026-12-30'};
 const result=runAudit([],['eu-ai-act'],system);
 const finding=result.findings[0];
 const reviewed=recordFindingReview(result,finding.id,{disposition:'NEEDS_EVIDENCE',reviewer:'Tester',rationale:'Missing source record',reviewedOn:'2026-12-30'});
 expect(reviewed.requirementStatuses).toEqual(result.requirementStatuses);
 expect(reviewed.findings).toEqual(result.findings);
 expect(reviewed.reviews?.[finding.id]?.disposition).toBe('NEEDS_EVIDENCE');
 expect(result.reviews).toBeUndefined();
 expect(()=>recordFindingReview(result,'wrong',{disposition:'REVIEWED',reviewer:'Tester',rationale:'Test',reviewedOn:'2026-12-30'})).toThrow();
});
