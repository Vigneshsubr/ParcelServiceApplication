import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { COLORS } from '../theme/theme';
import { buildWhatsAppReceiptText, getQrMatrix } from '../utils/parcelReceipt';

export default function ParcelQrCode({ parcel, size = 76 }) {
  const payload = parcel ? buildWhatsAppReceiptText(parcel) : '';
  const matrix = getQrMatrix(payload);

  if (!matrix) {
    return <View style={[styles.placeholder, { width: size, height: size }]} />;
  }

  const total = matrix.size + 2;
  const cells = [];
  for (let r = 0; r < matrix.size; r += 1) {
    for (let c = 0; c < matrix.size; c += 1) {
      if (matrix.rows[r][c]) {
        cells.push(
          <Rect
            key={`${r}-${c}`}
            x={c + 1}
            y={r + 1}
            width={1}
            height={1}
            fill={COLORS.navyPrimary}
          />
        );
      }
    }
  }

  return (
    <View style={[styles.wrap, { width: size + 8, height: size + 8 }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${total} ${total}`}>
        <Rect x={0} y={0} width={total} height={total} fill="#FFFFFF" />
        {cells}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    backgroundColor: COLORS.bgInput,
    borderRadius: 6,
  },
});
