import { Pressable, StyleSheet, Text, View } from 'react-native';

export const RADIUS_OPTIONS: Array<{ value: 500 | 1000 | 3000 | 5000; label: string }> = [
  { value: 500, label: '500m' },
  { value: 1000, label: '1km' },
  { value: 3000, label: '3km' },
  { value: 5000, label: '5km' },
];

type Props = {
  value: 500 | 1000 | 3000 | 5000;
  onChange: (v: 500 | 1000 | 3000 | 5000) => void;
};

export function RadiusSlider({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {RADIUS_OPTIONS.map((opt) => {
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
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#eee',
  },
  chipActive: { backgroundColor: '#2f80ed' },
  label: { color: '#333', fontWeight: '600' },
  labelActive: { color: '#fff' },
});
