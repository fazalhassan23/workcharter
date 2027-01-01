import { changePasswordSchema, PASSWORD_MIN_LENGTH } from '@workcharter/shared';
import { useValidatedForm } from '../api/form.js';
import { useChangePassword } from '../api/session.js';
import { AccountForm } from '../components/AccountForm.js';
import { Field } from '../components/Field.js';

interface Props {
  temporary?: boolean;
  onChanged?: () => void;
}

export function ChangePasswordPage({ temporary, onChanged }: Props) {
  const changePassword = useChangePassword();
  const { errors, check } = useValidatedForm(changePasswordSchema, changePassword.error);

  return (
    <AccountForm
      title="Change your password"
      embedded={!temporary}
      intro={temporary && 'Replace your temporary password before you continue.'}
      submitLabel="Change password"
      pending={changePassword.isPending}
      error={changePassword.error}
      onSubmit={(values) => {
        const input = check(values);
        if (input) changePassword.mutate(input, { onSuccess: onChanged });
      }}
    >
      <Field
        label={temporary ? 'Temporary password' : 'Current password'}
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        error={errors.currentPassword}
      />
      <Field
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={errors.newPassword}
      />
    </AccountForm>
  );
}
