import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from './useSession';

export function useProfile() {
  const { session } = useSession();
  return useQuery({
    queryKey: ['profile', session?.user.id],
    enabled: !!session?.user.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(
          'id, nickname, avatar_url, trust_score, warning_count, status, suspended_until, notify_radius_m',
        )
        .eq('id', session!.user.id)
        .single();
      if (error) throw error;
      return data;
    },
  });
}
