import { useNavigate } from 'react-router';
import { useProjects } from '../api/projects.js';
import { useMe } from '../api/session.js';
import { chooseTheme, THEMES } from './theme.js';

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
    { name: 'Go to Home', run: go('/') },
    { name: 'Go to Notifications', run: go('/notifications') },
    ...(me.data?.role === 'ADMIN'
      ? [
          { name: 'Go to People', run: go('/people') },
          { name: 'Go to Item types', run: go('/item-types') },
        ]
      : []),
    ...(projects.data ?? []).flatMap(({ key, name }) => [
      { name: `Open ${name}`, run: go(`/projects/${key}`) },
      { name: `Open ${name} board`, run: go(`/projects/${key}?layout=board`) },
      { name: `Open ${name} backlog and sprints`, run: go(`/projects/${key}/sprints`) },
      { name: `Open ${name} reports`, run: go(`/projects/${key}/reports`) },
    ]),
    ...Object.entries(THEMES).map(([value, name]) => ({
      name: `Use ${name.toLowerCase()} theme`,
      run: () => chooseTheme(value),
    })),
  ];

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return all.filter(({ name }) => words.every((word) => name.toLowerCase().includes(word)));
}
