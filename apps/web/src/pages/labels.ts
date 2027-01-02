import {
  type BuiltInType,
  builtInTypeSchema,
  type FieldType,
  type ItemType,
  type Priority,
  type ProjectRole,
  type StatusCategory,
  type Template,
  type Visibility,
} from '@workcharter/shared';
import { t } from '../i18n.js';

const BUILT_IN_NAMES: Record<BuiltInType, string> = {
  EPIC: t('builtInType.EPIC'),
  STORY: t('builtInType.STORY'),
  TASK: t('builtInType.TASK'),
  BUG: t('builtInType.BUG'),
};

/** An added type is stored under the name to show. */
export function typeName(type: ItemType): string {
  const builtIn = builtInTypeSchema.safeParse(type);
  // looking the name up directly would find "constructor" and the like on any object
  return builtIn.success ? BUILT_IN_NAMES[builtIn.data] : type;
}

export const PRIORITY_NAMES: Record<Priority, string> = {
  LOW: t('priority.LOW'),
  MEDIUM: t('priority.MEDIUM'),
  HIGH: t('priority.HIGH'),
  URGENT: t('priority.URGENT'),
};

export const TEMPLATE_NAMES: Record<Template, string> = {
  SIMPLE: t('template.SIMPLE'),
  KANBAN: t('template.KANBAN'),
  SCRUM: t('template.SCRUM'),
};

export const VISIBILITY_NAMES: Record<Visibility, string> = {
  ORGANISATION: t('visibility.ORGANISATION'),
  PRIVATE: t('visibility.PRIVATE'),
};

export const PROJECT_ROLE_NAMES: Record<ProjectRole, string> = {
  LEAD: t('projectRole.LEAD'),
  MEMBER: t('projectRole.MEMBER'),
};

export const CATEGORY_NAMES: Record<StatusCategory, string> = {
  TODO: t('category.TODO'),
  IN_PROGRESS: t('category.IN_PROGRESS'),
  DONE: t('category.DONE'),
};

export const FIELD_TYPE_NAMES: Record<FieldType, string> = {
  TEXT: t('fieldType.TEXT'),
  NUMBER: t('fieldType.NUMBER'),
  DATE: t('fieldType.DATE'),
  SELECT: t('fieldType.SELECT'),
  MULTI_SELECT: t('fieldType.MULTI_SELECT'),
  CHECKBOX: t('fieldType.CHECKBOX'),
  PERSON: t('fieldType.PERSON'),
  URL: t('fieldType.URL'),
};

export const splitList = (text: string) =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
