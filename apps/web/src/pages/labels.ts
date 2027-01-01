import type { ItemType, Priority, ProjectRole, Template, Visibility } from '@workcharter/shared';

export const TYPE_NAMES: Record<ItemType, string> = {
  EPIC: 'Epic',
  STORY: 'Story',
  TASK: 'Task',
  BUG: 'Bug',
};

export const PRIORITY_NAMES: Record<Priority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export const TEMPLATE_NAMES: Record<Template, string> = {
  SIMPLE: 'Simple',
  KANBAN: 'Kanban',
  SCRUM: 'Scrum',
};

export const VISIBILITY_NAMES: Record<Visibility, string> = {
  ORGANISATION: 'Everyone in the organisation',
  PRIVATE: 'Only its members',
};

export const PROJECT_ROLE_NAMES: Record<ProjectRole, string> = {
  LEAD: 'Lead',
  MEMBER: 'Member',
};
