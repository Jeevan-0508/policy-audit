import { describe, expect, test } from 'bun:test';
import { ALL_REQUIREMENTS, FRAMEWORK_META } from './index';

describe('versioned regulatory catalogue', () => {
  test('links the EU Act to the official source rather than a third-party summary', () => {
    expect(FRAMEWORK_META['eu-ai-act'].referenceUrl).toContain('eur-lex.europa.eu');
    expect(FRAMEWORK_META['eu-ai-act'].version).toContain('2026/1744');
  });
  test('does not present a single unconditional effective date for high-risk rules', () => {
    const highRisk = ALL_REQUIREMENTS.find(r => r.id === 'REQ-EUAI-RM-001')!;
    expect(highRisk.effectiveDate).toBeNull();
  });
  test('all records have unique stable IDs, source, version and reference', () => {
    expect(new Set(ALL_REQUIREMENTS.map(r => r.id)).size).toBe(ALL_REQUIREMENTS.length);
    for (const r of ALL_REQUIREMENTS) {
      expect(r.source.trim().length).toBeGreaterThan(0);
      expect(r.version.trim().length).toBeGreaterThan(0);
      expect(r.reference.trim().length).toBeGreaterThan(0);
    }
  });
});
test('source catalogue distinguishes legal, voluntary and internal guidance', () => {
  expect(FRAMEWORK_META['eu-ai-act'].authority).toBe('law');
  expect(FRAMEWORK_META['iso-42001'].authority).toBe('standard');
  expect(FRAMEWORK_META['nist-ai-rmf'].authority).toBe('voluntary-guidance');
  expect(FRAMEWORK_META['agent-governance'].authority).toBe('internal-model');
  expect(FRAMEWORK_META['eu-ai-act'].reviewedOn).toBe('2026-12-30');
  expect(FRAMEWORK_META['eu-ai-act'].sourceNotes).toContain('2027-12-02');
  expect(FRAMEWORK_META['eu-ai-act'].sourceNotes).toContain('2028-08-02');
});
