// The page's question, asked before anything is explained: one request, and what the five
// engines answer to it.
//
// The answers are the engines' own, but not their names. Which one is out of line is what
// the lab asks the reader to guess, so this stops at the count.
import type { AccessRequest } from '../core/scenario';
import { hh } from '../core/day';
import { splitOf, type Verdict } from '../core/verdicts';
import { UI, fill, type L, type Lang } from '../i18n';
import { Chip } from './Entity';

export function Opening({
  lang,
  req,
  verdicts,
}: {
  lang: Lang;
  req: AccessRequest;
  /** One per engine, loaded or not; a missing decision is still being worked out. */
  verdicts: Verdict[];
}) {
  const t = (l: L) => l[lang];
  const word = (d: 'allow' | 'deny') => t(d === 'allow' ? UI.allowWord : UI.denyWord);
  const chips = {
    '%s': <Chip kind="user" value={req.subject} />,
    '%a': <Chip kind="action" value={req.action} />,
    '%r': <Chip kind="object" value={req.resource} />,
    '%h': <Chip kind="context" value="hour" label={hh(req.context.hour)} />,
  };
  const split = splitOf(verdicts);
  const odd = split.state === 'split' ? split.minority : [];
  // The odd one last, so its place in the row does not say which engine it is.
  const row = [
    ...verdicts.filter((v) => !odd.includes(v.id)),
    ...verdicts.filter((v) => odd.includes(v.id)),
  ];
  // An engine that failed has not answered, so it is not one of the engines that agree.
  const agreeing = verdicts.filter((v) => !v.error && !odd.includes(v.id)).length;
  const other = split.state === 'split' && split.decision === 'allow' ? 'deny' : 'allow';

  return (
    <div className="opening" data-state={split.state}>
      <p className="opening-q">
        {t(UI.askSentence)
          .split(/(%[sarh])/)
          .map((part, i) => (
            <span key={i}>{part in chips ? chips[part as keyof typeof chips] : part}</span>
          ))}
      </p>
      <ul className="opening-row" aria-label={t(UI.openingAnswers)}>
        {row.map((v, i) => (
          <li
            key={i}
            data-d={v.error ? 'error' : v.decision}
            data-odd={odd.includes(v.id) || undefined}
          >
            {v.error ? t(UI.failedWord) : v.decision ? word(v.decision) : '…'}
          </li>
        ))}
      </ul>
      <p className="opening-said">
        {split.state === 'split' && odd.length === 1
          ? fill(t(UI.openingSplit), agreeing, word(other), word(split.decision))
          : t(split.state === 'pending' ? UI.openingPending : UI.openingRead)}
      </p>
    </div>
  );
}
