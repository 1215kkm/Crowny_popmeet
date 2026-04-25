import { Pressable, StyleSheet, Text, View } from 'react-native';

export const WAIT_OPTIONS = [0, 15, 30, 60] as const;
export type WaitMinutes = (typeof WAIT_OPTIONS)[number];

type Props = {
  value: WaitMinutes;
  onChange: (v: WaitMinutes) => void;
};

export function WaitMinutesPicker({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {WAIT_OPTIONS.map((v) => {
        const active = v === value;
        return (
          <Pressable
            key={v}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(v)}
          >
            <Text style={[styles.label, active && styles.labelActive]}>
              {v === 0 ? '바로 종료' : `+${v}분`}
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#eee',
  },
  chipActive: { backgroundColor: '#2f80ed' },
  label: { color: '#333', fontWeight: '600' },
  labelActive: { color: '#fff' },
});
