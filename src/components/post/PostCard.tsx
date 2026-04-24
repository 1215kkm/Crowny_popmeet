import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  title: string;
  meeting_place: string;
  meet_at: string;
  max_participants: number;
  radius_m: number;
  onPress?: () => void;
};

function formatMeet(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('ko-KR', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function PostCard({
  title,
  meeting_place,
  meet_at,
  max_participants,
  radius_m,
  onPress,
}: Props) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.meta}>
        📍 {meeting_place} · 🕒 {formatMeet(meet_at)}
      </Text>
      <Text style={styles.meta}>
        모집 {max_participants}명 · 반경 {radius_m >= 1000 ? radius_m / 1000 + 'km' : radius_m + 'm'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    gap: 4,
  },
  title: { fontSize: 16, fontWeight: '700' },
  meta: { color: '#555', fontSize: 13 },
});
