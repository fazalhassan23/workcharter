import { useTitle } from '../components/useTitle.js';
import type { User } from '@workcharter/shared';
import { Link } from 'react-router';
import { useProjects, useSpaces } from '../api/projects.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { MyWork } from './MyWork.js';
import { NewProjectForm } from './NewProjectForm.js';
import { NewSpaceForm } from './NewSpaceForm.js';
import { t } from '../i18n.js';

export function HomePage({ me }: { me: User }) {
  const spaces = useSpaces();
  const projects = useProjects();
  const canCreate = me.role !== 'GUEST';

  useTitle(t('layout.home'));
  return (
    <>
      <h1 className="text-2xl font-semibold">{t('home.welcome', { name: me.name })}</h1>
      <MyWork />
      <ErrorMessage error={spaces.error ?? projects.error} />
      {(spaces.isPending || projects.isPending) && <p className="mt-4">{t('common.loading')}</p>}
      {spaces.data?.length === 0 && (
        <p className="mt-4 text-muted">
          {canCreate ? t('home.createSpaceFirst') : t('home.noProjects')}
        </p>
      )}

      {spaces.data?.map((space) => (
        <section key={space.id} className="mt-6">
          <h2 className="text-lg font-medium">{space.name}</h2>
          <ul className="mt-2 divide-y divide-line">
            {projects.data
              ?.filter((project) => project.space.id === space.id)
              .map((project) => (
                <li key={project.key} className="py-2">
                  <Link to={`/projects/${project.key}`} className="rounded hover:underline">
                    {project.name}
                  </Link>
                  <span className="ml-2 text-sm text-muted">{project.key}</span>
                </li>
              ))}
          </ul>
        </section>
      ))}

      {canCreate && (
        <>
          {spaces.data && spaces.data.length > 0 && (
            <>
              <h2 className="mt-10 mb-3 text-lg font-medium">{t('home.newProject')}</h2>
              <NewProjectForm spaces={spaces.data} />
            </>
          )}
          <h2 className="mt-10 mb-3 text-lg font-medium">{t('home.newSpace')}</h2>
          <NewSpaceForm />
        </>
      )}
    </>
  );
}
