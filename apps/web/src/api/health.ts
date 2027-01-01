import { healthSchema, type Health } from '@workcharter/shared';

export async function fetchHealth(): Promise<Health> {
  const response = await fetch('/api/v1/health');
  // a 503 still carries a health body worth showing
  return healthSchema.parse(await response.json());
}
