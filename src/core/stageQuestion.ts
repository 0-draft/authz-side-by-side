import type { AccessRequest } from './scenario';

/**
 * The question the lab asks when a stage is opened, keyed by the rule that stage adds.
 * Each is chosen so the new rule changes its answer; stageQuestion.test.ts checks that
 * against the oracle, so a question that no longer shows its rule fails the build.
 */
export const STAGE_QUESTION: Record<string, AccessRequest> = {
  R1: {
    subject: 'alice',
    action: 'edit',
    resource: 'design-doc',
    context: { hour: 10, mfa: true },
  },
  R2: { subject: 'bob', action: 'edit', resource: 'design-doc', context: { hour: 10, mfa: true } },
  R3: { subject: 'alice', action: 'edit', resource: 'design-doc', context: { hour: 8, mfa: true } },
  R4: { subject: 'bob', action: 'view', resource: 'postmortem', context: { hour: 10, mfa: true } },
};
