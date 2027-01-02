import type { BurndownDay, Sprint } from '@workcharter/shared';
import { t } from '../i18n.js';

const WIDTH = 600;
const HEIGHT = 240;
const LEFT = 36;
const BOTTOM = 24;
const TOP = 8;
// the first two colours of a palette checked for colour-blind readers
const BLUE = 'var(--series-1)';
const ORANGE = 'var(--series-2)';

/** Rounds the top of the axis up to a number that reads well in quarters. */
function axisTop(largest: number): number {
  const step = 10 ** Math.floor(Math.log10(Math.max(largest, 4) / 4));
  return Math.ceil(Math.max(largest, 4) / (4 * step)) * 4 * step;
}

const y = (value: number, top: number) => TOP + (HEIGHT - TOP - BOTTOM) * (1 - value / top);

function Grid({ top }: { top: number }) {
  return [0, 1, 2, 3, 4].map((quarter) => {
    const value = (top / 4) * quarter;
    return (
      <g key={quarter}>
        <line x1={LEFT} x2={WIDTH} y1={y(value, top)} y2={y(value, top)} stroke="var(--line)" />
        <text x={LEFT - 6} y={y(value, top) + 4} textAnchor="end" className="fill-muted text-xs">
          {value}
        </text>
      </g>
    );
  });
}

function Legend({ entries }: { entries: [string, string][] }) {
  return (
    <ul className="flex gap-4 text-sm">
      {entries.map(([name, colour]) => (
        <li key={name} className="flex items-center gap-1">
          <svg aria-hidden="true" width="12" height="12">
            <rect width="12" height="12" rx="2" fill={colour} />
          </svg>
          {name}
        </li>
      ))}
    </ul>
  );
}

export function BurndownChart({ days }: { days: BurndownDay[] }) {
  const top = axisTop(Math.max(...days.map((day) => day.scope)));
  const step = days.length > 1 ? (WIDTH - LEFT - 12) / (days.length - 1) : 0;
  const x = (index: number) => LEFT + 6 + index * step;
  const line = (read: (day: BurndownDay) => number) =>
    days.map((day, index) => `${x(index)},${y(read(day), top)}`).join(' ');

  return (
    <figure className="max-w-xl">
      <Legend
        entries={[
          [t('reports.pointsLeft'), BLUE],
          [t('reports.allPoints'), ORANGE],
        ]}
      />
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full"
        role="img"
        aria-label={t('reports.burndown')}
      >
        <Grid top={top} />
        <polyline points={line((d) => d.scope)} fill="none" stroke={ORANGE} strokeWidth="2" />
        <polyline points={line((d) => d.remaining)} fill="none" stroke={BLUE} strokeWidth="2" />
        {days.map((day, index) => (
          <g key={day.date}>
            <circle cx={x(index)} cy={y(day.scope, top)} r="4" fill={ORANGE} />
            <circle cx={x(index)} cy={y(day.remaining, top)} r="4" fill={BLUE} />
            <rect x={x(index) - 8} y={TOP} width="16" height={HEIGHT - TOP} fill="transparent">
              <title>
                {t('reports.dayTitle', {
                  date: day.date,
                  remaining: day.remaining,
                  scope: day.scope,
                })}
              </title>
            </rect>
          </g>
        ))}
        <text x={LEFT} y={HEIGHT - 6} className="fill-muted text-xs">
          {days[0]?.date}
        </text>
        {days.length > 1 && (
          <text x={WIDTH} y={HEIGHT - 6} textAnchor="end" className="fill-muted text-xs">
            {days.at(-1)?.date}
          </text>
        )}
      </svg>
    </figure>
  );
}

export function VelocityChart({ sprints }: { sprints: Sprint[] }) {
  const top = axisTop(
    Math.max(...sprints.flatMap((sprint) => [sprint.committedPoints, sprint.completedPoints])),
  );
  const slot = (WIDTH - LEFT) / 6;
  const base = y(0, top);

  return (
    <figure className="max-w-xl">
      <Legend
        entries={[
          [t('reports.committed'), BLUE],
          [t('reports.completed'), ORANGE],
        ]}
      />
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full"
        role="img"
        aria-label={t('reports.velocity')}
      >
        <Grid top={top} />
        {sprints.map((sprint, index) => {
          const middle = LEFT + slot * (index + 0.5);
          const bars = [
            {
              value: sprint.committedPoints,
              colour: BLUE,
              x: middle - 23,
              name: 'committed' as const,
            },
            {
              value: sprint.completedPoints,
              colour: ORANGE,
              x: middle + 1,
              name: 'completed' as const,
            },
          ];
          return (
            <g key={sprint.id}>
              {bars.map((bar) => (
                <rect
                  key={bar.name}
                  x={bar.x}
                  y={y(bar.value, top)}
                  width="22"
                  height={base - y(bar.value, top)}
                  fill={bar.colour}
                >
                  <title>
                    {t(`reports.${bar.name}Title`, { sprint: sprint.name, count: bar.value })}
                  </title>
                </rect>
              ))}
              <text x={middle} y={HEIGHT - 6} textAnchor="middle" className="fill-muted text-xs">
                {sprint.name.length > 12 ? `${sprint.name.slice(0, 11)}…` : sprint.name}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
