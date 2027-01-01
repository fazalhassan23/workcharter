import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeSelect } from './ThemeSelect.js';

afterEach(() => localStorage.clear());

it('remembers a chosen theme and forgets it for "System"', () => {
  const changed = vi.fn<() => void>();
  window.addEventListener('themechange', changed);
  render(<ThemeSelect />);

  fireEvent.change(screen.getByLabelText('Theme'), { target: { value: 'dark' } });
  expect(localStorage.getItem('theme')).toBe('dark');

  fireEvent.change(screen.getByLabelText('Theme'), { target: { value: 'system' } });
  expect(localStorage.getItem('theme')).toBeNull();
  expect(changed).toHaveBeenCalledTimes(2);
  window.removeEventListener('themechange', changed);
});
