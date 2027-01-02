import { type IssuedPassword, roleSchema, type User } from '@workcharter/shared';
import { useResetPassword, useUpdateUser } from '../api/users.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { input, secondaryButton } from '../components/styles.js';
import { ROLE_NAMES } from './roles.js';
import { t } from '../i18n.js';

interface Props {
  user: User;
  isSelf: boolean;
  onPasswordIssued: (issued: IssuedPassword) => void;
}

export function UserRow({ user, isSelf, onPasswordIssued }: Props) {
  const updateUser = useUpdateUser();
  const resetPassword = useResetPassword();
  const error = updateUser.error ?? resetPassword.error;

  function toggleActive() {
    if (user.active && !window.confirm(t('people.confirmDeactivate', { name: user.name }))) return;
    updateUser.mutate({ id: user.id, active: !user.active });
  }

  function reset() {
    if (!window.confirm(t('people.confirmReset', { name: user.name }))) return;
    resetPassword.mutate(user.id, { onSuccess: onPasswordIssued });
  }

  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1">
          <p className="font-medium">
            {user.name}
            {!user.active && (
              <span className="ml-2 text-sm text-muted">{t('people.deactivated')}</span>
            )}
          </p>
          <p className="text-sm break-all text-muted">{user.email}</p>
        </div>
        <select
          aria-label={t('people.roleOf', { name: user.name })}
          className={`${input} w-auto!`}
          value={user.role}
          onChange={(event) =>
            updateUser.mutate({ id: user.id, role: roleSchema.parse(event.target.value) })
          }
        >
          {roleSchema.options.map((role) => (
            <option key={role} value={role}>
              {ROLE_NAMES[role]}
            </option>
          ))}
        </select>
        {!isSelf && (
          <button type="button" className={secondaryButton} onClick={reset}>
            {t('people.resetPassword')}
            <span className="sr-only"> {t('people.ofName', { name: user.name })}</span>
          </button>
        )}
        <button type="button" className={secondaryButton} onClick={toggleActive}>
          {user.active ? t('people.deactivate') : t('people.reactivate')}
          <span className="sr-only"> {user.name}</span>
        </button>
      </div>
      <ErrorMessage error={error} />
    </li>
  );
}
