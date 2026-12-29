import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from './App';
import { RequestMap } from './components/RequestMap';
import { DEFAULT_SCENARIO, STEPS, enumerateRequests } from './core/scenario';
import { hh } from './core/day';
import { OPENING_STAGE, STAGE_QUESTION } from './core/stageQuestion';
import { expectedDecision } from './core/oracle';
import { cedarEngine } from './engines/cedar';
import { casbinEngine } from './engines/casbin';
import { regoEngine } from './engines/rego';
import { rebacConditionsEngine, rebacEngine } from './engines/rebac';
import { Journey, type Lane } from './components/Journey';
import { SCENES } from './core/scenes';
import { REQUEST_FIELDS, reaches } from './core/wire';

describe('first paint', () => {
  it('counts every engine in the walkthrough, including one still loading', () => {
    // Before Rego arrives four lanes answer. The total must still be five, or an
    // agreement among four would be announced as every engine agreeing.
    const html = renderToStaticMarkup(<App />);
    expect(html).toMatch(/class="journey-summary"[^>]*data-total="5"/);
  });

  it('reports that it is still evaluating, not that the engines agree', () => {
    // renderToStaticMarkup runs no effects, so this is exactly what a browser paints
    // before the sweep has produced a single row. Treating "not computed yet" as "no
    // disagreements" previously made the page assert that all 72 requests agreed, next
    // to an empty grid, on stage 3, where 8 of them do not.
    //
    // The assertion is on the state the summary line is in, not on its wording. An
    // earlier version of this test matched an English sentence, and rewording that
    // sentence silently disarmed it: the regression could be reintroduced with the
    // whole suite still green.
    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('data-tally="evaluating"');
    expect(html).not.toContain('data-tally="agree"');
    expect(html).not.toContain('data-tally="agree-partial"');
    expect(html).not.toContain('data-tally="disagree"');
  });
});

describe('what the page leads with', () => {
  const html = renderToStaticMarkup(<App />);

  it('gives every engine exactly one verdict line, before the first chapter', () => {
    const lines = [...html.matchAll(/data-engines="([^"]*)"/g)];
    const named = lines.flatMap((m) => m[1].split(' '));
    const engines = [cedarEngine, regoEngine, casbinEngine, rebacEngine, rebacConditionsEngine];
    expect(named.sort()).toEqual(engines.map((e) => e.meta.id).sort());
    expect(lines.at(-1)!.index).toBeLessThan(html.indexOf('id="primer-h"'));
  });

  it('opens the lab at the opening stage, on that stage’s question', () => {
    const current = html.match(/aria-current="step"[^>]*><span class="sb-n">(\d)</)?.[1];
    expect(Number(current)).toBe(OPENING_STAGE);
    const q = STAGE_QUESTION[STEPS.find((s) => s.id === OPENING_STAGE)!.added];
    const ask = html.slice(html.indexOf('class="question"'));
    const picked = [...ask.matchAll(/<option[^>]*selected=""[^>]*>([^<]*)</g)].slice(0, 4);
    expect(picked.map((m) => m[1])).toEqual([q.subject, q.action, q.resource, hh(q.context.hour)]);
  });

  it('keeps the request matrix folded', () => {
    const grid = html.indexOf('class="rmap"');
    const fold = html.lastIndexOf('<details', grid);
    expect(grid).toBeGreaterThan(-1);
    expect(html.slice(fold, grid)).toMatch(/^<details class="map-more"><summary>/);
  });
});

describe('the request map', () => {
  it('renders when the question above is at an hour the map does not plot', () => {
    // The chart lets the hour go anywhere in 0-23 while the map only has 08, 09, 17 and
    // 18, so the selection is -1 most of the time. Reading the request at that index
    // threw and blanked the whole page the first time the chart was dragged.
    const requests = enumerateRequests(DEFAULT_SCENARIO, [8, 9, 17, 18]);
    const render = () =>
      renderToStaticMarkup(
        <RequestMap
          lang="en"
          engines={[cedarEngine.meta]}
          requests={requests}
          outcome={null}
          selected={-1}
          onSelect={() => {}}
        />,
      );
    expect(render).not.toThrow();
    expect(render()).not.toContain('data-sel="true"');
  });
});

describe('the walkthrough', () => {
  const lanesFor = (decisions: (['allow' | 'deny', string?] | undefined)[]) => {
    const engines = [cedarEngine, regoEngine, casbinEngine, rebacEngine, rebacConditionsEngine];
    const req = SCENES[0].req;
    return engines.map((e, i): Lane => {
      const d = decisions[i];
      return {
        meta: e.meta,
        wire: e.wire(req),
        carried: Object.fromEntries(
          REQUEST_FIELDS.map((f) => [f, reaches(e, req, f)]),
        ) as Lane['carried'],
        result: d && { decision: d[0], reason: { en: '', ja: '' }, error: d[1] },
      };
    });
  };
  // Reduced motion starts on the verdict, which is the frame whose claim is under test.
  const render = (lanes: Lane[]) => {
    const prev = globalThis.matchMedia;
    globalThis.matchMedia = (() => ({ matches: true })) as unknown as typeof matchMedia;
    try {
      return renderToStaticMarkup(
        <Journey
          lang="en"
          scenes={SCENES}
          scene={SCENES[0].id}
          run={0}
          onScene={() => {}}
          lanes={lanes}
          total={lanes.length}
        />,
      );
    } finally {
      globalThis.matchMedia = prev;
    }
  };

  it('does not single out an engine because others failed', () => {
    // Failures carry decision deny. Counted as votes, four errors against one allow made
    // the one engine that answered look like the odd one out.
    const html = render(
      lanesFor([['deny', 'x'], ['deny', 'x'], ['deny', 'x'], ['allow'], ['deny', 'x']]),
    );
    expect(html).toContain('data-state="agree"');
    expect(html).toContain('data-odd="false"');
    expect(html).not.toContain('data-odd="true"');
  });

  it('marks the one engine out of line once every engine has answered', () => {
    const html = render(lanesFor([['deny'], ['deny'], ['deny'], ['allow'], ['deny']]));
    expect(html).toContain('data-state="split"');
    expect(html.match(/data-odd="true"/g)).toHaveLength(1);
  });

  const attr = (html: string, name: string) =>
    html.match(new RegExp(`class="journey-summary"[^>]*\\b${name}="([^"]*)"`))?.[1];

  it('calls an agreement among the loaded engines partial, not total', () => {
    // Rego loads late, so for a while four lanes answer out of five engines.
    const lanes = lanesFor([['deny'], ['deny'], ['deny'], ['deny'], ['deny']]).slice(0, 4);
    const html = renderToStaticMarkup(
      <Journey
        lang="en"
        scenes={SCENES}
        scene={SCENES[0].id}
        run={0}
        onScene={() => {}}
        lanes={lanes}
        total={5}
      />,
    );
    // Rendered with motion: the claim is held back until the verdict beat.
    expect(attr(html, 'data-scope')).toBe('loaded');
    expect(attr(html, 'data-answered')).toBe('4');
  });

  it('says an agreement covers only the engines that ran, and names the ones that failed', () => {
    const html = render(lanesFor([['deny', 'x'], ['deny'], ['deny'], ['deny'], ['deny']]));
    expect(attr(html, 'data-scope')).toBe('ran');
    expect(attr(html, 'data-failed')).toBe('cedar');
    expect(attr(html, 'data-answered')).toBe('4');
  });

  it('reports a total failure as failed, not as still waiting', () => {
    const all = lanesFor([
      ['deny', 'x'],
      ['deny', 'x'],
      ['deny', 'x'],
      ['deny', 'x'],
      ['deny', 'x'],
    ]);
    const html = render(all);
    expect(attr(html, 'data-state')).toBe('failed');
    expect(attr(html, 'data-failed')).toBe('cedar rego casbin rebac rebac-cond');
  });

  it('blames the hour only when the hour never reached the engine that is out', () => {
    // Classic ReBAC alone is out: it never received the hour.
    const classic = render(lanesFor([['deny'], ['deny'], ['deny'], ['allow'], ['deny']]));
    expect(attr(classic, 'data-blames-hour')).toBe('true');
    // The conditions model alone is out: it did receive the hour, so the hour is not why.
    const cond = render(lanesFor([['deny'], ['deny'], ['deny'], ['deny'], ['allow']]));
    expect(attr(cond, 'data-blames-hour')).toBe('false');
  });

  it('claims nothing while an engine is still answering', () => {
    const html = render(lanesFor([['deny'], undefined, ['deny'], ['allow'], ['deny']]));
    expect(html).toContain('data-state="pending"');
    expect(html).not.toContain('data-odd="true"');
  });
});

describe('the teaching chapters', () => {
  const html = renderToStaticMarkup(<App />);
  const attr = (name: string) =>
    [...html.matchAll(new RegExp(`${name}="([^"]*)"`, 'g'))].map((m) => m[1]);

  it('states every stored fact of the scenario, and nothing else', () => {
    // The setting chapter is built from the scenario. If it were written by hand it could
    // drift from what the engines are actually given, and the page would teach facts the
    // comparison never used.
    const expected = new Set<string>();
    for (const [id, d] of Object.entries(DEFAULT_SCENARIO.documents)) {
      expected.add(`owner:${d.owner}:${id}`);
      expected.add(`in:${id}:${d.folder}`);
      expected.add(`${d.isPublic ? 'public' : 'private'}:${id}:`);
    }
    for (const [id, f] of Object.entries(DEFAULT_SCENARIO.folders)) {
      for (const admin of f.admins) expected.add(`admin:${admin}:${id}`);
    }
    expect(new Set(attr('data-fact'))).toEqual(expected);
  });

  it('names, as dropping the hour, exactly the engines whose call does not carry it', () => {
    const req = SCENES[0].req;
    const engines = [cedarEngine, regoEngine, casbinEngine, rebacEngine, rebacConditionsEngine];
    const dropped = engines.filter((e) => !reaches(e, req, 'hour')).map((e) => e.meta.name);
    const carried = engines.filter((e) => reaches(e, req, 'hour')).map((e) => e.meta.name);
    expect(dropped).toEqual([rebacEngine.meta.name]);
    expect(attr('data-hour-dropped')).toEqual([dropped.join('|')]);
    expect(attr('data-hour-carried')).toEqual([carried.join('|')]);
    // Between them, the two lists name every engine once.
    expect([...carried, ...dropped].sort()).toEqual(engines.map((e) => e.meta.name).sort());
  });

  it('lists as forced exactly the rules the engines declare possible but forced', () => {
    const engines = [cedarEngine, regoEngine, casbinEngine, rebacEngine, rebacConditionsEngine];
    const all = ['R1', 'R2', 'R3', 'R4'];
    const declared = engines.flatMap((e) => {
      const s = e.project(DEFAULT_SCENARIO, all, 'en').support;
      return all.filter((r) => s[r].level === 'awkward').map((r) => `${e.meta.id}:${r}`);
    });
    expect(new Set(attr('data-awkward')[0].split('|'))).toEqual(new Set(declared));
  });

  it('the default-deny example in the rules chapter holds for the scenario', () => {
    // The copy says alice cannot view her own design-doc: she owns it, it is not public,
    // and no rule lets an owner view. If the scenario changes, this has to fail first.
    const doc = DEFAULT_SCENARIO.documents['design-doc'];
    expect(doc.owner).toBe('alice');
    expect(doc.isPublic).toBe(false);
    const all = STEPS[STEPS.length - 1].requirements;
    for (let hour = 0; hour < 24; hour++) {
      const req = {
        subject: 'alice',
        action: 'view' as const,
        resource: 'design-doc',
        context: { hour, mfa: true },
      };
      expect(expectedDecision(DEFAULT_SCENARIO, all, req)).toBe('deny');
    }
  });
});
