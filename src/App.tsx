import { STAGE_QUESTION } from './core/stageQuestion';
import { withCode } from './components/icons';
import { Fragment, useEffect, useRef, useState } from 'react';
import { ACTIONS, DEFAULT_SCENARIO, REQUIREMENTS, STEPS, enumerateRequests } from './core/scenario';
import type { AccessRequest, Decision } from './core/scenario';
import type { EngineResult, Evaluator, PolicyEngine } from './core/engine';
import { cedarEngine } from './engines/cedar';
import { buildPolicy, regoEngine, regoEvaluator } from './engines/rego';
import { casbinEngine } from './engines/casbin';
import {
  BUSINESS_HOURS,
  actionToRelation,
  explainRebac,
  rebacConditionsEngine,
  rebacEngine,
  type Variant,
} from './engines/rebac';
import { ensureRegoLoaded } from './engines/regoRuntime';
import { DayChart } from './components/DayChart';
import { DAY_HOURS, hh, minorityAt, splitHours } from './core/day';
import { MapKey, RequestMap } from './components/RequestMap';
import { deriveOutcome, rowKey } from './core/outcome';
import { RebacGraph } from './components/RebacGraph';
import { RegoEditor } from './components/RegoEditor';
import { SourceTabs } from './components/SourceTabs';
import { Opening } from './components/Opening';
import { Journey, type Lane } from './components/Journey';
import { SCENES } from './core/scenes';
import { CASES } from './core/cases';
import { Cases } from './components/Cases';
import { REQUEST_FIELDS, reaches } from './core/wire';
import {
  Glossary,
  Primer,
  Roster,
  Takeaways,
  World,
  type TakeawayFacts,
} from './components/Chapters';
import { awkwardIds, awkwardLabel } from './core/takeaways';
import { stageSummary, tallyState } from './core/tally';
import {
  GUIDE,
  LANGS,
  LANG_LABEL,
  RULE_BASIS,
  UI,
  fill,
  readStoredLang,
  storeLang,
  type Lang,
} from './i18n';

const ALL_ENGINES: PolicyEngine[] = [
  cedarEngine,
  regoEngine,
  casbinEngine,
  rebacEngine,
  rebacConditionsEngine,
];
const SCENARIO = DEFAULT_SCENARIO;
// mfa affects none of the requirements, so it is pinned to one value rather than
// doubling the number of columns in the map for nothing. The hours are the two edges
// of the business-hours window and the hour on each side of them, so the grid shows
// the decision actually flipping rather than sampling the middle of the day twice.
const MAP_HOURS = [8, 9, 17, 18];
const MAP_REQUESTS = enumerateRequests(SCENARIO, MAP_HOURS, [true]);
// The request the page opens on: the one the engines split over once every rule is in force.
const OPENING_REQ = SCENES[0].req;
const OPENING_INDEX = MAP_REQUESTS.findIndex(
  (r) =>
    r.subject === OPENING_REQ.subject &&
    r.action === OPENING_REQ.action &&
    r.resource === OPENING_REQ.resource &&
    r.context.hour === OPENING_REQ.context.hour,
);
const REPO = 'https://github.com/0-draft/authz-side-by-side';

/**
 * Hands the event loop back so a long sweep cannot freeze the page.
 *
 * scheduler.yield resumes at the head of the queue where it exists, so the sweep keeps
 * its priority instead of going to the back behind every pending timer.
 */
const yieldToBrowser = (): Promise<void> => {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (typeof scheduler?.yield === 'function') return scheduler.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
};

/**
 * Rego only joins once its wasm module has loaded. This returns a new array each
 * call, so effects depend on `regoReady` rather than on the array itself.
 */
function enginesFor(regoReady: boolean): PolicyEngine[] {
  return regoReady ? ALL_ENGINES : ALL_ENGINES.filter((e) => e.meta.id !== 'rego');
}

/**
 * An evaluator that fails reports deny with an error. For an edited policy that must
 * stop the run, or a policy that does not compile would pass as one denying everything.
 */
const failOnError = (ev: Evaluator): Evaluator => ({
  async decide(req) {
    const result = await ev.decide(req);
    if (result.error) throw new Error(result.error);
    return result;
  },
});

/** Every request in the map, in MAP_REQUESTS order. */
async function decideAll(ev: Evaluator): Promise<Decision[]> {
  const row: Decision[] = [];
  let sinceYield = performance.now();

  for (const req of MAP_REQUESTS) {
    row.push((await ev.decide(req)).decision);
    // The JS engines settle each decision in a microtask, so a plain loop never
    // returns to the event loop. That is free when a decision costs microseconds and
    // ruinous for Rego, where each one is a wasm evaluation: 72 back to back measured
    // as a single 185 ms task. Yielding on elapsed time costs the fast engines nothing.
    if (performance.now() - sinceYield > 4) {
      await yieldToBrowser();
      sinceYield = performance.now();
    }
  }
  return row;
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readStoredLang);
  const [stepId, setStepId] = useState(1);
  // The furthest stage opened so far. Later stages keep their result hidden, so the lab
  // can ask the reader to guess before the stage bar gives the answer away.
  const [reached, setReached] = useState(1);
  const goStage = (id: number) => {
    setStepId(id);
    // Open the stage on a question its new rule changes, so the rule is seen at work.
    const added = STEPS.find((s) => s.id === id)?.added;
    if (added && STAGE_QUESTION[added]) setReq(STAGE_QUESTION[added]);
    setReached((r) => Math.max(r, id));
  };
  const [regoReady, setRegoReady] = useState(false);
  const [rows, setRows] = useState<Record<string, Decision[]>>({});
  const [failures, setFailures] = useState<Record<string, string>>({});
  const [req, setReq] = useState<AccessRequest>({
    subject: 'alice',
    action: 'edit',
    resource: 'design-doc',
    // 08:00 is the hour before opening, which is where the classic model parts ways.
    context: { hour: MAP_HOURS[0], mfa: true },
  });
  // Every engine's answer to the current question at each hour of the day. Stored with
  // the question it answers, so a late result for an old question is never drawn.
  const [day, setDay] = useState<{ key: string; results: Record<string, EngineResult[]> }>({
    key: '',
    results: {},
  });
  // Evaluators are compiled once per stage and engine, then shared by the sweep and
  // the question. Rego compiles a module on prepare, which is worth not repeating.
  const evaluators = useRef(new Map<string, Promise<Evaluator>>());
  const [scene, setSceneId] = useState(SCENES[0].id);
  // Every request to play bumps this, so asking for the scene on screen replays it.
  const [sceneRun, setSceneRun] = useState(0);
  const setScene = (id: string) => {
    setSceneId(id);
    setSceneRun((n) => n + 1);
  };
  // The walkthrough runs with every rule in force, independent of the lab's stage.
  // Answers per scene and engine. The walkthrough runs with every rule in force, so an
  // answer never changes once computed: Rego arriving late only fills in its own lane,
  // instead of blanking the four that were already on screen.
  const [sceneResults, setSceneResults] = useState<Record<string, Record<string, EngineResult>>>(
    {},
  );
  // Rows already computed. Held in a ref so the sweep can skip them without making
  // itself a dependency of the effect that fills it.
  const computed = useRef<Set<string>>(new Set());
  const doneRef = useRef<HTMLParagraphElement>(null);

  const t = (l: { en: string; ja: string }) => l[lang];
  const engines = enginesFor(regoReady);
  // Engines that failed are left out of every comparison. Their rows never arrive, and
  // waiting on them held the page at "evaluating" indefinitely.
  const compared = engines.filter((e) => !failures[e.meta.id]);
  const comparedIds = compared.map((e) => e.meta.id);
  const step = STEPS.find((s) => s.id === stepId)!;
  const requirements = step.requirements;
  const dayKey = [stepId, regoReady, req.subject, req.action, req.resource].join('|');

  const evaluatorFor = (engine: PolicyEngine, sid: number): Promise<Evaluator> => {
    const k = rowKey(sid, engine.meta.id);
    let ev = evaluators.current.get(k);
    if (!ev) {
      ev = engine.prepare(SCENARIO, STEPS.find((s) => s.id === sid)!.requirements);
      evaluators.current.set(k, ev);
    }
    return ev;
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = UI.docTitle[lang];
    storeLang(lang);
  }, [lang]);

  // The OPA module is roughly 8 MB gzipped. Load it in the background so the page
  // is usable immediately, and let it join the comparison when it arrives.
  useEffect(() => {
    let alive = true;
    ensureRegoLoaded()
      .then(() => alive && setRegoReady(true))
      .catch((e: unknown) => {
        if (!alive) return;
        setFailures((f) => ({ ...f, rego: e instanceof Error ? e.message : String(e) }));
      });
    return () => {
      alive = false;
    };
  }, []);

  // Fill in every stage so the stage bar can show which engine broke where.
  //
  // One engine and one stage at a time, yielding between each: the whole sweep is
  // over a thousand evaluations, and running it as one uninterrupted chain froze the
  // page the moment the Rego module arrived. Rows are kept per engine, so Rego joining
  // adds its own rows instead of recomputing the engines that were already done.
  useEffect(() => {
    let alive = true;
    (async () => {
      // The stage on screen first, so the map fills before the stage bar does.
      const order = [stepId, ...STEPS.map((s) => s.id).filter((id) => id !== stepId)];
      for (const sid of order) {
        for (const engine of enginesFor(regoReady)) {
          const key = rowKey(sid, engine.meta.id);
          if (computed.current.has(key)) continue;
          try {
            // An evaluation error must not be counted as a deny vote, so it stops the
            // row and is reported as a failure instead.
            const row = await decideAll(failOnError(await evaluatorFor(engine, sid)));
            if (!alive) return;
            computed.current.add(key);
            setRows((prev) => ({ ...prev, [key]: row }));
          } catch (e: unknown) {
            if (!alive) return;
            const message = e instanceof Error ? e.message : String(e);
            setFailures((f) => ({ ...f, [engine.meta.id]: message }));
          }
          await yieldToBrowser();
        }
      }
    })();
    return () => {
      alive = false;
    };
    // enginesFor() returns a fresh array each call, so depend on the flag behind it.
  }, [regoReady, stepId]);

  // Ask the current question at every hour of the day, on every engine.
  useEffect(() => {
    let alive = true;
    (async () => {
      const next: Record<string, EngineResult[]> = {};
      for (const engine of enginesFor(regoReady)) {
        try {
          const ev = await evaluatorFor(engine, stepId);
          const out: EngineResult[] = [];
          for (const hour of DAY_HOURS) {
            out.push(await ev.decide({ ...req, context: { ...req.context, hour } }));
          }
          next[engine.meta.id] = out;
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : String(e);
          next[engine.meta.id] = DAY_HOURS.map(() => ({
            decision: 'deny' as const,
            reason: { en: 'The engine failed to run', ja: 'エンジンの実行に失敗した' },
            error: message,
          }));
        }
        await yieldToBrowser();
      }
      if (alive) setDay({ key: dayKey, results: next });
    })();
    return () => {
      alive = false;
    };
    // The question is fully described by dayKey; the hour is read from the results.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);

  const lastStep = STEPS[STEPS.length - 1].id;
  const sceneReq = SCENES.find((s) => s.id === scene)!.req;
  const sceneDone = useRef(new Set<string>());
  useEffect(() => {
    let alive = true;
    (async () => {
      for (const engine of enginesFor(regoReady)) {
        const k = `${scene}|${engine.meta.id}`;
        if (sceneDone.current.has(k)) continue;
        let r: EngineResult;
        try {
          r = await (await evaluatorFor(engine, lastStep)).decide(sceneReq);
        } catch (e: unknown) {
          r = {
            decision: 'deny',
            reason: { en: 'The engine failed to run', ja: 'エンジンの実行に失敗した' },
            error: e instanceof Error ? e.message : String(e),
          };
        }
        if (!alive) return;
        sceneDone.current.add(k);
        setSceneResults((prev) => ({
          ...prev,
          [scene]: { ...prev[scene], [engine.meta.id]: r },
        }));
        await yieldToBrowser();
      }
    })();
    return () => {
      alive = false;
    };
    // sceneReq and lastStep follow from scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, regoReady]);
  const lanes: Lane[] = engines.map((e) => ({
    meta: e.meta,
    wire: e.wire(sceneReq),
    carried: Object.fromEntries(
      REQUEST_FIELDS.map((f) => [f, reaches(e, sceneReq, f)]),
    ) as Lane['carried'],
    result: sceneResults[scene]?.[e.meta.id],
  }));

  const results: Record<string, EngineResult[] | undefined> = day.key === dayKey ? day.results : {};
  const hour = req.context.hour;
  const setHour = (h: number) => setReq((r) => ({ ...r, context: { ...r.context, hour: h } }));
  const split = splitHours(results);
  const splitNow = split.has(hour);
  const oddNow = minorityAt(results, hour);

  const outcome = deriveOutcome(rows, stepId, comparedIds);
  const selectedIndex = MAP_REQUESTS.findIndex(
    (r) =>
      r.subject === req.subject &&
      r.action === req.action &&
      r.resource === req.resource &&
      r.context.hour === req.context.hour,
  );
  // null means "still evaluating", which must not render as "everything agrees".
  const clashCount = outcome ? outcome.clash.filter(Boolean).length : null;
  const tally = tallyState(clashCount, compared.length, ALL_ENGINES.length);

  const projections = engines.map((e) => ({
    engine: e.meta,
    projection: e.project(SCENARIO, requirements, lang),
  }));

  // Measured, like the walkthrough: which engines' calls carry the hour at all, and
  // which rules each engine declared possible but forced with every rule in force.
  const allRules = STEPS[STEPS.length - 1].requirements;
  const takeaways: TakeawayFacts = {
    hourCarried: ALL_ENGINES.filter((e) => reaches(e, SCENES[0].req, 'hour')).map(
      (e) => e.meta.name,
    ),
    hourDropped: ALL_ENGINES.filter((e) => !reaches(e, SCENES[0].req, 'hour')).map(
      (e) => e.meta.name,
    ),
    awkward: ALL_ENGINES.flatMap(
      (e) =>
        awkwardLabel(
          lang,
          e.meta.name,
          awkwardIds(allRules, e.project(SCENARIO, allRules, lang).support),
        ) ?? [],
    ),
    awkwardIds: ALL_ENGINES.flatMap((e) =>
      awkwardIds(allRules, e.project(SCENARIO, allRules, lang).support).map(
        (r) => `${e.meta.id}:${r}`,
      ),
    ),
  };
  const chapters = [
    ['primer-h', GUIDE.primerHeading],
    ['world-h', GUIDE.worldHeading],
    ['rules-h', UI.rulesHeading],
    ['roster-h', GUIDE.rosterHeading],
    ['lab-h', UI.labHeading],
    ['journey-h', UI.journeyHeading],
    ['cases-h', UI.casesHeading],
    ['take-h', GUIDE.takeHeading],
    ['gloss-h', GUIDE.glossHeading],
  ] as const;
  const chapterNo = (id: string) => chapters.findIndex(([c]) => c === id) + 1;
  const heading = (id: string, text: string, focusable = false) => (
    <h2 id={id} tabIndex={focusable ? -1 : undefined}>
      <span className="ch-n" aria-hidden="true">
        {chapterNo(id)}
      </span>
      {text}
    </h2>
  );
  // The lab's parts are numbered under its chapter, so "5.2" can be pointed at.
  const labPart = (n: number) => (
    <span className="ch-n" aria-hidden="true">
      {chapterNo('lab-h')}.{n}
    </span>
  );
  const nextStep = STEPS.find((s) => s.id === stepId + 1);

  const explain = (variant: Variant) => explainRebac(SCENARIO, requirements, req, variant);
  const repLabel = { native: UI.repNative, awkward: UI.repAwkward, impossible: UI.repImpossible };

  const select = (field: 'subject' | 'action' | 'resource', options: readonly string[]) => (
    <select
      className="ask-field"
      aria-label={t(
        { subject: UI.askSubjectLabel, action: UI.askActionLabel, resource: UI.askResourceLabel }[
          field
        ],
      )}
      value={req[field]}
      onChange={(e) => setReq({ ...req, [field]: e.target.value })}
    >
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
  const hourField = (
    <select
      className="ask-field"
      aria-label={t(UI.hourLabel)}
      value={hour}
      onChange={(e) => setHour(Number(e.target.value))}
    >
      {DAY_HOURS.map((h) => (
        <option key={h} value={h}>
          {hh(h)}
        </option>
      ))}
    </select>
  );
  const users = SCENARIO.users;
  const docs = Object.keys(SCENARIO.documents);

  return (
    <>
      <a className="skip-link" href="#ask">
        {t(UI.askHeading)}
      </a>

      <header className="masthead">
        <div className="masthead-top">
          <p className="wordmark">Authz Side by Side</p>
          <div className="masthead-tools">
            <a href={REPO}>{t(UI.source)}</a>
            <div className="langswitch" role="group" aria-label={t(UI.langLabel)}>
              {LANGS.map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={l === lang}
                  onClick={() => setLang(l)}
                  lang={l}
                >
                  {LANG_LABEL[l]}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="masthead-body">
          <h1>{t(UI.title)}</h1>
          <Opening
            lang={lang}
            req={OPENING_REQ}
            verdicts={ALL_ENGINES.map((e) => ({
              id: e.meta.id,
              decision: rows[rowKey(lastStep, e.meta.id)]?.[OPENING_INDEX],
              error: failures[e.meta.id],
            }))}
          />
          <div className="intro">
            <p>{t(UI.intro)}</p>
            <p className="intro-read">{t(GUIDE.readFromTop)}</p>
          </div>
        </div>
        <nav className="toc" aria-labelledby="toc-h">
          <h2 id="toc-h" className="toc-h">
            {t(GUIDE.toc)}
          </h2>
          <ol>
            {chapters.map(([id, label], i) => (
              <li key={id}>
                <a href={`#${id}`}>
                  <span className="ch-n">{i + 1}</span>
                  {t(label)}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </header>

      <section className="chapter" aria-labelledby="primer-h">
        {heading('primer-h', t(GUIDE.primerHeading))}
        <Primer lang={lang} />
      </section>

      <section className="chapter" aria-labelledby="world-h">
        {heading('world-h', t(GUIDE.worldHeading))}
        <World lang={lang} scenario={SCENARIO} />
      </section>

      <section className="rules-block" aria-labelledby="rules-h">
        {heading('rules-h', t(UI.rulesHeading))}
        <ol className="rules">
          {(['R1', 'R2', 'R3', 'R4'] as const).map((id) => (
            <li key={id} className="rule-card" data-stored={id !== 'R3'}>
              <span className="rule-card-name">{t(REQUIREMENTS[id].name)}</span>
              <span className="rule-card-label">{t(REQUIREMENTS[id].label)}</span>
              <span className="rule-card-basis">{t(RULE_BASIS[id])}</span>
            </li>
          ))}
        </ol>
        <p className="lede rules-lede">{t(UI.rulesLede)}</p>
      </section>

      <section className="chapter" aria-labelledby="roster-h">
        {heading('roster-h', t(GUIDE.rosterHeading))}
        <Roster lang={lang} engines={ALL_ENGINES.map((e) => e.meta)} />
      </section>

      <section className="lab-intro" aria-labelledby="lab-h">
        {heading('lab-h', t(UI.labHeading))}
        <p className="lede">{t(UI.labLede)}</p>
      </section>

      <div className="lab">
        <nav className="stagebar" aria-label={t(UI.stagesLabel)}>
          <ol>
            {STEPS.map((s) => {
              const sum = stageSummary(
                deriveOutcome(rows, s.id, comparedIds),
                compared.length,
                ALL_ENGINES.length,
              );
              const hidden = s.id > reached;
              const split = !hidden && sum.state === 'disagree';
              const status = hidden
                ? t(UI.stageUnseen)
                : sum.state === 'evaluating'
                  ? t(UI.stagePending)
                  : sum.state === 'agree-partial'
                    ? t(UI.stageAgreePartial)
                    : sum.state === 'agree'
                      ? t(UI.stageAgree)
                      : sum.outliers.length > 0
                        ? sum.outliers
                            .map(
                              ([id, n]) =>
                                `${ALL_ENGINES.find((e) => e.meta.id === id)!.meta.name}: ${fill(t(UI.stageSplit), n)}`,
                            )
                            .join(', ')
                        : fill(t(UI.stageSplit), sum.clashes ?? 0);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-current={s.id === stepId ? 'step' : undefined}
                    onClick={() => goStage(s.id)}
                  >
                    <span className="sb-n">{s.id}</span>
                    <span className="sb-body">
                      <span className="sb-title">{t(s.title)}</span>
                      <span className="sb-count" data-split={split} aria-hidden="true">
                        {hidden
                          ? '?'
                          : sum.state === 'evaluating'
                            ? '…'
                            : split
                              ? fill(t(UI.stageSplitShort), sum.clashes ?? 0)
                              : t(UI.stageAgreeShort)}
                      </span>
                      <span className="sb-status" data-split={split}>
                        {status}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <main>
          {(!regoReady && !failures.rego) || Object.keys(failures).length > 0 ? (
            <div className="notices">
              {!regoReady && !failures.rego && <p className="notice">{t(UI.regoLoading)}</p>}
              {Object.keys(failures).length > 0 && (
                <p className="notice failed" role="alert">
                  {t(UI.engineFailed)}{' '}
                  {Object.entries(failures).map(([id, message]) => (
                    <span key={id}>
                      {ALL_ENGINES.find((e) => e.meta.id === id)?.meta.name ?? id}: {message}
                    </span>
                  ))}
                </p>
              )}
            </div>
          ) : null}

          <section className="rule" aria-label={t(UI.stageAdds)}>
            <span className="rule-id">{t(REQUIREMENTS[step.added].name)}</span>
            <p className="rule-added">{t(REQUIREMENTS[step.added].label)}</p>
            <p className="rule-pain">{t(step.pain)}</p>
            {nextStep ? (
              <button
                type="button"
                className="next-rule"
                onClick={() => {
                  goStage(nextStep.id);
                  // On the last stage this button is replaced by a line of text, which
                  // would drop focus to the body. Keep it in the rule panel instead.
                  if (nextStep.id === lastStep) {
                    requestAnimationFrame(() => doneRef.current?.focus());
                  }
                }}
              >
                {fill(t(GUIDE.nextRule), t(REQUIREMENTS[nextStep.added].label))}
              </button>
            ) : (
              <p className="next-rule-done" tabIndex={-1} ref={doneRef}>
                {t(GUIDE.allRules)}
              </p>
            )}
          </section>

          <section className="block" id="ask" aria-labelledby="ask-h">
            <h2 id="ask-h" tabIndex={-1}>
              {labPart(1)}
              {t(UI.askHeading)}
            </h2>
            <p className="question">
              {/* The word order differs by language, so the sentence is a template whose
                slots are the four fields of the request. */}
              {t(UI.askSentence)
                .split(/(%[sarh])/)
                .map((part, i) =>
                  part === '%s' ? (
                    <Fragment key={i}>{select('subject', users)}</Fragment>
                  ) : part === '%a' ? (
                    <Fragment key={i}>{select('action', ACTIONS)}</Fragment>
                  ) : part === '%r' ? (
                    <Fragment key={i}>{select('resource', docs)}</Fragment>
                  ) : part === '%h' ? (
                    <Fragment key={i}>{hourField}</Fragment>
                  ) : (
                    part
                  ),
                )}
            </p>
            <DayChart
              lang={lang}
              engines={engines.map((e) => e.meta)}
              results={results}
              hour={hour}
              onHour={setHour}
              showHours={requirements.includes('R3')}
            />
            <p className="caption">{t(UI.askLede)}</p>

            <div className="why">
              <dl>
                {engines.map((e) => {
                  const r = results[e.meta.id]?.[hour];
                  return (
                    <div key={e.meta.id} data-odd={oddNow.has(e.meta.id)}>
                      <dt>{e.meta.name}</dt>
                      <dd>{r ? (r.error ?? t(r.reason)) : t(UI.evaluating)}</dd>
                    </div>
                  );
                })}
              </dl>
              {splitNow && (
                <aside className="redline">
                  <p className="redline-head">{fill(t(UI.splitHere), hh(hour))}</p>
                  <p>
                    {engines
                      .filter((e) => oddNow.has(e.meta.id))
                      .flatMap((e) => {
                        const s = e.project(SCENARIO, requirements, lang).support;
                        const missing = requirements.find((rq) => s[rq]?.level === 'impossible');
                        return missing
                          ? [
                              fill(
                                t(UI.cannotExpress),
                                e.meta.name,
                                t(REQUIREMENTS[missing].label),
                                t(s[missing].note),
                              ),
                            ]
                          : [];
                      })
                      .join(' ') || t(UI.clashGeneric)}
                  </p>
                </aside>
              )}
            </div>
          </section>

          <section className="block" aria-labelledby="map-h">
            <h2 id="map-h">
              {labPart(2)}
              {t(UI.mapHeading)}
            </h2>
            <p className="lede">
              {fill(
                t(UI.mapLede),
                MAP_REQUESTS.length,
                users.length,
                ACTIONS.length,
                docs.length,
                MAP_HOURS.length,
              )}
            </p>
            <p className="tally" data-tally={tally} aria-live="polite">
              {tally === 'evaluating' ? (
                t(UI.evaluating)
              ) : tally === 'agree-partial' ? (
                fill(
                  t(UI.tallyCleanPartial),
                  compared.length,
                  ALL_ENGINES.length,
                  MAP_REQUESTS.length,
                )
              ) : tally === 'agree' ? (
                fill(t(UI.tallyClean), MAP_REQUESTS.length)
              ) : (
                <>
                  <b>{clashCount}</b> {fill(t(UI.tallyClash), MAP_REQUESTS.length)}
                </>
              )}
            </p>
            <details className="map-more">
              <summary>{fill(t(UI.mapShow), MAP_REQUESTS.length)}</summary>
              <MapKey lang={lang} />
              <RequestMap
                lang={lang}
                engines={compared.map((e) => e.meta)}
                requests={MAP_REQUESTS}
                outcome={outcome}
                selected={selectedIndex}
                onSelect={(i) => {
                  setReq(MAP_REQUESTS[i]);
                  // The answer is drawn above, so take focus there too. Scrolling alone left
                  // keyboard and screen-reader users inside the grid, away from what changed.
                  const askHeading = document.getElementById('ask-h');
                  askHeading?.focus({ preventScroll: true });
                  document.getElementById('ask')?.scrollIntoView({ block: 'start' });
                }}
              />
              <p className="scroll-hint">{t(UI.scrollHintMap)}</p>
            </details>
          </section>

          <section className="block" aria-labelledby="graph-h">
            <h2 id="graph-h">
              {labPart(3)}
              {t(UI.graphHeading)}
            </h2>
            <p className="lede">
              {t(UI.graphLede)}
              {lang === 'ja' ? '' : ' '}
              {t(requirements.includes('R3') ? UI.graphLedeHours : UI.graphLedeBefore)}
            </p>
            <div className="graphs">
              {(['classic', 'conditions'] as const).map((variant) => {
                const x = explain(variant);
                const relation = actionToRelation(req.action);
                return (
                  <figure className="graph" key={variant}>
                    <figcaption>
                      <span className="graph-name">
                        {t(variant === 'classic' ? UI.variantClassic : UI.variantConditions)}
                      </span>
                      <span className="graph-result" data-d={x.ok ? 'allow' : 'deny'}>
                        {fill(t(x.ok ? UI.graphReached : UI.graphNotReached), relation)}
                      </span>
                    </figcaption>
                    {/* On a phone the graph keeps a readable size and scrolls sideways. */}
                    <div
                      className="graph-scroll"
                      tabIndex={0}
                      role="region"
                      aria-label={t(UI.graphAlt)}
                    >
                      <RebacGraph
                        tuples={x.tuples}
                        path={x.path}
                        label={t(UI.graphAlt)}
                        conditionState={(tp) => {
                          if (!tp.condition) return undefined;
                          const holds = BUSINESS_HOURS.holds(req.context);
                          return {
                            holds,
                            caption: fill(
                              t(holds ? UI.conditionTrue : UI.conditionFalse),
                              hh(hour),
                            ),
                          };
                        }}
                      />
                    </div>
                    <p className="scroll-hint">{t(UI.scrollHint)}</p>
                    <details className="trace">
                      <summary>{t(UI.traceLabel)}</summary>
                      <pre tabIndex={0}>{x.trace.join('\n')}</pre>
                    </details>
                  </figure>
                );
              })}
            </div>
          </section>

          <section className="block" aria-labelledby="matrix-h">
            <h2 id="matrix-h">
              {labPart(4)}
              {t(UI.matrixHeading)}
            </h2>
            <p className="lede">{t(UI.matrixLede)}</p>
            <div className="scroll-x" tabIndex={0} role="region" aria-labelledby="matrix-h">
              <table className="express">
                <thead>
                  <tr>
                    <td />
                    {requirements.map((rq) => (
                      <th scope="col" key={rq}>
                        <span className="rule-id">{t(REQUIREMENTS[rq].name)}</span>
                        <span className="express-rule">{t(REQUIREMENTS[rq].label)}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {projections.map(({ engine, projection }) => (
                    <tr key={engine.id}>
                      <th scope="row">{engine.name}</th>
                      {requirements.map((rq) => {
                        const s = projection.support[rq];
                        return (
                          <td key={rq} data-l={s.level}>
                            <span className="rep">
                              <i aria-hidden="true" />
                              {t(repLabel[s.level])}
                            </span>
                            {/* Only a forced or impossible rule needs its reason on the page;
                              "fits the language" speaks for itself. */}
                            {s.level !== 'native' && (
                              <span className="rep-note">{withCode(t(s.note))}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="scroll-hint">{t(UI.scrollHintTable)}</p>
          </section>

          <section className="block" aria-labelledby="proj-h">
            <h2 id="proj-h">
              {labPart(5)}
              {t(UI.projHeading)}
            </h2>
            <p className="lede">{t(UI.projLede)}</p>
            <SourceTabs lang={lang} items={projections} />
          </section>

          {/* Without the OPA module there is nothing to edit against; the notice above
            already says why, so the section is left out rather than waiting forever. */}
          {!failures.rego && (
            <section className="block" aria-labelledby="edit-h">
              <h2 id="edit-h">
                {labPart(6)}
                {t(UI.editHeading)}
              </h2>
              <p className="lede">
                {t(UI.editLede)}
                {lang === 'ja' ? '' : ' '}
                {t(requirements.includes('R3') ? UI.editTry : UI.editTryLater)}
              </p>
              <RegoEditor
                // Remount on a new stage, so an edit is not carried across to rules it was
                // not written against. A language switch only changes the comments, so the
                // editor keeps the edit and swaps in the translated text only if untouched.
                key={stepId}
                lang={lang}
                initial={buildPolicy(requirements, lang)}
                requests={MAP_REQUESTS}
                shipped={regoReady ? rows[rowKey(stepId, 'rego')] : undefined}
                evaluate={(policy) => decideAll(failOnError(regoEvaluator(SCENARIO, policy)))}
              />
            </section>
          )}
          {nextStep && (
            <button
              type="button"
              className="lab-next"
              onClick={() => {
                goStage(nextStep.id);
                document.getElementById('lab-h')?.scrollIntoView({ block: 'start' });
              }}
            >
              {fill(t(UI.labNext), nextStep.id)}
            </button>
          )}
        </main>
      </div>

      <section className="block journey-block" aria-labelledby="journey-h">
        {heading('journey-h', t(UI.journeyHeading), true)}
        <p className="lede">{t(UI.journeyLede)}</p>
        <Journey
          lang={lang}
          run={sceneRun}
          scenes={SCENES}
          scene={scene}
          onScene={setScene}
          lanes={lanes}
          total={ALL_ENGINES.length}
        />
      </section>

      <section className="cases-block" aria-labelledby="cases-h">
        {heading('cases-h', t(UI.casesHeading))}
        <p className="lede">{fill(t(UI.casesLede), chapterNo('journey-h'))}</p>
        <Cases
          lang={lang}
          cases={CASES}
          engineName={(id) => ALL_ENGINES.find((e) => e.meta.id === id)?.meta.name ?? id}
          onTry={(id) => {
            setScene(id);
            // Move focus with the view, as the request map does: scrolling alone leaves
            // keyboard and screen-reader users back at the card they pressed.
            document.getElementById('journey-h')?.focus({ preventScroll: true });
            document.getElementById('journey-h')?.scrollIntoView({ block: 'start' });
          }}
        />
      </section>

      <section className="chapter" aria-labelledby="take-h">
        {heading('take-h', t(GUIDE.takeHeading))}
        <Takeaways lang={lang} facts={takeaways} />
      </section>

      <section className="chapter" aria-labelledby="gloss-h">
        {heading('gloss-h', t(GUIDE.glossHeading))}
        <p className="lede">{t(GUIDE.glossLede)}</p>
        <Glossary lang={lang} />
      </section>

      <footer className="foot">
        <div className="foot-inner">
          <p>{t(UI.footer)}</p>
          <p>
            <a href={REPO}>{t(UI.source)}</a>
          </p>
        </div>
      </footer>
    </>
  );
}
