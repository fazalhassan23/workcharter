import { NavLink } from 'react-router';
import { useProjects, useSpaces } from '../api/projects.js';
import { tab } from './styles.js';

/** Every space and its projects, one click from anywhere. */
export function ProjectTree() {
  const spaces = useSpaces();
  const projects = useProjects();

  return spaces.data?.map((space) => (
    <section key={space.id} aria-label={space.name} className="mt-4">
      <h2 className="px-3 text-xs font-semibold tracking-wide text-muted uppercase">
        {space.name}
      </h2>
      <ul className="mt-1">
        {projects.data
          ?.filter((project) => project.space.id === space.id)
          .map((project) => (
            <li key={project.key}>
              <NavLink to={`/projects/${project.key}`} className={`${tab} flex items-center gap-2`}>
                <span
                  aria-hidden="true"
                  className="grid size-5 shrink-0 place-items-center rounded bg-accent-soft text-xs text-ink"
                >
                  {project.name.charAt(0).toUpperCase()}
                </span>
                <span className="truncate">{project.name}</span>
              </NavLink>
            </li>
          ))}
      </ul>
    </section>
  ));
}
