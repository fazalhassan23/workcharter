import type {
  FieldType,
  BuiltInType,
  ItemType,
  Priority,
  ProjectRole,
  StatusCategory,
  Template,
  Visibility,
} from '@workcharter/shared';

const BUILT_IN_NAMES: Record<BuiltInType, string> = {
  EPIC: 'Epic',
  STORY: 'Story',
  TASK: 'Task',
  BUG: 'Bug',
};

/** An added type is stored under the name to show. */
export const typeName = (type: ItemType): string =>
  (BUILT_IN_NAMES as Partial<Record<string, string>>)[type] ?? type;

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

export const CATEGORY_NAMES: Record<StatusCategory, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

export const FIELD_TYPE_NAMES: Record<FieldType, string> = {
  TEXT: 'Text',
  NUMBER: 'Number',
  DATE: 'Date',
  SELECT: 'Single choice',
  MULTI_SELECT: 'Multiple choice',
  CHECKBOX: 'Checkbox',
  PERSON: 'Person',
  URL: 'Web address',
};

export const splitList = (text: string) =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
