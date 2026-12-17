import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { trackParcel } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, RADII } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';

const STEPS = ['BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'OUT', 'DELIVERED'];

export default function TrackParcelScreen({ initialCode = '', onOpenReceipt }) {
  const [code, setCode] = useState(initialCode || 'P001');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function runLookup(target) {
    const clean = (target || '').trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await trackParcel(clean);
      setDetail(data);
    } catch (err) {
      setDetail(null);
      setError(err.message || 'Parcel not found.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const start = initialCode || 'P001';
    setCode(start);
    runLookup(start);
  }, [initialCode]);

  const parcel = detail?.parcel;
  const currentIdx = parcel ? STEPS.indexOf(parcel.status) : -1;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {/* Search Bar */}
      <View style={styles.searchCard}>
        <MaterialCommunityIcons name="magnify" size={20} color={COLORS.primaryText} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tracking ID (AMP...) or Parcel No (P001)"
          placeholderTextColor={COLORS.outline}
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          onSubmitEditing={() => runLookup(code)}
        />
        <TouchableOpacity style={styles.trackBtn} onPress={() => runLookup(code)}>
          <Text style={styles.trackBtnText}>Trace</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 20 }} />}
      {error ? <Text style={styles.errorBox}>{error}</Text> : null}

      {parcel && (
        <>
          <View style={styles.card}>
            <View style={styles.headRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.monoId}>{parcel.trackingNumber || parcel.parcelNo}</Text>
                <Text style={styles.titleText}>
                  {parcel.parcelNo} • {parcel.shopName}
                </Text>
              </View>
              <StatusBadge value={parcel.status} />
            </View>

            {/* Step Progress Dots */}
            <View style={styles.progressWrap}>
              {STEPS.map((st, idx) => {
                const reached = currentIdx >= idx;
                return (
                  <View key={st} style={styles.stepItem}>
                    <View style={[styles.stepDot, reached && styles.stepDotActive]} />
                    <Text style={[styles.stepLabel, reached && styles.stepLabelActive]}>
                      {st.replace('_', '\n')}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.infoGrid}>
              <View style={styles.infoCell}>
                <Text style={styles.metaLabel}>Destination</Text>
                <Text style={styles.metaValue}>{parcel.area}</Text>
                <Text style={styles.metaSub}>{parcel.receiverAddr}</Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.metaLabel}>Boxes & Charge</Text>
                <Text style={styles.metaValue}>
                  {parcel.boxCount} Box(es) • ₹{Number(parcel.amount || 0).toFixed(0)}
                </Text>
                <Text style={styles.metaSub}>{parcel.paymentType}</Text>
              </View>
            </View>

            <View style={styles.footRow}>
              <Text style={styles.metaSub}>Staff: {parcel.deliveryBoy || 'Pending assignment'}</Text>
              {onOpenReceipt && (
                <TouchableOpacity style={styles.receiptChip} onPress={() => onOpenReceipt(parcel.parcelNo)}>
                  <MaterialCommunityIcons name="receipt" size={14} color={COLORS.primaryText} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primaryText }}>Receipt</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardHeading}>Tracking History</Text>
            {(detail.history || []).length === 0 ? (
              <Text style={styles.metaSub}>No checkpoints logged yet.</Text>
            ) : (
              detail.history.map((h, i) => (
                <View key={h.id || i} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View style={[styles.timelineDot, i === detail.history.length - 1 && { backgroundColor: COLORS.primary }]} />
                    {i < detail.history.length - 1 && <View style={styles.timelineLine} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 14 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontWeight: '700', fontSize: 13, color: COLORS.onSurface }}>
                        {String(h.status).replace(/_/g, ' ')}
                      </Text>
                      <Text style={{ fontSize: 11, color: COLORS.onSurfaceVariant }}>
                        {formatBookedDateTime(h.createdAt)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12.5, color: COLORS.onSurfaceVariant, marginTop: 2 }}>
                      {h.remarks || 'Status updated'} {h.location ? `(${h.location})` : ''}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 14 },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingLeft: 12,
    paddingRight: 6,
    height: 48,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: COLORS.onSurface },
  trackBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  trackBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.onPrimary },
  errorBox: {
    backgroundColor: COLORS.errorContainer,
    color: COLORS.onErrorContainer,
    padding: 12,
    borderRadius: RADII.md,
    fontSize: 13,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 16,
    gap: 12,
  },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  monoId: { fontFamily: 'monospace', fontSize: 13, fontWeight: '700', color: COLORS.primaryText },
  titleText: { fontSize: 17, fontWeight: '700', color: COLORS.onSurface, marginTop: 2 },
  progressWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.secondaryContainer,
    borderRadius: RADII.md,
    padding: 10,
  },
  stepItem: { alignItems: 'center', flex: 1, gap: 4 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.outlineVariant },
  stepDotActive: { backgroundColor: COLORS.primary },
  stepLabel: { fontSize: 9.5, textAlign: 'center', color: COLORS.onSurfaceVariant, fontWeight: '600' },
  stepLabelActive: { color: COLORS.onSurface },
  infoGrid: { flexDirection: 'row', gap: 10 },
  infoCell: { flex: 1, backgroundColor: COLORS.background, padding: 10, borderRadius: RADII.md },
  metaLabel: { fontSize: 11, fontWeight: '600', color: COLORS.onSurfaceVariant },
  metaValue: { fontSize: 14, fontWeight: '700', color: COLORS.onSurface, marginTop: 2 },
  metaSub: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  footRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
  },
  receiptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  cardHeading: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  timelineRow: { flexDirection: 'row', gap: 12 },
  timelineRail: { alignItems: 'center', width: 14 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.secondary, marginTop: 4 },
  timelineLine: { flex: 1, width: 2, backgroundColor: COLORS.outlineVariant, marginTop: 4 },
});
