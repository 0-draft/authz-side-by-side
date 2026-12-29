import type { Case } from '../core/cases';
import { GUIDE, UI, type Lang } from '../i18n';

interface Props {
  lang: Lang;
  cases: Case[];
  engineName(id: string): string;
  /** Load the walkthrough moment that plays out this case's rule. */
  onTry(sceneId: string): void;
}

/** Real systems, each tied back to the rule in this playground that it is an instance of. */
export function Cases({ lang, cases, engineName, onTry }: Props) {
  const t = (l: { en: string; ja: string }) => l[lang];
  return (
    <ol className="cases">
      {cases.map((c) => (
        <li key={c.id} className="case">
          <header className="case-head">
            <p className="case-org">{c.org}</p>
            <p className="case-engine">{c.engines.map(engineName).join(' / ')}</p>
          </header>
          <h3 className="case-title">{t(c.title)}</h3>
          {c.scene && (
            <button type="button" className="case-try" onClick={() => onTry(c.scene!)}>
              {t(UI.casesTry)}
            </button>
          )}
          {/* The story, the code and the citations stay one click away: the card's job
              is the link between a real system and a rule on this page. */}
          <details className="case-more">
            <summary>{t(GUIDE.casesMore)}</summary>
            <p className="case-problem">{t(c.problem)}</p>
            <p className="case-how">{t(c.how)}</p>
            {c.snippet && (
              <pre className="case-code" tabIndex={0}>
                <code>{c.snippet}</code>
              </pre>
            )}
            {c.fact && <p className="case-fact">{t(c.fact)}</p>}
            <p className="case-sources">
              {t(UI.casesSource)}{' '}
              {c.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && ', '}
                  <a href={s.url} rel="noreferrer" target="_blank">
                    {s.label}
                  </a>
                </span>
              ))}
            </p>
          </details>
        </li>
      ))}
    </ol>
  );
}
