// The chapters that teach the basics before the comparison, and the two that close it.
//
// Nothing here states which engine can or cannot do what on its own authority: the
// facts come from the scenario, the engine names and origins from each engine's meta,
// and the takeaways that name engines are computed by the caller from wire() and the
// declared support table.
import type { ReactNode } from 'react';
import type { EngineMeta } from '../core/engine';
import type { Scenario } from '../core/scenario';
import { GUIDE, UI, fill, type L, type Lang } from '../i18n';
import { Chip } from './Entity';
import { Icons, sentence } from './icons';

type T = (l: L) => string;
const tr =
  (lang: Lang): T =>
  (l) =>
    l[lang];

/** The four kinds of chip with what each colour means. */
export function Legend({ lang }: { lang: Lang }) {
  const t = tr(lang);
  return (
    <ul className="legend">
      <li>
        <span className="swatch" data-k="user" />
        {t(GUIDE.legendUser)}
      </li>
      <li>
        <span className="swatch" data-k="action" />
        {t(GUIDE.legendAction)}
      </li>
      <li>
        <span className="swatch" data-k="object" />
        {t(GUIDE.legendObject)}
      </li>
      <li>
        <span className="swatch" data-k="context" />
        {t(GUIDE.legendContext)}
      </li>
    </ul>
  );
}

export function Primer({ lang }: { lang: Lang }) {
  const t = tr(lang);
  return (
    <>
      <p className="lede">{t(GUIDE.primerAuthn)}</p>
      <p className="lede">{t(GUIDE.primerWhy)}</p>
      <p className="primer-q">{t(GUIDE.primerQuestion)}</p>
      <ol className="parts">
        <li>
          <Chip kind="user" value="alice" />
          <span>{t(GUIDE.primerWho)}</span>
        </li>
        <li>
          <Chip kind="action" value="edit" />
          <span>{t(GUIDE.primerDoes)}</span>
        </li>
        <li>
          <Chip kind="object" value="design-doc" />
          <span>{t(GUIDE.primerTo)}</span>
        </li>
        <li>
          <Chip kind="context" value="08:00" />
          <span>{t(GUIDE.primerWhen)}</span>
        </li>
      </ol>

      <figure className="flow" aria-label={t(GUIDE.primerFlowEngine)}>
        <div className="flow-box">
          {Icons.app()}
          <span>{t(GUIDE.primerFlowApp)}</span>
        </div>
        <div className="flow-arrow">
          <span>{t(GUIDE.primerFlowAsk)}</span>
        </div>
        <div className="flow-box flow-engine">
          <span className="flow-engine-name">
            {Icons.engine()}
            {t(GUIDE.primerFlowEngine)}
          </span>
          <span className="flow-part">{t(GUIDE.primerFlowRules)}</span>
          <span className="flow-part">{t(GUIDE.primerFlowFacts)}</span>
        </div>
        <div className="flow-arrow">
          <span>{t(GUIDE.primerFlowAnswer)}</span>
        </div>
        <div className="flow-box flow-answer">
          <span className="flow-verdict" data-d="allow">
            {t(UI.allowWord)}
          </span>
          <span className="flow-verdict" data-d="deny">
            {t(UI.denyWord)}
          </span>
        </div>
      </figure>

      <p className="lede">{t(GUIDE.primerPep)}</p>
      <p className="primer-key">{t(GUIDE.primerThree)}</p>
      <p className="lede">{t(GUIDE.primerDeny)}</p>

      <p className="primer-q">{t(GUIDE.primerModels)}</p>
      <dl className="models">
        <div>
          <dt>RBAC</dt>
          <dd>{t(GUIDE.modelRbac)}</dd>
        </div>
        <div>
          <dt>ABAC</dt>
          <dd>{t(GUIDE.modelAbac)}</dd>
        </div>
        <div>
          <dt>ReBAC</dt>
          <dd>{t(GUIDE.modelRebac)}</dd>
        </div>
      </dl>
    </>
  );
}

/** Every stored fact of the scenario, one sentence each, built from the data itself. */
export function World({ lang, scenario }: { lang: Lang; scenario: Scenario }) {
  const t = tr(lang);
  const doc = (id: string) => <Chip kind="object" value={id} />;
  const folder = (id: string) => <Chip kind="object" value={id} folder />;
  const facts: { key: string; body: ReactNode[]; icon?: ReactNode }[] = [];
  // key is `kind:subject:object`, exposed as data-fact so tests can check what is stated.
  for (const [id, d] of Object.entries(scenario.documents)) {
    facts.push({
      key: `owner:${d.owner}:${id}`,
      body: sentence(t(GUIDE.factOwner), <Chip kind="user" value={d.owner} />, doc(id)),
    });
  }
  for (const [id, f] of Object.entries(scenario.folders)) {
    for (const admin of f.admins) {
      facts.push({
        key: `admin:${admin}:${id}`,
        body: sentence(t(GUIDE.factAdmin), <Chip kind="user" value={admin} />, folder(id)),
      });
    }
  }
  for (const [id, d] of Object.entries(scenario.documents)) {
    facts.push({
      key: `in:${id}:${d.folder}`,
      body: sentence(t(GUIDE.factIn), doc(id), folder(d.folder)),
    });
  }
  for (const [id, d] of Object.entries(scenario.documents)) {
    facts.push({
      key: `${d.isPublic ? 'public' : 'private'}:${id}:`,
      body: sentence(t(d.isPublic ? GUIDE.factPublic : GUIDE.factPrivate), doc(id)),
      icon: d.isPublic ? Icons.globe() : Icons.lock(),
    });
  }
  return (
    <>
      <p className="lede">
        {fill(
          t(GUIDE.worldLede),
          scenario.users.length,
          Object.keys(scenario.folders).length,
          Object.keys(scenario.documents).length,
        )}
      </p>
      <Legend lang={lang} />
      <ul className="facts">
        {facts.map((f) => (
          <li key={f.key} data-fact={f.key}>
            {f.body}
            {f.icon && <span className="fact-icon">{f.icon}</span>}
          </li>
        ))}
      </ul>
      <p className="world-hours">{t(GUIDE.factHours)}</p>
      <p className="not-stored">
        <Chip kind="context" value="?" label="--:--" />
        <span>
          <b>{t(GUIDE.notStoredHead)}</b> {t(GUIDE.notStored)}
        </span>
      </p>
    </>
  );
}

export function Roster({ lang, engines }: { lang: Lang; engines: EngineMeta[] }) {
  const t = tr(lang);
  return (
    <>
      <p className="lede">{t(GUIDE.rosterLede)}</p>
      <div className="scroll-x" tabIndex={0} role="region" aria-labelledby="roster-h">
        <table className="roster">
          <thead>
            <tr>
              <td />
              <th scope="col">{t(GUIDE.rosterFrom)}</th>
              <th scope="col">{t(GUIDE.rosterHow)}</th>
            </tr>
          </thead>
          <tbody>
            {engines.map((e) => (
              <tr key={e.id}>
                <th scope="row">{e.name}</th>
                <td>{e.origin}</td>
                <td>{t(e.paradigm)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export interface TakeawayFacts {
  /** Engine names whose call measurably carries the hour, and those whose call does not. */
  hourCarried: string[];
  hourDropped: string[];

  /** "Casbin (Owner, Business hours)" per engine with a rule declared possible but forced. */
  awkward: string[];
  /** The same as `engine:rule` pairs, exposed for tests. */
  awkwardIds: string[];
}

export function Takeaways({ lang, facts }: { lang: Lang; facts: TakeawayFacts }) {
  const t = tr(lang);
  const list = (xs: string[]) => xs.join(lang === 'ja' ? '、' : ', ');
  return (
    <ol className="takeaways">
      <li>{t(GUIDE.take1)}</li>
      {facts.hourDropped.length > 0 && (
        <li
          data-take="hour"
          data-hour-carried={facts.hourCarried.join('|')}
          data-hour-dropped={facts.hourDropped.join('|')}
        >
          {fill(t(GUIDE.take2), list(facts.hourCarried), list(facts.hourDropped))}
        </li>
      )}
      {facts.awkward.length > 0 && (
        <li data-take="awkward" data-awkward={facts.awkwardIds.join('|')}>
          {fill(t(GUIDE.take3), list(facts.awkward))}
        </li>
      )}
      <li>{t(GUIDE.takeShape)}</li>
      <li>{t(GUIDE.take4)}</li>
      <li>{t(GUIDE.takeTest)}</li>
      <li>{t(GUIDE.take5)}</li>
    </ol>
  );
}

export function Glossary({ lang }: { lang: Lang }) {
  const t = tr(lang);
  return (
    <details className="map-more">
      <summary>{fill(t(GUIDE.glossShow), GUIDE.glossary.length)}</summary>
      <dl className="glossary">
        {GUIDE.glossary.map((g) => (
          <div key={g.term.en}>
            <dt>{t(g.term)}</dt>
            <dd>{t(g.def)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
