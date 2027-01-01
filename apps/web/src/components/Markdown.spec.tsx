import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Markdown } from './Markdown.js';

const html = (text: string) => render(<Markdown text={text} />).container.innerHTML;

describe('formatting', () => {
  it('shows bold, lists, links and line breaks', () => {
    const shown = html('**Now**\nthen\n\n- one\n- [two](https://example.com)');

    expect(shown).toContain('<strong>Now</strong><br>');
    expect(shown).toContain('<li>one</li>');
    expect(screen.getByRole('link', { name: 'two' }).getAttribute('rel')).toBe('noreferrer');
  });

  it('never runs what is typed or loads pictures from elsewhere', () => {
    const shown = html(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n![a](https://example.com/a.png)',
    );

    expect(shown).not.toMatch(/<script|javascript:|<img/);
  });

  it('shows absurdly deep nesting as it was typed, which would otherwise crash the page', () => {
    for (const opening of ['>', '- ', '1. ']) {
      const text = `${opening.repeat(5000)}end`;

      expect(html(text)).toContain('class="markdown whitespace-pre-wrap"');
    }
  });
});
