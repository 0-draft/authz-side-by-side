// Icons and colour-coded chips for the things a request is made of.
//
// One colour per kind, the same everywhere on the page, with a legend wherever they
// first appear: who (a person), what they do (an action or a relation), what they do it
// to (a document or folder), and when (request context). Red and blue stay reserved for
// "the engines disagree" and "this is selected", so none of the kinds use them.
import type { ReactNode } from 'react';
import { Icons } from './icons';
import alice from '../assets/avatars/alice.svg';
import bob from '../assets/avatars/bob.svg';
import carol from '../assets/avatars/carol.svg';

export type Kind = 'user' | 'action' | 'object' | 'context';

const PORTRAIT: Record<string, string> = { alice, bob, carol };

/**
 * A portrait for each person in the scenario, so a request reads as something a person
 * asked for rather than a string. Open Peeps by Pablo Stanley (CC0 1.0), exported once
 * through DiceBear and kept in the repo so nothing is fetched at run time.
 */
export function Avatar({ name }: { name: string }) {
  const src = PORTRAIT[name];
  if (!src) return Icons.globe();
  return <img src={src} alt="" width={22} height={22} className="avatar" />;
}

const ACTION_ICON: Record<string, () => ReactNode> = {
  view: Icons.view,
  edit: Icons.edit,
  delete: Icons.delete,
};

/**
 * One value in a request, drawn the same way everywhere: an icon and the value, in the
 * colour of its kind.
 */
export function Chip({
  kind,
  value,
  label,
  folder,
}: {
  kind: Kind;
  value: string;
  /** Visible text, when it differs from the value (a formatted hour, say). */
  label?: string;
  /** For objects: draw a folder rather than a document. */
  folder?: boolean;
}) {
  const icon =
    kind === 'user' ? (
      value === '*' ? (
        Icons.globe()
      ) : (
        <Avatar name={value} />
      )
    ) : kind === 'action' ? (
      (ACTION_ICON[value] ?? Icons.engine)()
    ) : kind === 'object' ? (
      folder ? (
        Icons.folder()
      ) : (
        Icons.document()
      )
    ) : (
      Icons.clock()
    );
  return (
    <span className="chip" data-k={kind}>
      {icon}
      <span className="chip-v">{label ?? value}</span>
    </span>
  );
}
