import { describe, expect, it } from 'vitest';
import { expectedDecision } from './oracle';
import { DEFAULT_SCENARIO, STEPS } from './scenario';
import { OPENING_STAGE, STAGE_QUESTION } from './stageQuestion';
import { runDifferential } from './diff';
import { cedarEngine } from '../engines/cedar';
import { casbinEngine } from '../engines/casbin';
import { regoEngine } from '../engines/rego';
import { rebacConditionsEngine, rebacEngine } from '../engines/rebac';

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

describe('the stage the lab opens at', () => {
  it('is the first one where the engines disagree, and its question shows it', async () => {
    const engines = [cedarEngine, regoEngine, casbinEngine, rebacEngine, rebacConditionsEngine];
    const split: number[] = [];
    for (const step of STEPS) {
      const report = await runDifferential(engines, DEFAULT_SCENARIO, step.requirements);
      expect(report.errors).toEqual({});
      if (report.divergences.length > 0) split.push(step.id);
    }
    expect(OPENING_STAGE).toBe(split[0]);

    const step = STEPS.find((s) => s.id === OPENING_STAGE)!;
    const q = STAGE_QUESTION[step.added];
    const asked = await runDifferential(engines, DEFAULT_SCENARIO, step.requirements, [q]);
    expect(asked.divergences).toHaveLength(1);
  });
});
