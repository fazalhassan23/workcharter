import type { Role } from '@workcharter/shared';
import { t } from '../i18n.js';

export const ROLE_NAMES: Record<Role, string> = {
  ADMIN: t('role.ADMIN'),
  MEMBER: t('role.MEMBER'),
  GUEST: t('role.GUEST'),
};
