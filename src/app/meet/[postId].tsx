import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { KakaoMapView, KakaoMapHandle } from '@/components/map/KakaoMapView';
import { fetchPost } from '@/features/posts/api';
import { useMembersPresence } from '@/features/presence/useMembersPresence';
import { useProfile } from '@/features/auth/useProfile';

const ACTIVE_BEFORE_MS = 30 * 60_000; // start sharing 30 minutes before meet_at

function parsePoint(loc: unknown): { lat: number; lng: number } | null {
  if (typeof loc !== 'string') return null;
  const m = /POINT\(([-0-9.]+)\s+([-0-9.]+)\)/i.exec(loc);
  if (!m) return null;
  return { lng: parseFloat(m[1]!), lat: parseFloat(m[2]!) };
}

export default function MeetScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const post = useQuery({
    queryKey: ['post', postId],
    enabled: !!postId,
    queryFn: () => fetchPost(postId!),
    refetchInterval: 15_000,
  });
  const { data: me } = useProfile();
  const mapRef = useRef<KakaoMapHandle>(null);
  const [mapReady, setMapReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(id);
  }, []);

  const { meetMs, expiresMs } = useMemo(() => {
    const meetAt = post.data?.meet_at ? new Date(post.data.meet_at).getTime() : null;
    const wait = (post.data?.wait_minutes ?? 15) * 60_000;
    return {
      meetMs: meetAt,
      expiresMs: meetAt ? meetAt + wait : null,
    };
  }, [post.data?.meet_at, post.data?.wait_minutes]);

  const isActive = !!(meetMs && expiresMs && now >= meetMs - ACTIVE_BEFORE_MS && now < expiresMs);
  const isExpired = !!(expiresMs && now >= expiresMs);

  const pins = useMembersPresence(postId, isActive, me?.nickname);

  useEffect(() => {
    if (!mapReady || !post.data) return;
    const center = parsePoint(post.data.location);
    if (!center) return;
    mapRef.current?.send({ type: 'setCenter', lat: center.lat, lng: center.lng, zoom: 4 });
    mapRef.current?.send({
      type: 'setRadius',
      lat: center.lat,
      lng: center.lng,
      radius_m: post.data.radius_m,
    });
    const meeting = parsePoint(post.data.meeting_point) ?? center;
    mapRef.current?.send({ type: 'setMeeting', lat: meeting.lat, lng: meeting.lng });
  }, [mapReady, post.data]);

  useEffect(() => {
    if (!mapReady) return;
    mapRef.current?.send({
      type: 'setMembers',
      members: pins.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, label: p.label })),
    });
  }, [pins, mapReady]);

  useEffect(() => {
    if (isExpired) {
      Alert.alert('모임 종료', '대기 시간이 끝나서 위치 공유가 종료됐어요.');
    }
  }, [isExpired]);

  if (!post.data) return null;

  const remainingMs = expiresMs ? Math.max(0, expiresMs - now) : 0;
  const min = Math.floor(remainingMs / 60_000);
  const sec = Math.floor((remainingMs % 60_000) / 1000);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>{post.data.title}</Text>
        <Text style={styles.meta}>📍 {post.data.meeting_place}</Text>
        <Text style={[styles.timer, isExpired && styles.timerExpired]}>
          {isExpired
            ? '⏱ 종료됨'
            : isActive
              ? `⏱ 남은 시간 ${min}분 ${String(sec).padStart(2, '0')}초`
              : `⏱ ${new Date(post.data.meet_at).toLocaleString('ko-KR')} 시작 예정`}
        </Text>
      </View>
      <View style={styles.mapBox}>
        <KakaoMapView
          ref={mapRef}
          onEvent={(e) => {
            if (e.type === 'ready') setMapReady(true);
          }}
        />
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {isActive
            ? `${pins.length + 1}명 위치 공유 중`
            : '약속 시간 30분 전부터 위치가 공유돼요.'}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 16, gap: 4 },
  title: { fontSize: 20, fontWeight: '700' },
  meta: { color: '#555' },
  timer: { fontSize: 16, fontWeight: '600', color: '#2f80ed', marginTop: 4 },
  timerExpired: { color: '#888' },
  mapBox: { flex: 1, marginHorizontal: 16, borderRadius: 12, overflow: 'hidden', backgroundColor: '#eee' },
  footer: { padding: 16, alignItems: 'center' },
  footerText: { color: '#555' },
});
