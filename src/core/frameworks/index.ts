import type { FrameworkId, FrameworkMeta, Requirement } from '../types';
import { EU_AI_ACT_REQUIREMENTS } from './eu-ai-act';
import { ISO_42001_REQUIREMENTS } from './iso-42001';
import { ISO_23894_REQUIREMENTS } from './iso-23894';
import { NIST_AI_RMF_REQUIREMENTS } from './nist-ai-rmf';
import { AI_SECURITY_REQUIREMENTS } from './ai-security';
import { AGENT_GOVERNANCE_REQUIREMENTS } from './agent-governance';

export { CONTROLS, CONTROL_LIST } from './controls';

export const FRAMEWORK_META: Record<FrameworkId, FrameworkMeta> = {
  'eu-ai-act': {
    id: 'eu-ai-act',
    name: 'EU Artificial Intelligence Act',
    shortName: 'EU AI Act',
    version: 'Regulation (EU) 2024/1689, amended by (EU) 2026/1744',
    description: 'Risk-tiered EU regulation for AI systems: prohibited practices, high-risk obligations, transparency, GPAI.',
    referenceUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
    authority: 'law',
    reviewedOn: '2026-12-30',
    sourceNotes: 'Original regulation plus amendment (EU) 2026/1744: Chapter III sections 1–3 generally apply to Annex III high-risk systems from 2027-12-02 and Annex I from 2028-08-02, except Article 6(5). Article 111 transition rules, role, category and exceptions require review. Curated mappings are not legal determinations.',
  },
  'iso-42001': {
    id: 'iso-42001',
    name: 'ISO/IEC 42001:2023 — AI Management System',
    shortName: 'ISO 42001',
    version: '2023',
    description: 'Management-system standard for governing AI across an organization: leadership, risk, lifecycle, operations.',
    referenceUrl: 'https://www.iso.org/standard/42001',
    authority: 'standard',
    reviewedOn: '2026-12-30',
    sourceNotes: 'Public edition and scope verified. Original paraphrased engineering mappings; validate individual clauses using a licensed copy before certification.',
  },
  'iso-23894': {
    id: 'iso-23894',
    name: 'ISO/IEC 23894:2023 — AI Risk Management',
    shortName: 'ISO 23894',
    version: '2023',
    description: 'Guidance on integrating risk management into AI-related activities and functions.',
    referenceUrl: 'https://www.iso.org/standard/77304.html',
    authority: 'voluntary-guidance',
    reviewedOn: '2026-12-30',
    sourceNotes: 'Public edition and scope verified; risk-management guidance, not a certification requirement. Individual clause mapping requires licensed-source review.',
  },
  'nist-ai-rmf': {
    id: 'nist-ai-rmf',
    name: 'NIST AI Risk Management Framework 1.0',
    shortName: 'NIST AI RMF',
    version: '1.0',
    description: 'GOVERN / MAP / MEASURE / MANAGE functions for trustworthy AI risk management.',
    referenceUrl: 'https://doi.org/10.6028/NIST.AI.100-1',
    authority: 'voluntary-guidance',
    reviewedOn: '2026-12-30',
    sourceNotes: 'Published AI RMF 1.0; the December 2026 draft revision is not adopted into this catalogue. Voluntary guidance, not regulation.',
  },
  'ai-security': {
    id: 'ai-security',
    name: 'AI Security Controls (OWASP LLM/Agentic + MITRE ATLAS synthesis)',
    shortName: 'AI Security',
    version: '2024',
    description: 'Security controls for LLM and agentic AI systems synthesized from OWASP and MITRE ATLAS concepts.',
    referenceUrl: 'https://owasp.org/www-project-top-10-for-large-language-model-applications/',
    authority: 'internal-model',
    reviewedOn: null,
    sourceNotes: 'Project-authored synthesis; specific upstream control mapping and version require separate review.',
  },
  'agent-governance': {
    id: 'agent-governance',
    name: 'Agentic / Multi-Agent Governance Model',
    shortName: 'Agent Governance',
    version: '1.0',
    description: 'POLICY//AUDIT\u2019s own control model for identity, least privilege, tool governance, approval, kill switch, logging, monitoring, incident and change management in agentic systems.',
    referenceUrl: '',
    authority: 'internal-model',
    reviewedOn: null,
    sourceNotes: 'Project-authored control model, not an external regulatory standard.',
  },
};

export const ALL_REQUIREMENTS: Requirement[] = [
  ...EU_AI_ACT_REQUIREMENTS,
  ...ISO_42001_REQUIREMENTS,
  ...ISO_23894_REQUIREMENTS,
  ...NIST_AI_RMF_REQUIREMENTS,
  ...AI_SECURITY_REQUIREMENTS,
  ...AGENT_GOVERNANCE_REQUIREMENTS,
];

export const REQUIREMENTS_BY_FRAMEWORK: Record<FrameworkId, Requirement[]> = {
  'eu-ai-act': EU_AI_ACT_REQUIREMENTS,
  'iso-42001': ISO_42001_REQUIREMENTS,
  'iso-23894': ISO_23894_REQUIREMENTS,
  'nist-ai-rmf': NIST_AI_RMF_REQUIREMENTS,
  'ai-security': AI_SECURITY_REQUIREMENTS,
  'agent-governance': AGENT_GOVERNANCE_REQUIREMENTS,
};

export function getRequirementById(id: string): Requirement | undefined {
  return ALL_REQUIREMENTS.find((r) => r.id === id);
}

export function getRequirementsByControl(controlId: string): Requirement[] {
  return ALL_REQUIREMENTS.filter((r) => r.controlIds.includes(controlId as never));
}
