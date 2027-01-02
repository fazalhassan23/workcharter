import { changePasswordSchema, PASSWORD_MIN_LENGTH } from '@workcharter/shared';
import { useValidatedForm } from '../api/form.js';
import { useChangePassword } from '../api/session.js';
import { AccountForm } from '../components/AccountForm.js';
import { Field } from '../components/Field.js';
import { t } from '../i18n.js';

interface Props {
  temporary?: boolean;
  onChanged?: () => void;
}

export function ChangePasswordPage({ temporary, onChanged }: Props) {
  const changePassword = useChangePassword();
  const { errors, check } = useValidatedForm(changePasswordSchema, changePassword.error);

  return (
    <AccountForm
      title={t('account.changeTitle')}
      embedded={!temporary}
      intro={temporary && t('account.changeIntro')}
      submitLabel={t('account.change')}
      pending={changePassword.isPending}
      error={changePassword.error}
      onSubmit={(values) => {
        const input = check(values);
        if (input) changePassword.mutate(input, { onSuccess: onChanged });
      }}
    >
      <Field
        label={temporary ? t('account.temporaryPassword') : t('account.currentPassword')}
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        error={errors.currentPassword}
      />
      <Field
        label={t('account.newPassword')}
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        hint={t('common.passwordHint', { count: PASSWORD_MIN_LENGTH })}
        error={errors.newPassword}
      />
    </AccountForm>
  );
}
