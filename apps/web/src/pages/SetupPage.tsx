import { PASSWORD_MIN_LENGTH, setupSchema } from '@workcharter/shared';
import { useValidatedForm } from '../api/form.js';
import { useSetup } from '../api/session.js';
import { AccountForm } from '../components/AccountForm.js';
import { Field } from '../components/Field.js';

export function SetupPage() {
  const setup = useSetup();
  const { errors, check } = useValidatedForm(setupSchema, setup.error);

  return (
    <AccountForm
      title="Set up WorkCharter"
      intro="Create the first admin account. You can add everyone else afterwards."
      submitLabel="Finish setup"
      pending={setup.isPending}
      error={setup.error}
      onSubmit={(values) => {
        const input = check(values);
        if (input) setup.mutate(input);
      }}
    >
      <Field
        label="Setup code"
        name="code"
        autoComplete="off"
        required
        hint="Printed in the server log when WorkCharter starts."
        error={errors.code}
      />
      <Field
        label="Organisation name"
        name="organisationName"
        autoComplete="organization"
        required
        error={errors.organisationName}
      />
      <Field label="Your name" name="name" autoComplete="name" required error={errors.name} />
      <Field
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={errors.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={errors.password}
      />
    </AccountForm>
  );
}
