import type { User } from '@workcharter/shared';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { useNotifications } from '../api/notifications.js';
import { useSignOut } from '../api/session.js';
import { SearchBar } from './SearchBar.js';
import { secondaryButton } from './styles.js';

interface Props {
  me: User;
  organisationName: string | null;
  children: ReactNode;
}

const link = 'rounded px-1 hover:underline aria-[current=page]:font-semibold';

export function Layout({ me, organisationName, children }: Props) {
  const signOut = useSignOut();
  const notifications = useNotifications();
  const unread = notifications.data?.filter((each) => !each.read).length ?? 0;

  return (
    <>
      <header className="border-b border-gray-200">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-4xl flex-wrap items-center gap-4 px-4 py-3"
        >
          <span className="mr-auto font-semibold">{organisationName}</span>
          <SearchBar />
          <NavLink to="/" className={link}>
            Home
          </NavLink>
          <NavLink to="/notifications" className={link}>
            Notifications{unread > 0 && ` (${unread})`}
          </NavLink>
          {me.role === 'ADMIN' && (
            <NavLink to="/people" className={link}>
              People
            </NavLink>
          )}
          <NavLink to="/password" className={link}>
            Password
          </NavLink>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => signOut.mutate()}
            disabled={signOut.isPending}
          >
            Sign out
          </button>
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </>
  );
}
