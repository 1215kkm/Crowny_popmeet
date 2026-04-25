import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KakaoMapView, KakaoMapHandle } from '@/components/map/KakaoMapView';
import { getCurrentLatLng, haversineMeters } from '@/lib/location';

type Props = {
  postId: string;
  hostLat: number;
  hostLng: number;
  radiusM: number;
  title?: string;
};

// Map preview shown on post detail. Renders the post's location + radius circle
// and the user's current position so they can immediately see whether they're
// inside the broadcast area.
export function PostMapPreview({ postId, hostLat, hostLng, radiusM, title }: Props) {
  const mapRef = useRef<KakaoMapHandle>(null);
  const [mapReady, setMapReady] = useState(false);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    getCurrentLatLng().then((loc) => {
      if (loc) setMe(loc);
    });
  }, []);

  useEffect(() => {
    if (!mapReady) return;
    // Center between user and host so both are visible
    const lat = me ? (me.lat + hostLat) / 2 : hostLat;
    const lng = me ? (me.lng + hostLng) / 2 : hostLng;
    mapRef.current?.send({ type: 'setCenter', lat, lng, zoom: 5 });
    mapRef.current?.send({
      type: 'setPosts',
      posts: [{ id: postId, lat: hostLat, lng: hostLng, title, radius_m: radiusM }],
    });
    if (me) {
      mapRef.current?.send({ type: 'setMe', lat: me.lat, lng: me.lng });
    }
  }, [mapReady, me, hostLat, hostLng, radiusM, postId, title]);

  const distance = me ? haversineMeters(me, { lat: hostLat, lng: hostLng }) : null;
  const inside = distance !== null && distance <= radiusM;

  return (
    <View style={styles.root}>
      <View style={styles.map}>
        <KakaoMapView
          ref={mapRef}
          onEvent={(e) => {
            if (e.type === 'ready') setMapReady(true);
          }}
        />
      </View>
      <View style={[styles.badge, inside ? styles.badgeIn : styles.badgeOut]}>
        <Text style={styles.badgeText}>
          {distance === null
            ? '내 위치 확인 중…'
            : inside
              ? `📍 반경 안 (약 ${formatDistance(distance)})`
              : `📍 반경 밖 (약 ${formatDistance(distance)})`}
        </Text>
      </View>
    </View>
  );
}

function formatDistance(m: number) {
  if (m < 1000) return `${Math.round(m)}m`;
  return `${(m / 1000).toFixed(1)}km`;
}

const styles = StyleSheet.create({
  root: { gap: 6 },
  map: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#eee',
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeIn: { backgroundColor: '#e3f4ea' },
  badgeOut: { backgroundColor: '#fdecec' },
  badgeText: { fontSize: 12, fontWeight: '600', color: '#333' },
});
