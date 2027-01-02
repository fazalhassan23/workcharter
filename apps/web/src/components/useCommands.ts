import { useNavigate } from 'react-router';
import { useProjects } from '../api/projects.js';
import { useMe } from '../api/session.js';
import { chooseTheme } from './theme.js';
import { t } from '../i18n.js';

export interface Command {
  name: string;
  run: () => void;
}

/** What the command bar can do besides finding items, narrowed to what was typed. */
export function useCommands(query: string): Command[] {
  const navigate = useNavigate();
  const projects = useProjects();
  const me = useMe();
  const go = (path: string) => () => void navigate(path);

  const all: Command[] = [
    { name: t('commands.home'), run: go('/') },
    { name: t('commands.notifications'), run: go('/notifications') },
    ...(me.data?.role === 'ADMIN'
      ? [
          { name: t('commands.people'), run: go('/people') },
          { name: t('commands.itemTypes'), run: go('/item-types') },
        ]
      : []),
    ...(projects.data ?? []).flatMap(({ key, name }) => [
      { name: t('commands.open', { project: name }), run: go(`/projects/${key}`) },
      {
        name: t('commands.openBoard', { project: name }),
        run: go(`/projects/${key}?layout=board`),
      },
      { name: t('commands.openSprints', { project: name }), run: go(`/projects/${key}/sprints`) },
      { name: t('commands.openReports', { project: name }), run: go(`/projects/${key}/reports`) },
    ]),
    ...(['system', 'light', 'dark'] as const).map((value) => ({
      name: t(`commands.theme_${value}`),
      run: () => chooseTheme(value),
    })),
  ];

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return all.filter(({ name }) => words.every((word) => name.toLowerCase().includes(word)));
}
