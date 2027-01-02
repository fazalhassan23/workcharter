import { signInSchema } from '@workcharter/shared';
import { useValidatedForm } from '../api/form.js';
import { useSignIn } from '../api/session.js';
import { AccountForm } from '../components/AccountForm.js';
import { Field } from '../components/Field.js';
import { t } from '../i18n.js';

export function SignInPage({ organisationName }: { organisationName: string | null }) {
  const signIn = useSignIn();
  const { errors, check } = useValidatedForm(signInSchema, signIn.error);

  return (
    <AccountForm
      title={t('account.signInTitle')}
      intro={organisationName}
      submitLabel={t('account.signIn')}
      pending={signIn.isPending}
      error={signIn.error}
      onSubmit={(values) => {
        const input = check(values);
        if (input) signIn.mutate(input);
      }}
    >
      <Field
        label={t('common.emailAddress')}
        name="email"
        type="email"
        autoComplete="username"
        required
        error={errors.email}
      />
      <Field
        label={t('common.password')}
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={errors.password}
      />
    </AccountForm>
  );
}
