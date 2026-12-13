// Line icons for the page, drawn on a 24-unit grid in the current text colour, and a
// helper that lays React nodes into a localized sentence.
import type { ReactNode } from 'react';

const svg = (children: ReactNode, label?: string) => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden={label ? undefined : true}
    role={label ? 'img' : undefined}
    aria-label={label}
    className="ico"
  >
    {children}
  </svg>
);

export const Icons = {
  view: () =>
    svg(
      <>
        <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </>,
    ),
  edit: () =>
    svg(
      <>
        <path d="M16.5 3.5l4 4L8 20H4v-4z" />
        <path d="M14 6l4 4" />
      </>,
    ),
  delete: () =>
    svg(
      <>
        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
        <path d="M10 11v6M14 11v6" />
      </>,
    ),
  document: () =>
    svg(
      <>
        <path d="M6 2.5h8l4 4V21.5H6z" />
        <path d="M14 2.5v4h4M9 12h6M9 16h6" />
      </>,
    ),
  folder: () => svg(<path d="M3 6.5h6l2 2.5h10v10.5H3z" />),
  clock: () =>
    svg(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>,
    ),
  globe: () =>
    svg(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" />
      </>,
    ),
  lock: () =>
    svg(
      <>
        <rect x="5" y="10.5" width="14" height="10" />
        <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
      </>,
    ),
  key: () =>
    svg(
      <>
        <circle cx="8" cy="15" r="4" />
        <path d="M11 12l9-9M16 7l3 3" />
      </>,
    ),
  shield: () => svg(<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />),
  app: () =>
    svg(
      <>
        <rect x="3" y="4" width="18" height="16" />
        <path d="M3 8.5h18" />
      </>,
    ),
  engine: () =>
    svg(
      <>
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
        <circle cx="12" cy="12" r="4" />
      </>,
    ),
};

/**
 * Lays React nodes into a localized sentence: "%1 is owner of %2" puts the first node
 * where %1 is. Word order differs between English and Japanese, so the template decides.
 */
export function sentence(template: string, ...nodes: ReactNode[]): ReactNode[] {
  return template.split(/(%\d)/).map((part, i) => {
    const m = /^%(\d)$/.exec(part);
    return m ? <span key={i}>{nodes[Number(m[1]) - 1]}</span> : part;
  });
}

/** Prose with `backticked` spans set as code, the way the notes are written. */
export function withCode(text: string): ReactNode[] {
  return text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}
