import { StyleSheet, Text, View } from 'react-native';

type Props = { score: number; warnings?: number };

function colorFor(score: number) {
  if (score >= 80) return '#2dbe60';
  if (score >= 50) return '#f2c94c';
  return '#eb5757';
}

export function TrustBadge({ score, warnings = 0 }: Props) {
  return (
    <View style={[styles.pill, { backgroundColor: colorFor(score) }]}>
      <Text style={styles.label}>
        신뢰도 {score}
        {warnings > 0 ? ` · 경고 ${warnings}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, alignSelf: 'flex-start' },
  label: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
