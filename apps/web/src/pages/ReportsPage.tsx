import type { Sprint } from '@workcharter/shared';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useProject } from '../api/projects.js';
import { useBurndown, useSprints, useVelocity } from '../api/sprints.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { ProjectHeader } from './ProjectHeader.js';
import { SelectField } from '../components/SelectField.js';
import { BurndownChart, VelocityChart } from './charts.js';
import { t } from '../i18n.js';

export function ReportsPage() {
  const { key = '' } = useParams();
  const project = useProject(key);
  const sprints = useSprints(key);
  const velocity = useVelocity(key);

  const error = project.error ?? sprints.error ?? velocity.error;
  if (error) return <ErrorMessage error={error} />;
  if (!project.data || !sprints.data || !velocity.data) return <p>{t('common.loading')}</p>;

  const started = sprints.data.filter((sprint) => sprint.state !== 'PLANNED');

  return (
    <>
      <ProjectHeader project={project.data} page={t('common.reports')} />

      <h2 className="mt-6 mb-2 text-lg font-medium">{t('reports.burndown')}</h2>
      {started.length === 0 ? (
        <p className="text-muted">{t('reports.startSprint')}</p>
      ) : (
        <Burndown projectKey={key} sprints={started} />
      )}

      <h2 className="mt-10 mb-2 text-lg font-medium">{t('reports.velocity')}</h2>
      {velocity.data.length === 0 ? (
        <p className="text-muted">{t('reports.closeSprint')}</p>
      ) : (
        <>
          <VelocityChart sprints={velocity.data} />
          <Table
            head={[t('common.sprint'), t('reports.committed'), t('reports.completed')]}
            rows={velocity.data.map((s) => [s.name, s.committedPoints, s.completedPoints])}
          />
        </>
      )}
    </>
  );
}

function Burndown({ projectKey, sprints }: { projectKey: string; sprints: Sprint[] }) {
  const latest = sprints.find((sprint) => sprint.state === 'ACTIVE') ?? sprints.at(-1);
  const [chosen, setChosen] = useState(latest?.id ?? '');
  const burndown = useBurndown(projectKey, chosen);

  return (
    <>
      <div className="max-w-xs">
        <SelectField
          label={t('common.sprint')}
          value={chosen}
          onChange={(event) => setChosen(event.target.value)}
        >
          {sprints.map((sprint) => (
            <option key={sprint.id} value={sprint.id}>
              {sprint.name}
            </option>
          ))}
        </SelectField>
      </div>
      <ErrorMessage error={burndown.error} />
      {burndown.data && burndown.data.length === 0 && (
        <p className="text-muted">{t('reports.beforeStart')}</p>
      )}
      {burndown.data && burndown.data.length > 0 && (
        <>
          <BurndownChart days={burndown.data} />
          <Table
            head={[t('reports.day'), t('reports.pointsLeft'), t('reports.allPoints')]}
            rows={burndown.data.map((day) => [day.date, day.remaining, day.scope])}
          />
        </>
      )}
    </>
  );
}

/** The figures behind a chart, for anyone who cannot or would rather not read it. */
function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-sm">{t('reports.asTable')}</summary>
      <table className="mt-2 text-sm">
        <thead>
          <tr>
            {head.map((name) => (
              <th key={name} scope="col" className="pr-6 text-left font-medium">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) => (
                <td key={head[index]} className="pr-6">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
