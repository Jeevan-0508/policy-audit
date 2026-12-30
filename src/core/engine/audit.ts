import type { AgentProfile, AuditRun, Contradiction, Evidence, Finding, FrameworkCoverage, FrameworkId, GovDocument, Requirement } from '../types';
import { ALL_REQUIREMENTS } from '../frameworks';
import { classifyChunks } from '../extraction/classify';
import { matchAllRequirements } from './match';
import { buildCoverageFindings } from './findings';
import { detectContradictions, contradictionsToFindings } from './contradiction';
import { detectImplementationGaps } from './implementationGap';
import { buildAgentProfiles } from './agentGovernance';
import { computeFrameworkCoverage } from './coverage';
import { nextId } from './ids';
import { selectApplicability, type SystemRecord, type RequirementScope } from '../inventory';
import type { CompanionObservation } from '../companion';
import type { FindingReview } from './report';
import type { RequirementStatus } from '../types';
import type { IngestResult } from '../parsers';

export interface AuditResult {
  run: AuditRun;
  documents: GovDocument[];
  evidence: Evidence[];
  requirements: Requirement[];
  findings: Finding[];
  contradictions: Contradiction[];
  agentProfiles: AgentProfile[];
  coverage: FrameworkCoverage[];
  requirementStatuses: Record<string, RequirementStatus>;
  reviews?: Record<string, FindingReview>;
  companionObservations?: CompanionObservation[];
  scope?: { systemId: string; systemName: string; reviewDate: string; decisions: RequirementScope[] };
}

/**
 * Full pipeline, per spec section 25's mandated order:
 *   ingestion -> chunking -> evidence classification -> requirement
 *   matching -> deterministic finding engine -> (LLM only ever explains,
 *   never overrides, and is not wired in by default here).
 */
export function runAudit(ingested: IngestResult[], frameworkFilter?: FrameworkId[], system?: SystemRecord): AuditResult {
  if (system && ingested.some(i => i.document.sourceSystemId !== system.id)) throw new Error('Evidence belongs to a different or unknown workspace.');
  const input = structuredClone(ingested);
  const documents = input.map((i) => i.document);
  const evidence: Evidence[] = input.flatMap((i) => classifyChunks(i.chunks, i.document.fileType));

  const requirements = frameworkFilter?.length
    ? ALL_REQUIREMENTS.filter((r) => frameworkFilter.includes(r.framework))
    : ALL_REQUIREMENTS;

  const scope = system ? {systemId:system.id,systemName:system.name,reviewDate:system.reviewDate,
    decisions:requirements.map(r => selectApplicability(r, system))} : undefined;
  const applicableIds = new Set(scope?.decisions.filter(d => d.status === 'APPLICABLE').map(d => d.requirementId));
  const assessed = scope ? requirements.filter(r => applicableIds.has(r.id)) : requirements;
  const matches = matchAllRequirements(assessed, evidence);
  const requirementStatuses = Object.fromEntries(matches.map(m => [m.requirement.id,m.status]));
  const coverageFindings = buildCoverageFindings(matches);
  const contradictions = detectContradictions(evidence);
  const conflictFindings = contradictionsToFindings(contradictions);
  const implementationGapFindings = detectImplementationGaps(evidence);
  const agentProfiles = buildAgentProfiles(evidence);
  const coverage = computeFrameworkCoverage(matches);

  const findings = [...coverageFindings, ...conflictFindings, ...implementationGapFindings].sort(
    (a, b) => b.riskScore - a.riskScore
  );

  const run: AuditRun = {
    id: nextId('RUN'),
    documentIds: documents.map((d) => d.id),
    frameworkIds: [...new Set(requirements.map((r) => r.framework))],
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    stats: {
      documentsAnalyzed: documents.length,
      requirementsEvaluated: assessed.length,
      evidenceItems: evidence.length,
      findings: findings.length,
      criticalFindings: findings.filter((f) => f.severity === 'CRITICAL').length,
      highFindings: findings.filter((f) => f.severity === 'HIGH').length,
      contradictions: contradictions.length,
      implementationGaps: implementationGapFindings.length,
    },
  };

  return { run, documents, evidence, requirements, findings, contradictions, agentProfiles, coverage, scope, requirementStatuses };
}
