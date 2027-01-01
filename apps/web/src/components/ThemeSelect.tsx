import { type ChangeEvent, useState } from 'react';
import { input } from './styles.js';

/** Remembered in the browser; `public/theme.js` applies it. */
export function ThemeSelect() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'system');

  function choose(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    if (next === 'system') localStorage.removeItem('theme');
    else localStorage.setItem('theme', next);
    setTheme(next);
    window.dispatchEvent(new Event('themechange'));
  }

  return (
    <label className="flex items-center gap-2 px-3 text-sm text-muted">
      Theme
      <select className={`${input} py-1!`} value={theme} onChange={choose}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
