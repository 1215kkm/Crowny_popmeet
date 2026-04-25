import { Pressable, StyleSheet, Text, View } from 'react-native';

export type NotifyRadius = 0 | 500 | 1000 | 3000 | 5000;

const OPTIONS: Array<{ value: NotifyRadius; label: string }> = [
  { value: 0, label: '끄기' },
  { value: 500, label: '500m' },
  { value: 1000, label: '1km' },
  { value: 3000, label: '3km' },
  { value: 5000, label: '5km' },
];

type Props = {
  value: NotifyRadius;
  onChange: (v: NotifyRadius) => void;
};

export function NotifyRadiusPicker({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#eee',
  },
  chipActive: { backgroundColor: '#2f80ed' },
  label: { color: '#333', fontWeight: '600', fontSize: 13 },
  labelActive: { color: '#fff' },
});
