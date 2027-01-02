import { useEffect } from 'react';

/** Names the browser tab after what is on screen, and gives the old name back afterwards. */
export function useTitle(name: string) {
  useEffect(() => {
    const before = document.title;
    document.title = `${name} · WorkCharter`;
    return () => {
      document.title = before;
    };
  }, [name]);
}
