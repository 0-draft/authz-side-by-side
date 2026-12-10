// Icons and colour-coded chips for the things a request is made of.
//
// One colour per kind, the same everywhere on the page, with a legend wherever they
// first appear: who (a person), what they do (an action or a relation), what they do it
// to (a document or folder), and when (request context). Red and blue stay reserved for
// "the engines disagree" and "this is selected", so none of the kinds use them.
import type { ReactNode } from 'react';
import { Icons } from './icons';

export type Kind = 'user' | 'action' | 'object' | 'context';

/**
 * A drawn portrait for each person in the scenario. Hair is the only thing that differs,
 * enough to tell three people apart at a glance without pretending to be anyone real.
 */
export function Avatar({ name }: { name: string }) {
  const hair: Record<string, ReactNode> = {
    // Long hair falling behind the shoulders.
    alice: <path d="M6.6 15.5C5.6 9 8 4.6 12 4.6s6.4 4.4 5.4 10.9z" className="av-hair" />,
    // Short, swept to one side.
    bob: (
      <path
        d="M7.4 10.2C7 6.6 9.2 4.7 12 4.7c3 0 5 1.8 4.6 5-1.4-2.1-5.6-2.9-9.2.5z"
        className="av-hair"
      />
    ),
    // A bun on top.
    carol: (
      <>
        <circle cx="12" cy="3.6" r="2.3" className="av-hair" />
        <path
          d="M7.5 9.8C7.4 6.8 9.4 5 12 5s4.6 1.8 4.5 4.8C15 8 9 8 7.5 9.8z"
          className="av-hair"
        />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true" className="avatar">
      <circle cx="12" cy="12" r="12" className="av-bg" />
      {name === 'alice' && hair.alice}
      <path d="M4.2 24c0-4.6 3.5-8 7.8-8s7.8 3.4 7.8 8z" className="av-body" />
      <circle cx="12" cy="10.2" r="4.3" className="av-face" />
      {name !== 'alice' && hair[name]}
    </svg>
  );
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
