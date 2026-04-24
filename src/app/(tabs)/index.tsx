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

export default function MapHome() {
  const mapRef = useRef<KakaoMapHandle>(null);
  const [me, setMe] = useState<LatLng | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [radius, setRadius] = useState<500 | 1000 | 3000 | 5000>(1000);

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

  useEffect(() => {
    if (!mapReady || !me) return;
    mapRef.current?.send({ type: 'setCenter', lat: me.lat, lng: me.lng, zoom: 4 });
    mapRef.current?.send({ type: 'setMe', lat: me.lat, lng: me.lng });
    mapRef.current?.send({
      type: 'setRadius',
      lat: me.lat,
      lng: me.lng,
      radius_m: radius,
    });
  }, [mapReady, me, radius]);

  const nearby = useNearbyPosts(me?.lat, me?.lng);
  const filtered = useMemo(
    () => (nearby.data ?? []).filter((p) => p.radius_m <= radius || true),
    [nearby.data, radius],
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.mapWrap}>
        <KakaoMapView
          ref={mapRef}
          onEvent={(e) => {
            if (e.type === 'ready') setMapReady(true);
            if (e.type === 'postTap') router.push(`/post/${e.id}`);
          }}
        />
        <View style={styles.radiusBar} pointerEvents="box-none">
          <RadiusSlider value={radius} onChange={setRadius} />
        </View>
        <Pressable
          style={styles.fab}
          onPress={() => router.push('/post/new')}
        >
          <Text style={styles.fabLabel}>+</Text>
        </Pressable>
      </View>
      <View style={styles.listWrap}>
        <Text style={styles.sectionTitle}>내 주변 글</Text>
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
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
              아직 이 반경에 올라온 글이 없어요. 직접 글을 올려보세요!
            </Text>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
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
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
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
  fabLabel: { color: '#fff', fontSize: 28, fontWeight: '700' },
  listWrap: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  list: { paddingBottom: 12 },
  empty: { color: '#777', textAlign: 'center', marginTop: 24 },
});
