import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { COLORS } from '../theme/theme';

export function BrandTruckIcon({ size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Rect x={2} y={6} width={14} height={12} rx={2.5} fill="#FFFFFF" />
      <Path d="M16 10H22L25.5 14.5V18H16V10Z" fill="#172B4D" />
      <Rect x={18} y={11.5} width={4} height={3.2} rx={0.8} fill="#DBEAFE" />
      <Circle cx={7.5} cy={20} r={2.6} fill="#172B4D" stroke="#FFFFFF" strokeWidth={1.2} />
      <Circle cx={21} cy={20} r={2.6} fill="#172B4D" stroke="#FFFFFF" strokeWidth={1.2} />
    </Svg>
  );
}

export function TruckLoader({ label = 'Loading...' }) {
  return (
    <View style={styles.loaderCard}>
      <ActivityIndicator size="small" color={COLORS.orangePrimary} />
      <Text style={styles.loaderText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.bgCard,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  loaderText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.navyPrimary,
  },
});
