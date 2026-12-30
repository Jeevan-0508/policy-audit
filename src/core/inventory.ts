import type { Requirement } from './types';

export type ScopeStatus = 'APPLICABLE' | 'NOT_APPLICABLE' | 'FUTURE' | 'UNKNOWN';
export type ScopeDecision = { status: ScopeStatus; rationale: string; reviewer: string; reviewedOn: string };
export type SystemInput = {
  name: string; owner: string; purpose: string;
  role: 'provider' | 'deployer' | 'both' | 'unknown';
  risk: 'annex-i' | 'annex-iii' | 'other' | 'unknown';
  reviewDate: string;
};
export type SystemRecord = SystemInput & { id: string; decisions: Record<string, ScopeDecision> };
export type RequirementScope = ScopeDecision & { requirementId: string };

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
function field(value: string, name: string, limit: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) throw new Error(`${name} must be 1–${limit} characters.`);
  return value.trim();
}
export function createSystem(input: SystemInput): SystemRecord {
  if (!validDate(input.reviewDate)) throw new Error('Review date must be a valid calendar date.');
  if (!['provider','deployer','both','unknown'].includes(input.role)) throw new Error('Unknown actor role.');
  if (!['annex-i','annex-iii','other','unknown'].includes(input.risk)) throw new Error('Unknown risk category.');
  return { id: crypto.randomUUID(), name:field(input.name,'Name',160), owner:field(input.owner,'Owner',160),
    purpose:field(input.purpose,'Purpose',1000), role:input.role,risk:input.risk,reviewDate:input.reviewDate,decisions:{} };
}
/** A reviewer sets scope; the system never infers legal applicability from a keyword or from actor role alone. */
export function selectApplicability(requirement: Requirement, system: SystemRecord): RequirementScope {
  const d = Object.hasOwn(system.decisions, requirement.id) ? system.decisions[requirement.id] : undefined;
  if (d && ['APPLICABLE','NOT_APPLICABLE','FUTURE','UNKNOWN'].includes(d.status)
    && typeof d.rationale === 'string' && d.rationale.trim().length > 0 && d.rationale.length <= 2000
    && typeof d.reviewer === 'string' && d.reviewer.trim().length > 0 && d.reviewer.length <= 160
    && validDate(d.reviewedOn) && d.reviewedOn <= system.reviewDate) {
    return { requirementId: requirement.id, status:d.status, rationale:d.rationale.trim(), reviewer:d.reviewer.trim(),reviewedOn:d.reviewedOn };
  }
  return { requirementId: requirement.id, status:'UNKNOWN', rationale:'No valid reviewer-recorded applicability decision.', reviewer:'', reviewedOn:'' };
}
export function createDemoSystem(requirements: Requirement[]): SystemRecord {
  const date = new Date().toISOString().slice(0,10);
  const s = createSystem({name:'ClaimsAgent (synthetic demo)',owner:'Synthetic risk owner',purpose:'Fictional claims review demonstration',role:'unknown',risk:'unknown',reviewDate:date});
  for (const r of requirements) s.decisions[r.id] = {status:'APPLICABLE',rationale:'Synthetic coverage demonstration only; not a legal applicability decision.',reviewer:'Synthetic demo fixture',reviewedOn:date};
  return s;
}
