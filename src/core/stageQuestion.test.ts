import { describe, expect, it } from 'vitest';
import { expectedDecision } from './oracle';
import { DEFAULT_SCENARIO, STEPS } from './scenario';
import { STAGE_QUESTION } from './stageQuestion';

describe('the question each lab stage opens with', () => {
  it.each(STEPS.map((s, i) => [s.id, s, STEPS[i - 1]] as const))(
    'stage %i asks a question its new rule changes',
    (_, step, previous) => {
      const q = STAGE_QUESTION[step.added];
      const before = expectedDecision(DEFAULT_SCENARIO, previous?.requirements ?? [], q);
      const after = expectedDecision(DEFAULT_SCENARIO, step.requirements, q);
      expect(after).not.toBe(before);
    },
  );
});
