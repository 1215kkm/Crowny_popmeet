import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { supabase } from '@/lib/supabase';

export type MemberPin = { id: string; lat: number; lng: number; label?: string; ts: number };

const TICK_MS = 10_000;

// Subscribes to a private `meet:${postId}` channel. While `active`, samples the
// device location every TICK_MS and broadcasts via Realtime Presence. Returns
// the deduplicated list of currently-tracked members (self excluded).
export function useMembersPresence(postId: string | undefined, active: boolean, label?: string) {
  const [pins, setPins] = useState<MemberPin[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!postId || !active) return;
    let cancelled = false;

    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (cancelled || !u.user) return;
      userIdRef.current = u.user.id;

      const ch = supabase.channel(`meet:${postId}`, {
        config: { presence: { key: u.user.id }, private: true },
      });
      channelRef.current = ch;

      ch.on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState() as Record<
          string,
          Array<{ lat: number; lng: number; label?: string; ts: number }>
        >;
        const next: MemberPin[] = [];
        for (const [id, metas] of Object.entries(state)) {
          if (id === userIdRef.current) continue;
          const m = metas[metas.length - 1];
          if (m) next.push({ id, lat: m.lat, lng: m.lng, label: m.label, ts: m.ts });
        }
        setPins(next);
      });

      const status = await new Promise<string>((resolve) => {
        ch.subscribe((s) => resolve(s));
      });
      if (status !== 'SUBSCRIBED') return;

      const sample = async () => {
        try {
          const { status: ps } = await Location.getForegroundPermissionsAsync();
          if (ps !== 'granted') return;
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          await ch.track({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label,
            ts: Date.now(),
          });
        } catch {}
      };
      sample();
      tickRef.current = setInterval(sample, TICK_MS);
    })();

    return () => {
      cancelled = true;
      if (tickRef.current) clearInterval(tickRef.current);
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      channelRef.current = null;
      tickRef.current = null;
    };
  }, [postId, active, label]);

  return pins;
}
