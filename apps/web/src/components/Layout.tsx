import type { User } from '@workcharter/shared';
import { type ReactNode, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useNotifications } from '../api/notifications.js';
import { useSignOut } from '../api/session.js';
import { isExposed } from './exposure.js';
import { SearchBar } from './SearchBar.js';
import { ProjectTree } from './Sidebar.js';
import { secondaryButton, tab } from './styles.js';
import { ThemeSelect } from './ThemeSelect.js';
import { t } from '../i18n.js';

interface Props {
  me: User;
  organisationName: string | null;
  children: ReactNode;
}

const link = `${tab} block`;

export function Layout({ me, organisationName, children }: Props) {
  const signOut = useSignOut();
  const notifications = useNotifications();
  const unread = notifications.data?.filter((each) => !each.read).length ?? 0;
  // on narrow screens the menu is closed again by going anywhere
  const { pathname } = useLocation();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <div className="min-h-screen md:flex">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:shadow-lg"
        onClick={(event) => {
          // following the address would add a step to the browser's history
          event.preventDefault();
          document.getElementById('content')?.focus();
        }}
      >
        {t('layout.skip')}
      </a>
      <header className="border-line bg-surface md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:overflow-y-auto md:border-r">
        <div className="flex items-center gap-2 border-b border-line px-3 py-3 md:border-b-0">
          <span className="mr-auto truncate font-semibold">{organisationName}</span>
          <SearchBar />
          <button
            type="button"
            className={`${secondaryButton} md:hidden`}
            aria-expanded={open}
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            {t('layout.menu')}
          </button>
        </div>
        <nav
          aria-label={t('layout.main')}
          className={`${open ? 'block' : 'hidden'} border-b border-line px-2 pb-3 md:block md:border-b-0`}
        >
          <NavLink to="/" className={link}>
            {t('layout.home')}
          </NavLink>
          <NavLink to="/notifications" className={link}>
            {unread > 0
              ? t('layout.unreadNotifications', { count: unread })
              : t('layout.notifications')}
          </NavLink>
          {me.role === 'ADMIN' && (
            <>
              <NavLink to="/people" className={link}>
                {t('layout.people')}
              </NavLink>
              <NavLink to="/item-types" className={link}>
                {t('layout.itemTypes')}
              </NavLink>
            </>
          )}
          <ProjectTree />
          <div className="mt-6 space-y-2 border-t border-line pt-3">
            <ThemeSelect />
            <NavLink to="/password" className={link}>
              {t('common.password')}
            </NavLink>
            <button
              type="button"
              className={`${link} w-full text-left`}
              onClick={() => signOut.mutate()}
              disabled={signOut.isPending}
            >
              {t('layout.signOut')}
            </button>
          </div>
        </nav>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 md:px-8"
      >
        {me.role === 'ADMIN' && isExposed(window.location) && (
          <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-3 py-2 text-danger">
            {t('layout.insecure')}
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
