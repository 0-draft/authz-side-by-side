// What each engine is, in one line, before anything is explained.
import type { EngineMeta } from '../core/engine';
import { UI, VERDICT, type Lang } from '../i18n';

export function Verdict({ lang, engines }: { lang: Lang; engines: EngineMeta[] }) {
  const name = (id: string) => engines.find((e) => e.id === id)?.name ?? id;
  return (
    <dl className="verdict" aria-label={UI.verdictLabel[lang]}>
      {VERDICT.map((v) => (
        <div key={v.engines[0]} data-engines={v.engines.join(' ')}>
          {/* The two ReBAC engines are one kind of thing, so they share a line. */}
          <dt>{v.name ?? name(v.engines[0])}</dt>
          <dd>{v.line[lang]}</dd>
        </div>
      ))}
    </dl>
  );
}
