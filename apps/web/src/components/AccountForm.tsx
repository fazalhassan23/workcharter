import { useTitle } from './useTitle.js';
import type { FormEvent, ReactNode } from 'react';
import { ErrorMessage } from './ErrorMessage.js';
import { button } from './styles.js';

interface Props {
  title: string;
  intro?: ReactNode;
  submitLabel: string;
  pending: boolean;
  error: Error | null;
  onSubmit: (values: Record<string, string>) => void;
  children: ReactNode;
  embedded?: boolean;
}

/** A centred page holding a single form: setup, sign-in and password change. */
export function AccountForm(props: Props) {
  // inside the signed-in layout the page already has a <main>
  const Wrapper = props.embedded ? 'div' : 'main';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: Record<string, string> = {};
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string') values[key] = value;
    }
    props.onSubmit(values);
  }

  useTitle(props.title);
  return (
    <Wrapper className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-semibold">{props.title}</h1>
      {props.intro && <p className="mt-2 text-muted">{props.intro}</p>}
      <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
        <ErrorMessage error={props.error} />
        {props.children}
        <button type="submit" className={`${button} w-full`} disabled={props.pending}>
          {props.submitLabel}
        </button>
      </form>
    </Wrapper>
  );
}
