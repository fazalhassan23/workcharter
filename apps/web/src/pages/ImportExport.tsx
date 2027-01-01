import type { ImportResult } from '@workcharter/shared';
import { type ChangeEvent, useState } from 'react';
import { useImport } from '../api/transfer.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { SelectField } from '../components/SelectField.js';
import { button, secondaryButton } from '../components/styles.js';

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
      <h2 className="text-lg font-medium">Import and export</h2>
      <p className="my-2">
        <a href={`/api/v1/projects/${projectKey}/export.csv`} download className="underline">
          Export all items as CSV
        </a>
      </p>
      <label className="block text-sm">
        <span className="block font-medium">Import from a CSV file</span>
        <input type="file" accept=".csv,text/csv" onChange={(event) => void choose(event)} />
      </label>
      <ErrorMessage error={run.error} />

      {result && csv && (
        <div className="mt-4 max-w-md space-y-3">
          <p className="text-sm">Choose which column of your file fills each part of an item.</p>
          {result.targets.map((target) => (
            <SelectField
              key={target.id}
              label={target.label}
              value={result.mapping[target.id] ?? ''}
              onChange={(event) =>
                check(csv, { ...result.mapping, [target.id]: event.target.value })
              }
            >
              <option value="">Not imported</option>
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
            {done ? `Imported ${result.ready} items.` : `${result.ready} rows are ready.`}
            {result.failures.length > 0 &&
              ` ${result.failures.length} ${done ? 'were left out' : 'will be left out'}:`}
          </output>
          <ul className="max-h-48 overflow-y-auto text-sm text-red-800">
            {result.failures.map((failure) => (
              <li key={failure.row}>
                Row {failure.row}: {failure.message}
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
            Import {result.ready} items
          </button>
          <button type="button" className={secondaryButton} onClick={() => setCsv('')}>
            Cancel
          </button>
        </div>
      )}
    </section>
  );
}
