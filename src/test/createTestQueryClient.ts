import { QueryClient } from '@tanstack/react-query';
import { onTestFinished } from 'vitest';

export function createTestQueryClient(
  config?: ConstructorParameters<typeof QueryClient>[0],
) {
  const client = new QueryClient(config);
  onTestFinished(() => client.clear());
  return client;
}
