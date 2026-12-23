import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_SCENARIO, STEPS } from '../core/scenario';
import { MAP_REQUESTS, OPENING_INDEX, OPENING_REQ } from '../core/mapRequests';
import { cedarEngine } from '../engines/cedar';
import { casbinEngine } from '../engines/casbin';
import { regoEngine } from '../engines/rego';
import { rebacConditionsEngine, rebacEngine } from '../engines/rebac';
import type { Verdict } from '../core/verdicts';
import { Opening } from './Opening';

const engines = [cedarEngine, regoEngine, casbinEngine, rebacEngine, rebacConditionsEngine];
const req = OPENING_REQ;
const allRules = STEPS[STEPS.length - 1].requirements;
const render = (verdicts: Verdict[]) =>
  renderToStaticMarkup(<Opening lang="en" req={req} verdicts={verdicts} />);

describe('the opening question', () => {
  it('is one the engines really split over, and does not say which one is out', async () => {
    const verdicts: Verdict[] = [];
    for (const e of engines) {
      const { decision } = await (await e.prepare(DEFAULT_SCENARIO, allRules)).decide(req);
      verdicts.push({ id: e.meta.id, decision });
    }
    const html = render(verdicts);
    expect(html).toContain('data-state="split"');
    expect(html.match(/data-odd="true"/g)).toHaveLength(1);
    // Last in the row, wherever the engine sits in the list.
    expect(html).toMatch(/data-odd="true"[^>]*>[^<]*<\/li><\/ul>/);
    for (const e of engines) expect(html).not.toContain(e.meta.name);
  });

  it('claims no result while an engine is still loading', () => {
    const html = render(
      engines.map((e, i) => ({ id: e.meta.id, decision: i ? 'deny' : undefined })),
    );
    expect(html).toContain('data-state="pending"');
    expect(html).not.toContain('data-odd');
  });

  it('does not count an engine that failed as one that agrees', () => {
    const html = render(
      engines.map((e, i) =>
        i === 1
          ? { id: e.meta.id, decision: 'deny', error: 'failed to load' }
          : { id: e.meta.id, decision: i === 3 ? 'allow' : 'deny' },
      ),
    );
    expect(html).toContain('3 engines say');
  });

  it('is one of the requests in the map, which is where its answers come from', () => {
    expect(MAP_REQUESTS[OPENING_INDEX]).toEqual(OPENING_REQ);
  });
});
