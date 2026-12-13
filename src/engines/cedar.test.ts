import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, STEPS, type AccessRequest } from '../core/scenario';
import { cedarEngine } from './cedar';

const ask = (
  subject: string,
  action: AccessRequest['action'],
  resource: string,
): AccessRequest => ({
  subject,
  action,
  resource,
  context: { hour: 10, mfa: true },
});

describe('Cedar names the rule that allowed a request', () => {
  // The policies go in keyed by rule id, so the determining policy is a rule the reader
  // has seen, not an anonymous policy0 from Cedar's own numbering.
  it.each([
    [ask('alice', 'edit', 'design-doc'), 'R1', 'Owner'],
    [ask('bob', 'edit', 'design-doc'), 'R2', 'Folder admin'],
    [ask('bob', 'view', 'postmortem'), 'R4', 'Public'],
  ])('%o is allowed by %s', async (req, rule, name) => {
    const engine = await cedarEngine.prepare(DEFAULT_SCENARIO, STEPS.at(-1)!.requirements);
    const result = await engine.decide(req);
    expect(result.decision).toBe('allow');
    expect(result.detail).toEqual([`determining policy: ${rule}`]);
    expect(result.reason.en).toContain(name);
    expect(result.reason.en).not.toMatch(/policy\d/);
  });
});
