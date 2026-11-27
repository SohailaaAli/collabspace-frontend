import { useSearchParams } from 'react-router';
import { TeamDirectory } from '@/features/teams/TeamDirectory';

export function TeamsPage() {
  const [params] = useSearchParams();
  const search = params.get('search') ?? '';
  return <TeamDirectory key={search} initialSearch={search} />;
}
