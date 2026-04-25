import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchPostsWorld } from './api';

export function usePostsWorld() {
  return useInfiniteQuery({
    queryKey: ['posts-world'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => fetchPostsWorld(pageParam),
    getNextPageParam: (last) => {
      if (!last.length) return undefined;
      return last[last.length - 1]?.created_at as string | undefined;
    },
  });
}
