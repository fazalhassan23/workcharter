import type { IssuedPassword, User } from '@workcharter/shared';
import { useState } from 'react';
import { useUsers } from '../api/users.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';
import { NewUserForm } from './NewUserForm.js';
import { UserRow } from './UserRow.js';

export function UsersPage({ me }: { me: User }) {
  const users = useUsers();
  const [issued, setIssued] = useState<IssuedPassword | null>(null);

  return (
    <>
      <h1 className="text-2xl font-semibold">People</h1>

      <h2 className="mt-6 mb-3 text-lg font-medium">Add someone</h2>
      <NewUserForm onCreated={setIssued} />

      <output className="block">
        {issued && (
          <p className="mt-4 rounded-md border border-success bg-surface px-3 py-2">
            Temporary password for {issued.user.email}:{' '}
            <code className="font-semibold">{issued.temporaryPassword}</code>
            <br />
            Give it to them now. It is not shown again.
          </p>
        )}
      </output>

      <h2 className="mt-8 text-lg font-medium">Accounts</h2>
      <ErrorMessage error={users.error} />
      {users.isPending && <p>Loading…</p>}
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

      <h2 className="mt-8 mb-2 text-lg font-medium">All data</h2>
      <p className="mb-3 text-muted">
        Everything in this installation as one JSON file. Passwords and the attached files
        themselves are not in it.
      </p>
      <a href="/api/v1/export" download className={`inline-block ${secondaryButton}`}>
        Download all data
      </a>
    </>
  );
}
