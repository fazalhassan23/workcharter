import type { User } from '@workcharter/shared';

export function HomePage({ me }: { me: User }) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Welcome, {me.name}</h1>
      <p className="mt-2 text-gray-600">Projects are not available yet.</p>
    </>
  );
}
