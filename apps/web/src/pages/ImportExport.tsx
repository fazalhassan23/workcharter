import type { ImportResult } from '@workcharter/shared';
import { type ChangeEvent, useState } from 'react';
import { useImport } from '../api/transfer.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { SelectField } from '../components/SelectField.js';
import { button, secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

/** Download the project as CSV, or add items from a file: choose it, check it, import it. */
export function ImportExport({ projectKey }: { projectKey: string }) {
  const run = useImport(projectKey);
  const [csv, setCsv] = useState('');
  const [result, setResult] = useState<ImportResult>();
  const [done, setDone] = useState(false);

  function check(text: string, mapping?: Record<string, string>) {
    setDone(false);
    run.mutate({ csv: text, mapping }, { onSuccess: setResult });
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const text = await file.text();
    setCsv(text);
    setResult(undefined);
    check(text);
  }

  function importRows() {
    run.mutate(
      { csv, mapping: result?.mapping, preview: false },
      {
        onSuccess: (finished) => {
          setResult(finished);
          setCsv('');
          setDone(true);
        },
      },
    );
  }

  return (
    <section className="mt-10">
      <h2 className="text-lg font-medium">{t('transfer.heading')}</h2>
      <p className="my-2">
        <a href={`/api/v1/projects/${projectKey}/export.csv`} download className="underline">
          {t('transfer.export')}
        </a>
      </p>
      <label className="block text-sm">
        <span className="block font-medium">{t('transfer.import')}</span>
        <input type="file" accept=".csv,text/csv" onChange={(event) => void choose(event)} />
      </label>
      <ErrorMessage error={run.error} />

      {result && csv && (
        <div className="mt-4 max-w-md space-y-3">
          <p className="text-sm">{t('transfer.chooseColumns')}</p>
          {result.targets.map((target) => (
            <SelectField
              key={target.id}
              label={target.label}
              value={result.mapping[target.id] ?? ''}
              onChange={(event) =>
                check(csv, { ...result.mapping, [target.id]: event.target.value })
              }
            >
              <option value="">{t('transfer.notImported')}</option>
              {result.columns.map((column) => (
                <option key={column} value={column}>
                  {column}
                </option>
              ))}
            </SelectField>
          ))}
        </div>
      )}

      {result && (
        <>
          <output className="mt-3 block">
            {done
              ? t('transfer.imported', { count: result.ready })
              : t('transfer.ready', { count: result.ready })}
            {result.failures.length > 0 &&
              ` ${t(done ? 'transfer.leftOut' : 'transfer.willBeLeftOut', { count: result.failures.length })}`}
          </output>
          <ul className="max-h-48 overflow-y-auto text-sm text-danger">
            {result.failures.map((failure) => (
              <li key={failure.row}>
                {t('transfer.row', { row: failure.row, message: failure.message })}
              </li>
            ))}
          </ul>
        </>
      )}

      {result && csv && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className={button}
            onClick={importRows}
            disabled={run.isPending || result.ready === 0 || !result.mapping.title}
          >
            {t('transfer.importRows', { count: result.ready })}
          </button>
          <button type="button" className={secondaryButton} onClick={() => setCsv('')}>
            {t('common.cancel')}
          </button>
        </div>
      )}
    </section>
  );
}
