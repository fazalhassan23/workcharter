import type { Field as Definition, FieldValue, Person } from '@workcharter/shared';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { t } from '../i18n.js';

interface Props {
  field: Definition;
  value: FieldValue | undefined;
  people: [string, string][];
  error?: string;
}

const INPUT_TYPES = { TEXT: 'text', NUMBER: 'number', DATE: 'date', URL: 'url' } as const;

/** The control for one of the project's own fields, named so the form can find it. */
export function CustomField({ field, value, people, error }: Props) {
  const name = `custom.${field.id}`;
  const text = value === undefined ? '' : String(value);

  switch (field.type) {
    case 'SELECT':
    case 'PERSON': {
      const choices: [string, string][] =
        field.type === 'PERSON' ? people : field.options.map((option) => [option, option]);
      return (
        <SelectField label={field.name} name={name} defaultValue={text} error={error}>
          <option value="">{t('common.none')}</option>
          {choices.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </SelectField>
      );
    }
    case 'MULTI_SELECT':
      return (
        <fieldset>
          <legend className="font-medium">{field.name}</legend>
          {field.options.map((option) => (
            <label key={option} className="flex items-center gap-2">
              <input
                type="checkbox"
                name={name}
                value={option}
                defaultChecked={Array.isArray(value) && value.includes(option)}
              />
              {option}
            </label>
          ))}
          {error && <p className="text-sm text-danger">{error}</p>}
        </fieldset>
      );
    case 'CHECKBOX':
      return (
        <label className="flex items-center gap-2 self-end py-2 font-medium">
          <input type="checkbox" name={name} defaultChecked={value === true} />
          {field.name}
        </label>
      );
    default:
      return (
        <Field
          label={field.name}
          name={name}
          type={INPUT_TYPES[field.type]}
          step={field.type === 'NUMBER' ? 'any' : undefined}
          defaultValue={text}
          error={error}
        />
      );
  }
}

/** The names to offer in person fields, including anyone already chosen. */
export function personChoices(...lists: Person[][]): [string, string][] {
  return [...new Map(lists.flat().map((person) => [person.id, person.name]))];
}
