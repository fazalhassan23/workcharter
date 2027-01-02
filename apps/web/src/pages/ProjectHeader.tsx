import { useTitle } from '../components/useTitle.js';
import type { Project } from '@workcharter/shared';
import { NavLink } from 'react-router';
import { tab } from '../components/styles.js';
import { t } from '../i18n.js';

/** The same title and tabs on every page of a project. */
export function ProjectHeader({ project, page }: { project: Project; page?: string }) {
  useTitle(page ? `${page} · ${project.name}` : project.name);
  const base = `/projects/${project.key}`;

  return (
    <div className="border-b border-line pb-3">
      <p className="text-sm text-muted">
        {project.space.name}
        {page && ` / ${project.name}`}
      </p>
      <h1 className="text-2xl font-semibold">{page ?? project.name}</h1>
      <nav aria-label={t('project.nav')} className="mt-2 flex flex-wrap gap-1">
        <NavLink to={base} end className={tab}>
          {t('common.items')}
        </NavLink>
        <NavLink to={`${base}/sprints`} className={tab}>
          {t('common.backlogAndSprints')}
        </NavLink>
        <NavLink to={`${base}/reports`} className={tab}>
          {t('common.reports')}
        </NavLink>
        {project.canManage && (
          <NavLink to={`${base}/settings`} className={tab}>
            {t('common.projectSettings')}
          </NavLink>
        )}
      </nav>
    </div>
  );
}
