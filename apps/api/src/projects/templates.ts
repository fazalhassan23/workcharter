import type { Template } from '@workcharter/shared';
import type { StatusCategory } from '../generated/prisma/client.js';

const status = (name: string, category: StatusCategory) => ({ name, category });

/** The statuses a new project starts with, in board order. */
export const TEMPLATE_STATUSES: Record<Template, { name: string; category: StatusCategory }[]> = {
  SIMPLE: [status('To do', 'TODO'), status('In progress', 'IN_PROGRESS'), status('Done', 'DONE')],
  KANBAN: [
    status('Backlog', 'TODO'),
    status('Selected', 'TODO'),
    status('In progress', 'IN_PROGRESS'),
    status('Done', 'DONE'),
  ],
  SCRUM: [
    status('To do', 'TODO'),
    status('In progress', 'IN_PROGRESS'),
    status('In review', 'IN_PROGRESS'),
    status('Done', 'DONE'),
  ],
};
