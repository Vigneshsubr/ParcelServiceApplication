import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { collectPayment, listParcels, listPayments, refundPayment } from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';
import DailyReportScreen from './DailyReportScreen';

const MODES = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'OTHER'];

export default function PaymentsReportsScreen({ onOpenReceipt }) {
  const [subTab, setSubTab] = useState('payments'); // 'payments' | 'daily'
  const [payments, setPayments] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [collectTarget, setCollectTarget] = useState(null);
  const [collectAmt, setCollectAmt] = useState('');
  const [collectMode, setCollectMode] = useState('CASH');
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmt, setRefundAmt] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [txs, all] = await Promise.all([listPayments(), listParcels()]);
      setPayments(txs || []);
      setParcels(all || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (subTab === 'payments') {
      load();
    }
  }, [subTab, load]);

  const pendingParcels = useMemo(
    () => parcels.filter((p) => p.status !== 'CANCELLED' && Number(p.balanceAmount || 0) > 0),
    [parcels]
  );

  async function handleCollect() {
    if (!collectTarget) return;
    setSaving(true);
    setError('');
    try {
      await collectPayment(collectTarget.parcelNo, {
        amount: Number(collectAmt),
        paymentMode: collectMode,
        notes: 'Mobile collection',
        idempotencyKey: `MOB-PAY-${collectTarget.parcelNo}-${Date.now()}`,
      });
      setCollectTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Payment collection failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRefund() {
    if (!refundTarget) return;
    setSaving(true);
    setError('');
    try {
      await refundPayment(refundTarget.id, {
        refundAmount: Number(refundAmt),
        reason: refundReason.trim() || 'Admin refund',
        idempotencyKey: `MOB-RFD-${refundTarget.id}-${Date.now()}`,
      });
      setRefundTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Refund failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.segBar}>
        <View style={styles.segWrap}>
          <TouchableOpacity
            style={[styles.segBtn, subTab === 'payments' && styles.segBtnActive]}
            onPress={() => setSubTab('payments')}
          >
            <Text style={[styles.segTxt, subTab === 'payments' && styles.segTxtActive]}>Payments & Pending</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, subTab === 'daily' && styles.segBtnActive]}
            onPress={() => setSubTab('daily')}
          >
            <Text style={[styles.segTxt, subTab === 'daily' && styles.segTxtActive]}>Daily Report</Text>
          </TouchableOpacity>
        </View>
      </View>

      {subTab === 'daily' ? (
        <DailyReportScreen onOpenReceipt={onOpenReceipt} />
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          ListHeaderComponent={
            <View style={{ gap: 10 }}>
              {error ? <Text style={styles.errBox}>{error}</Text> : null}
              {loading ? <ActivityIndicator color={COLORS.primary} /> : null}

              <Text style={styles.sectionTitle}>Outstanding Balances ({pendingParcels.length})</Text>
              {pendingParcels.slice(0, 8).map((p) => (
                <View key={p.parcelNo} style={styles.pendingCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mono}>{p.parcelNo} • {p.shopName}</Text>
                    <Text style={styles.sub}>
                      Due: ₹{Number(p.balanceAmount || 0).toFixed(2)} ({p.paymentType})
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.collectBtn}
                    onPress={() => {
                      setCollectTarget(p);
                      setCollectAmt(String(p.balanceAmount || p.amount));
                      setCollectMode('CASH');
                    }}
                  >
                    <Text style={styles.collectTxt}>Collect</Text>
                  </TouchableOpacity>
                </View>
              ))}

              <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Recent Payment Ledger ({payments.length})</Text>
            </View>
          }
          renderItem={({ item: t }) => {
            const refundable = Math.max(0, Number(t.amount || 0) - Number(t.refundedAmount || 0));
            return (
              <View style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.mono}>{t.paymentRef}</Text>
                  <Text style={styles.amt}>₹{Number(t.amount || 0).toFixed(2)}</Text>
                </View>
                <Text style={styles.sub}>
                  {t.parcelNo} • {t.paymentMode} • {t.paymentStatus}
                  {Number(t.refundedAmount || 0) > 0 ? ` • Refunded ₹${Number(t.refundedAmount).toFixed(2)}` : ''}
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.date}>{t.collectedByName || 'Staff'} • {formatBookedDateTime(t.collectedAt)}</Text>
                  {refundable > 0 && t.paymentStatus !== 'REFUNDED' && (
                    <TouchableOpacity
                      onPress={() => {
                        setRefundTarget(t);
                        setRefundAmt(String(refundable.toFixed(2)));
                        setRefundReason('Customer adjustment');
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.error }}>Refund</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      <Modal visible={Boolean(collectTarget)} transparent animationType="slide" onRequestClose={() => setCollectTarget(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Collect Payment — {collectTarget?.parcelNo}</Text>
            <Text style={{ fontSize: 12.5, color: COLORS.onSurfaceVariant }}>
              Remaining Balance: ₹{Number(collectTarget?.balanceAmount || 0).toFixed(2)}
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={collectAmt}
              onChangeText={setCollectAmt}
              placeholder="Amount"
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {MODES.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.modeChip, collectMode === m && styles.modeChipActive]}
                  onPress={() => setCollectMode(m)}
                >
                  <Text style={[styles.modeTxt, collectMode === m && { color: COLORS.onSecondary }]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setCollectTarget(null)}>
                <Text style={{ fontWeight: '600', color: COLORS.onSurface }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleCollect} disabled={saving}>
                <Text style={{ fontWeight: '700', color: COLORS.onPrimary }}>{saving ? 'Saving...' : 'Confirm'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(refundTarget)} transparent animationType="slide" onRequestClose={() => setRefundTarget(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Refund Payment — {refundTarget?.paymentRef}</Text>
            <Text style={{ fontSize: 12.5, color: COLORS.onSurfaceVariant }}>
              Max Refundable: ₹{Math.max(0, Number(refundTarget?.amount || 0) - Number(refundTarget?.refundedAmount || 0)).toFixed(2)}
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={refundAmt}
              onChangeText={setRefundAmt}
              placeholder="Refund Amount"
            />
            <TextInput
              style={styles.input}
              value={refundReason}
              onChangeText={setRefundReason}
              placeholder="Reason"
            />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setRefundTarget(null)}>
                <Text style={{ fontWeight: '600', color: COLORS.onSurface }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleRefund} disabled={saving}>
                <Text style={{ fontWeight: '700', color: COLORS.onPrimary }}>{saving ? 'Refunding...' : 'Confirm Refund'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  segBar: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  segWrap: { flexDirection: 'row', backgroundColor: COLORS.surfaceVariant, borderRadius: RADII.md, padding: 4, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: RADII.sm, alignItems: 'center' },
  segBtnActive: { backgroundColor: COLORS.secondary },
  segTxt: { fontSize: 12.5, fontWeight: '600', color: COLORS.onSurfaceVariant },
  segTxtActive: { color: COLORS.onSecondary },
  errBox: { padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 12,
  },
  collectBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADII.sm },
  collectTxt: { fontSize: 12, fontWeight: '700', color: COLORS.onPrimary },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    gap: 4,
  },
  mono: { fontFamily: 'monospace', fontSize: 13, fontWeight: '700', color: COLORS.onSurface },
  amt: { fontSize: 14, fontWeight: '700', color: COLORS.success },
  sub: { fontSize: 12.5, color: COLORS.onSurfaceVariant },
  date: { fontSize: 11, color: COLORS.outline },
  modalWrap: { flex: 1, backgroundColor: 'rgba(23,37,84,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: RADII.xl, borderTopRightRadius: RADII.xl, padding: 18, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  input: { borderWidth: 1, borderColor: COLORS.outlineVariant, borderRadius: RADII.md, paddingHorizontal: 12, height: 44, color: COLORS.onSurface },
  modeChip: { backgroundColor: COLORS.secondaryContainer, paddingHorizontal: 10, paddingVertical: 7, borderRadius: RADII.sm },
  modeChipActive: { backgroundColor: COLORS.secondary },
  modeTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.onSecondaryContainer },
  outlineBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.outlineVariant },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADII.md, backgroundColor: COLORS.primary },
});
