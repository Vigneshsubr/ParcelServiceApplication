import { StyleSheet, Text, View } from 'react-native';
import { PAYMENT_COLORS, RADII, STATUS_COLORS } from '../theme/theme';

export default function StatusBadge({ value, type = 'status' }) {
  const map = type === 'payment' ? PAYMENT_COLORS : STATUS_COLORS;
  const key = String(value || '').toUpperCase();
  const cfg = map[key] || {
    bg: '#EDF0FF',
    text: '#1D3052',
    label: String(value || '—').replace(/_/g, ' '),
  };

  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.label, { color: cfg.text }]} numberOfLines={1}>
        {cfg.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
