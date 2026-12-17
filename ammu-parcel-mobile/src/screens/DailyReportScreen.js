import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getDailyReport } from '../api/parcelApi';
import { TruckLoader } from '../components/CourierTruckBadge';
import StatusBadge from '../components/StatusBadge';
import { CARD_BASE, COLORS, offsetIsoDate, RADII } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';

export default function DailyReportScreen({ onOpenReceipt }) {
  const today = offsetIsoDate(0);
  const yesterday = offsetIsoDate(-1);

  const [date, setDate] = useState(today);
  const [dateDraft, setDateDraft] = useState(today);
  const [search, setSearch] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(() => {
    setLoading(true);
    getDailyReport(date)
      .then((data) => {
        setReport(data);
        setError('');
      })
      .catch((err) => setError(err.message || 'Failed to load daily report.'))
      .finally(() => setLoading(false));
  }, [date]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const filteredUndelivered = useMemo(() => {
    const rows = report?.undelivered || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (p) =>
        p.parcelNo.toLowerCase().includes(q) ||
        (p.shopName || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q) ||
        (p.deliveryBoy || '').toLowerCase().includes(q)
    );
  }, [report, search]);

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={loadReport} colors={[COLORS.orangePrimary]} />
      }
    >
      {/* Compact Date + Search Card */}
      <View style={styles.filterCard}>
        <View style={styles.topRow}>
          <View style={styles.dateGroup}>
            <TouchableOpacity
              style={[styles.datePill, date === today && styles.datePillActive]}
              onPress={() => {
                setDate(today);
                setDateDraft(today);
              }}
            >
              <Text style={[styles.dateTxt, date === today && styles.dateTxtActive]}>Today</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.datePill, date === yesterday && styles.datePillActive]}
              onPress={() => {
                setDate(yesterday);
                setDateDraft(yesterday);
              }}
            >
              <Text style={[styles.dateTxt, date === yesterday && styles.dateTxtActive]}>
                Yesterday
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.dateInputWrap}>
            <TextInput
              style={styles.dateInput}
              value={dateDraft}
              onChangeText={setDateDraft}
              placeholder="YYYY-MM-DD"
            />
            <TouchableOpacity
              onPress={() => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(dateDraft.trim())) {
                  setDate(dateDraft.trim());
                }
              }}
            >
              <Ionicons name="checkmark-circle" size={17} color={COLORS.orangePrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={14} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search staff, shop, parcel, area..."
            placeholderTextColor={COLORS.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {error ? (
        <View style={styles.errBox}>
          <Text style={styles.errTxt}>{error}</Text>
        </View>
      ) : null}

      {loading && !report ? <TruckLoader label="Loading daily report..." /> : null}

      {report ? (
        <>
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLbl}>Staff Cash</Text>
              <Text style={[styles.kpiVal, { color: COLORS.success }]}>
                ₹{Number(report.cashTotal || 0).toFixed(2)}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLbl}>UPI Total</Text>
              <Text style={styles.kpiVal}>₹{Number(report.upiTotal || 0).toFixed(2)}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLbl}>Shop Pending</Text>
              <Text style={[styles.kpiVal, { color: COLORS.violet }]}>
                ₹{Number(report.shopPendingTotal || 0).toFixed(2)}
              </Text>
            </View>
            <View style={[styles.kpiCard, styles.kpiHighlight]}>
              <Text style={styles.kpiLbl}>Undelivered</Text>
              <Text style={[styles.kpiVal, { color: COLORS.orangeHover }]}>
                {report.undeliveredCount}
              </Text>
            </View>
          </View>

          {/* Staff Cash */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Staff Cash ({report.date})</Text>
            {report.cashByStaff.length === 0 ? (
              <Text style={styles.emptyTxt}>No cash collected on {report.date}.</Text>
            ) : (
              report.cashByStaff.map((row) => (
                <View key={row.deliveryBoy} style={styles.row}>
                  <Text style={styles.rowTitle}>{row.deliveryBoy}</Text>
                  <Text style={styles.rowSub}>{row.parcelCount} parcels</Text>
                  <Text style={[styles.rowAmt, { color: COLORS.success }]}>
                    ₹{Number(row.cashAmount).toFixed(2)}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Shop Pending */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Shop Pending (ACCOUNT)</Text>
            {report.shopPending.length === 0 ? (
              <Text style={styles.emptyTxt}>No pending shop dues.</Text>
            ) : (
              report.shopPending.map((row) => (
                <View key={row.shopName} style={styles.row}>
                  <Text style={styles.rowTitle}>{row.shopName}</Text>
                  <Text style={styles.rowSub}>{row.parcelCount} parcels</Text>
                  <Text style={[styles.rowAmt, { color: COLORS.violet }]}>
                    ₹{Number(row.pendingAmount).toFixed(2)}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Undelivered */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Undelivered Parcels ({filteredUndelivered.length})
            </Text>
            {filteredUndelivered.length === 0 ? (
              <Text style={styles.emptyTxt}>All parcels delivered!</Text>
            ) : (
              filteredUndelivered.map((p) => (
                <TouchableOpacity
                  key={p.parcelNo}
                  style={styles.undelRow}
                  onPress={() => onOpenReceipt?.(p.parcelNo)}
                >
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.parcelNo}>{p.parcelNo}</Text>
                      <StatusBadge value={p.status} />
                    </View>
                    <Text style={styles.metaTxt}>
                      {p.shopName} → {p.area} • {formatBookedDateTime(p.bookedDate)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.rowAmt}>₹{Number(p.amount).toFixed(0)}</Text>
                    <Text style={styles.rowSub}>{p.deliveryBoy || 'Unassigned'}</Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  filterCard: {
    ...CARD_BASE,
    padding: 12,
    gap: 10,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateGroup: { flexDirection: 'row', backgroundColor: COLORS.surfaceVariant, borderRadius: RADII.md, padding: 3, gap: 3 },
  datePill: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: RADII.sm },
  datePillActive: { backgroundColor: COLORS.bgCard },
  dateTxt: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  dateTxtActive: { color: COLORS.navyPrimary, fontWeight: '700' },
  dateInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: 9,
  },
  dateInput: { fontSize: 12, fontWeight: '600', color: COLORS.navyPrimary, minWidth: 82 },
  searchWrap: {
    height: 40,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.navyPrimary },
  errBox: { backgroundColor: COLORS.dangerBg, borderRadius: RADII.md, padding: 10 },
  errTxt: { color: COLORS.dangerText, fontSize: 12.5, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48.5%',
    ...CARD_BASE,
    padding: 14,
  },
  kpiHighlight: { backgroundColor: COLORS.orangeLight, borderColor: COLORS.orangeBorder },
  kpiLbl: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  kpiVal: { fontSize: 18, fontWeight: '700', color: COLORS.navyPrimary, marginTop: 4 },
  card: {
    ...CARD_BASE,
    padding: 16,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.navyPrimary, marginBottom: 8 },
  emptyTxt: { fontSize: 12.5, color: COLORS.textMuted, paddingVertical: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rowTitle: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.navyPrimary },
  rowSub: { fontSize: 11.5, color: COLORS.textSecondary, marginRight: 10 },
  rowAmt: { fontSize: 13.5, fontWeight: '700', color: COLORS.navyPrimary },
  undelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  parcelNo: { fontSize: 13, fontWeight: '700', color: COLORS.orangeHover },
  metaTxt: { fontSize: 11.5, color: COLORS.textSecondary, marginTop: 3 },
});
