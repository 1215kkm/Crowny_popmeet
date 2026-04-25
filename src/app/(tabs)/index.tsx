import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KakaoMapView, KakaoMapHandle } from '@/components/map/KakaoMapView';
import { RadiusSlider } from '@/components/post/RadiusSlider';
import { PostCard } from '@/components/post/PostCard';
import {
  getCurrentLatLng,
  requestLocationPermission,
  updateLastLocation,
  type LatLng,
} from '@/lib/location';
import { useNearbyPosts } from '@/features/posts/useNearbyPosts';
import { usePostsWorld } from '@/features/posts/usePostsWorld';
import type { NearbyPost } from '@/features/posts/api';
import { useHiddenPostIds } from '@/lib/hidden';

type Mode = 'world' | 'time' | 'nearby';

function parsePoint(loc: unknown): { lat: number; lng: number } | null {
  if (typeof loc !== 'string') return null;
  const m = /POINT\(([-0-9.]+)\s+([-0-9.]+)\)/i.exec(loc);
  if (!m) return null;
  return { lng: parseFloat(m[1]!), lat: parseFloat(m[2]!) };
}

export default function MapHome() {
  const mapRef = useRef<KakaoMapHandle>(null);
  const [me, setMe] = useState<LatLng | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [radius, setRadius] = useState<500 | 1000 | 3000 | 5000>(1000);
  const [mode, setMode] = useState<Mode>('world');
  const hidden = useHiddenPostIds();

  useEffect(() => {
    (async () => {
      const ok = await requestLocationPermission();
      if (!ok) return;
      const loc = await getCurrentLatLng();
      if (loc) {
        setMe(loc);
        updateLastLocation(loc).catch(() => {});
      }
    })();
  }, []);

  const nearby = useNearbyPosts(me?.lat, me?.lng);
  const world = usePostsWorld();

  const allPosts: NearbyPost[] = useMemo(() => {
    if (mode === 'nearby') return nearby.data ?? [];
    return (world.data?.pages ?? []).flat();
  }, [mode, nearby.data, world.data]);

  const visiblePosts = useMemo(
    () => allPosts.filter((p) => !hidden.has(p.id)),
    [allPosts, hidden],
  );

  // Sync map markers
  useEffect(() => {
    if (!mapReady) return;
    if (mode === 'world' || mode === 'time') {
      const markers = visiblePosts
        .map((p) => {
          const point = parsePoint(p.location);
          if (!point) return null;
          return {
            id: p.id,
            lat: point.lat,
            lng: point.lng,
            title: p.title,
            radius_m: p.radius_m,
          };
        })
        .filter((m): m is NonNullable<typeof m> => !!m);
      mapRef.current?.send({ type: 'setPosts', posts: markers });
    } else {
      // nearby mode: just my radius
      mapRef.current?.send({ type: 'setPosts', posts: [] });
    }
  }, [mode, visiblePosts, mapReady]);

  useEffect(() => {
    if (!mapReady || !me) return;
    mapRef.current?.send({ type: 'setMe', lat: me.lat, lng: me.lng });
    if (mode === 'nearby') {
      mapRef.current?.send({ type: 'setCenter', lat: me.lat, lng: me.lng, zoom: 4 });
      mapRef.current?.send({
        type: 'setRadius',
        lat: me.lat,
        lng: me.lng,
        radius_m: radius,
      });
    } else if (mode === 'world') {
      mapRef.current?.send({ type: 'setCenter', lat: me.lat, lng: me.lng, zoom: 9 });
    }
  }, [mapReady, me, radius, mode]);

  const showingMap = mode !== 'time';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.modeRow}>
        <ModeChip label="전체 지도" active={mode === 'world'} onPress={() => setMode('world')} />
        <ModeChip label="시간순" active={mode === 'time'} onPress={() => setMode('time')} />
        <ModeChip label="내 주변" active={mode === 'nearby'} onPress={() => setMode('nearby')} />
      </View>

      {showingMap ? (
        <View style={styles.mapWrap}>
          <KakaoMapView
            ref={mapRef}
            onEvent={(e) => {
              if (e.type === 'ready') setMapReady(true);
              if (e.type === 'postTap') router.push(`/post/${e.id}`);
            }}
          />
          {mode === 'nearby' ? (
            <View style={styles.radiusBar} pointerEvents="box-none">
              <RadiusSlider value={radius} onChange={setRadius} />
            </View>
          ) : null}
          <Pressable style={styles.fab} onPress={() => router.push('/post/new')}>
            <Text style={styles.fabLabel}>+</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.listWrap, !showingMap && { flex: 1 }]}>
        <Text style={styles.sectionTitle}>
          {mode === 'time' ? '시간순' : mode === 'world' ? '전체' : '내 주변'} ({visiblePosts.length})
        </Text>
        <FlatList
          data={visiblePosts}
          keyExtractor={(p) => p.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (mode !== 'nearby' && world.hasNextPage && !world.isFetchingNextPage) {
              world.fetchNextPage();
            }
          }}
          renderItem={({ item }) => (
            <PostCard
              title={item.title}
              meeting_place={item.meeting_place}
              meet_at={item.meet_at}
              max_participants={item.max_participants}
              radius_m={item.radius_m}
              onPress={() => router.push(`/post/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {mode === 'nearby' ? '아직 이 반경에 글이 없어요.' : '글이 없어요.'}
            </Text>
          }
        />
        {!showingMap ? (
          <Pressable style={styles.fabFixed} onPress={() => router.push('/post/new')}>
            <Text style={styles.fabLabel}>+</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function ModeChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.modeChip, active && styles.modeChipActive]} onPress={onPress}>
      <Text style={[styles.modeChipLabel, active && styles.modeChipLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  modeRow: { flexDirection: 'row', gap: 8, padding: 12, paddingBottom: 0 },
  modeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#eee',
  },
  modeChipActive: { backgroundColor: '#2f80ed' },
  modeChipLabel: { color: '#333', fontWeight: '600' },
  modeChipLabelActive: { color: '#fff' },
  mapWrap: { flex: 1.1, position: 'relative' },
  radiusBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 12,
    elevation: 3,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2f80ed',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fabFixed: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2f80ed',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fabLabel: { color: '#fff', fontSize: 28, fontWeight: '700' },
  listWrap: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  list: { paddingBottom: 12 },
  empty: { color: '#777', textAlign: 'center', marginTop: 24 },
});
