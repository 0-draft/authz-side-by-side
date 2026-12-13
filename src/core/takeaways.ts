import { REQUIREMENTS } from './scenario';
import type { Lang } from '../i18n';

/** The rules an engine declared possible but forced, in the order of `rules`. */
export function awkwardIds(
  rules: readonly string[],
  support: Record<string, { level: string }>,
): string[] {
  return rules.filter((id) => support[id]?.level === 'awkward');
}

/** "Casbin (Owner, Business hours)", or null when the engine declared nothing forced. */
export function awkwardLabel(lang: Lang, name: string, ids: string[]): string | null {
  if (ids.length === 0) return null;
  const sep = lang === 'ja' ? '、' : ', ';
  return `${name} (${ids.map((id) => REQUIREMENTS[id].name[lang]).join(sep)})`;
}
