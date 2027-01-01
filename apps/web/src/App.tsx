import { useQuery } from '@tanstack/react-query';
import { fetchHealth } from './api/health.js';

export function App() {
  const health = useQuery({ queryKey: ['health'], queryFn: fetchHealth });

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-3xl font-semibold">WorkCharter</h1>
      <output className="mt-4 block text-gray-600">{statusMessage(health)}</output>
    </main>
  );
}

function statusMessage({ data, isPending }: { data?: { status: string }; isPending: boolean }) {
  if (isPending) return 'Checking the server…';
  if (!data) return 'Cannot reach the server.';
  return data.status === 'ok' ? 'The server is running.' : 'The database is not reachable.';
}
