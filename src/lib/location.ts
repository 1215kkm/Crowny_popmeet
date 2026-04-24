import * as Location from 'expo-location';
import { supabase } from './supabase';

export type LatLng = { lat: number; lng: number };

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentLatLng(): Promise<LatLng | null> {
  const { status } = await Location.getForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return { lat: pos.coords.latitude, lng: pos.coords.longitude };
}

// Persist user location so it can be used for radius queries + push targeting.
export async function updateLastLocation(coords: LatLng) {
  const { data: user } = await supabase.auth.getUser();
  if (!user?.user) return;
  // PostGIS geography accepts EWKT strings via POST-bound params
  await supabase
    .from('profiles')
    .update({
      last_location: `SRID=4326;POINT(${coords.lng} ${coords.lat})` as unknown as string,
      last_seen_at: new Date().toISOString(),
    })
    .eq('id', user.user.id);
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
