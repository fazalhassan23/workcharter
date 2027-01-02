import { useTitle } from '../components/useTitle.js';
import type { IssuedPassword, User } from '@workcharter/shared';
import { useState } from 'react';
import { useUsers } from '../api/users.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';
import { NewUserForm } from './NewUserForm.js';
import { UserRow } from './UserRow.js';
import { t } from '../i18n.js';

export function UsersPage({ me }: { me: User }) {
  useTitle(t('layout.people'));
  const users = useUsers();
  const [issued, setIssued] = useState<IssuedPassword | null>(null);

  return (
    <>
      <h1 className="text-2xl font-semibold">{t('layout.people')}</h1>

      <h2 className="mt-6 mb-3 text-lg font-medium">{t('people.add')}</h2>
      <NewUserForm onCreated={setIssued} />

      <output className="block">
        {issued && (
          <p className="mt-4 rounded-md border border-success bg-surface px-3 py-2">
            {t('people.temporaryFor', { email: issued.user.email })}{' '}
            <code className="font-semibold">{issued.temporaryPassword}</code>
            <br />
            {t('people.giveNow')}
          </p>
        )}
      </output>

      <h2 className="mt-8 text-lg font-medium">{t('people.accounts')}</h2>
      <ErrorMessage error={users.error} />
      {users.isPending && <p>{t('common.loading')}</p>}
      <ul className="divide-y divide-line">
        {users.data?.map((user) => (
          <UserRow
            key={user.id}
            user={user}
            isSelf={user.id === me.id}
            onPasswordIssued={setIssued}
          />
        ))}
      </ul>

      <h2 className="mt-8 mb-2 text-lg font-medium">{t('people.allData')}</h2>
      <p className="mb-3 text-muted">{t('people.allDataIntro')}</p>
      <a href="/api/v1/export" download className={`inline-block ${secondaryButton}`}>
        {t('people.download')}
      </a>
    </>
  );
}
