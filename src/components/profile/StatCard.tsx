import { StyleSheet, Text, View } from 'react-native';

type Props = {
  label: string;
  value: string | number;
  hint?: string;
};

export function StatCard({ label, value, hint }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 110,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f7f8fb',
    gap: 4,
  },
  label: { color: '#666', fontSize: 12, fontWeight: '600' },
  value: { fontSize: 22, fontWeight: '700', color: '#222' },
  hint: { color: '#888', fontSize: 11 },
});
