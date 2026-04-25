import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export type ProfileStats = {
  hosted_count: number;
  joined_count: number;
  avg_rating: number | null;
  review_count: number;
  no_show_count: number;
};

export function useProfileStats(userId?: string) {
  return useQuery({
    queryKey: ['profile-stats', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('profile_stats', { target: userId! });
      if (error) throw error;
      return data as unknown as ProfileStats;
    },
  });
}
