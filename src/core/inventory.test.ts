import { expect, test } from 'bun:test';
import { ALL_REQUIREMENTS } from './frameworks';
import { createSystem, selectApplicability, type SystemRecord } from './inventory';
import { runAudit } from './engine/audit';

const req = ALL_REQUIREMENTS.find(r => r.id === 'REQ-EUAI-RM-001')!;
const base = { name: 'Claims assistant', owner: 'Risk team', purpose: 'Review claim records', role: 'provider' as const, risk: 'unknown' as const, reviewDate: '2026-12-30' };

test('system inventory requires a named owner and purpose', () => {
  expect(() => createSystem({ ...base, owner: '' })).toThrow();
  expect(() => createSystem({ ...base, reviewDate: '2026-02-31' })).toThrow();
  const a = createSystem(base);
  const b = createSystem({ ...base, name: 'Another assistant' });
  expect(a.id).not.toBe(b.id);
  expect(a.decisions).toEqual({});
});
test('unknown is the default, not applicable or supported', () => {
  const system = createSystem(base);
  expect(selectApplicability(req, system).status).toBe('UNKNOWN');
  const result = runAudit([], ['eu-ai-act'], system);
  expect(result.run.stats.requirementsEvaluated).toBe(0);
  expect(result.scope?.systemId).toBe(system.id);
  expect(result.scope?.decisions.find(d => d.requirementId === req.id)?.status).toBe('UNKNOWN');
  expect(result.coverage).toEqual([]);
});
test('scope decisions require reason and reviewer; only applicable is evaluated', () => {
  const system: SystemRecord = createSystem(base);
  system.decisions[req.id] = { status: 'APPLICABLE', rationale: '', reviewer: '', reviewedOn: '2026-12-30' };
  expect(selectApplicability(req, system).status).toBe('UNKNOWN');
  system.decisions[req.id] = { status: 'APPLICABLE', rationale: 'Reviewer scoped this control for a synthetic readiness assessment', reviewer: 'Risk reviewer', reviewedOn: '2026-12-30' };
  const result = runAudit([], ['eu-ai-act'], system);
  expect(result.run.stats.requirementsEvaluated).toBe(1);
  expect(result.requirementStatuses[req.id]).toBe('MISSING');
  expect(result.requirementStatuses['REQ-EUAI-DG-001']).toBeUndefined();
  expect(result.coverage[0].requirementCount).toBe(1);
});
test('explicit future and not applicable stay excluded', () => {
  const system = createSystem(base);
  system.decisions[req.id] = {status:'FUTURE', rationale:'Future scoped application date; readiness review pending',reviewer:'Reviewer',reviewedOn:'2026-12-30'};
  expect(runAudit([], ['eu-ai-act'], system).run.stats.requirementsEvaluated).toBe(0);
  system.decisions[req.id] = {...system.decisions[req.id], status:'NOT_APPLICABLE'};
  expect(runAudit([], ['eu-ai-act'], system).run.stats.requirementsEvaluated).toBe(0);
});
