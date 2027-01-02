import { PASSWORD_MIN_LENGTH, setupSchema } from '@workcharter/shared';
import { useValidatedForm } from '../api/form.js';
import { useSetup } from '../api/session.js';
import { AccountForm } from '../components/AccountForm.js';
import { Field } from '../components/Field.js';
import { t } from '../i18n.js';

export function SetupPage() {
  const setup = useSetup();
  const { errors, check } = useValidatedForm(setupSchema, setup.error);

  return (
    <AccountForm
      title={t('account.setupTitle')}
      intro={t('account.setupIntro')}
      submitLabel={t('account.finishSetup')}
      pending={setup.isPending}
      error={setup.error}
      onSubmit={(values) => {
        const input = check(values);
        if (input) setup.mutate(input);
      }}
    >
      <Field
        label={t('account.setupCode')}
        name="code"
        autoComplete="off"
        required
        hint={t('account.setupCodeHint')}
        error={errors.code}
      />
      <Field
        label={t('account.organisation')}
        name="organisationName"
        autoComplete="organization"
        required
        error={errors.organisationName}
      />
      <Field
        label={t('account.yourName')}
        name="name"
        autoComplete="name"
        required
        error={errors.name}
      />
      <Field
        label={t('common.emailAddress')}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={errors.email}
      />
      <Field
        label={t('common.password')}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={t('common.passwordHint', { count: PASSWORD_MIN_LENGTH })}
        error={errors.password}
      />
    </AccountForm>
  );
}
