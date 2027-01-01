import type { ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkBreaks from 'remark-breaks';

// the page has its own headings, so one written here is only bold text
const Heading = ({ children }: { children?: ReactNode }) => (
  <p className="font-semibold">{children}</p>
);

const components: Components = {
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  h5: Heading,
  h6: Heading,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-accent underline">
      {children}
    </a>
  ),
};

// dozens of quotes or lists opened on one line freeze or crash the parser
const TOO_DEEP = /^(?:[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)])[ \t])){20}/m;

/** What someone typed, with its formatting. HTML in it is shown as text, never run. */
export function Markdown({ text }: { text: string }) {
  if (TOO_DEEP.test(text)) return <p className="markdown whitespace-pre-wrap">{text}</p>;
  return (
    <div className="markdown">
      <ReactMarkdown
        components={components}
        remarkPlugins={[remarkBreaks]}
        // a picture from another server would tell that server who is reading
        disallowedElements={['img']}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
