export const input =
  'w-full max-w-full rounded-lg border border-line-strong bg-surface px-3 py-2 aria-invalid:border-danger';

export const button =
  'rounded-lg bg-accent px-4 py-2 font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60';

export const secondaryButton =
  'rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-sm hover:bg-hover disabled:opacity-60';

/** A link that looks like a tab, marked when it is the current page. */
export const tab =
  'rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:bg-hover hover:text-ink aria-[current=page]:bg-accent-soft aria-[current=page]:text-ink';

/** A control inside a row or card, which gets its border only when pointed at or used. */
export const quiet =
  'rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm hover:border-line-strong focus:border-line-strong disabled:opacity-60';

/** Hidden until the row or card (marked `group`) is pointed at or has the keyboard. */
export const reveal =
  'pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100';
