import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { getCurrentLatLng } from '@/lib/location';

export function useRaiseHand(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (note?: string) => {
      const loc = await getCurrentLatLng();
      if (!loc) throw new Error('위치 권한이 필요해요.');
      const { data, error } = await supabase.rpc('raise_hand', {
        target_post_id: postId,
        lng: loc.lng,
        lat: loc.lat,
        note: note ?? null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['post', postId] });
      qc.invalidateQueries({ queryKey: ['post-participants', postId] });
    },
  });
}

export function useDecide(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { participation_id: string; decision: 'selected' | 'rejected' }) => {
      const { data, error } = await supabase.rpc('decide_participant', {
        participation_id: args.participation_id,
        decision: args.decision,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['post-participants', postId] });
    },
  });
}
