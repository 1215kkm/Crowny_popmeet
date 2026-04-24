import { useQuery } from '@tanstack/react-query';
import { fetchNearbyPosts } from './api';

export function useNearbyPosts(lat?: number, lng?: number) {
  return useQuery({
    queryKey: ['nearby', lat, lng],
    enabled: typeof lat === 'number' && typeof lng === 'number',
    staleTime: 30_000,
    queryFn: () => fetchNearbyPosts(lat!, lng!),
  });
}
