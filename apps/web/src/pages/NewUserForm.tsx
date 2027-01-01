import { createUserSchema, type IssuedPassword, roleSchema } from '@workcharter/shared';
import { type FormEvent, useId } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateUser } from '../api/users.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { button, input } from '../components/styles.js';
import { ROLE_NAMES } from './roles.js';

export function NewUserForm({ onCreated }: { onCreated: (issued: IssuedPassword) => void }) {
  const createUser = useCreateUser();
  const { errors, check } = useValidatedForm(createUserSchema, createUser.error);
  const roleId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const account = check(Object.fromEntries(new FormData(form)));
    if (!account) return;

    createUser.mutate(account, {
      onSuccess: (issued) => {
        form.reset();
        onCreated(issued);
      },
    });
  }

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <ErrorMessage error={createUser.error} />
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Name" name="name" autoComplete="off" required error={errors.name} />
        <Field
          label="Email address"
          name="email"
          type="email"
          autoComplete="off"
          required
          error={errors.email}
        />
        <div>
          <label htmlFor={roleId} className="mb-1 block font-medium">
            Role
          </label>
          <select id={roleId} name="role" className={input} defaultValue="MEMBER">
            {roleSchema.options.map((role) => (
              <option key={role} value={role}>
                {ROLE_NAMES[role]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" className={button} disabled={createUser.isPending}>
        Create account
      </button>
    </form>
  );
}
