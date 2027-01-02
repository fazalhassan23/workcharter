/**
 * Calls `send` for a key at once, then at most once per window however often it is asked
 * again, so that the last request in a burst is never lost.
 */
export function coalesce(send: (key: string) => void, windowMs: number) {
  /** Keys sent within the last window, and whether they were asked for again since. */
  const recent = new Map<string, boolean>();

  function ask(key: string): void {
    if (recent.has(key)) {
      recent.set(key, true);
      return;
    }
    send(key);
    recent.set(key, false);
    setTimeout(() => {
      const askedAgain = recent.get(key);
      recent.delete(key);
      if (askedAgain) ask(key);
    }, windowMs).unref();
  }

  return ask;
}
