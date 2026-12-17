import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { listParcels } from '../api/parcelApi';
import { TruckLoader } from '../components/CourierTruckBadge';
import PhonePromptModal from '../components/PhonePromptModal';
import StatusBadge from '../components/StatusBadge';
import { CARD_BASE, COLORS, offsetIsoDate, RADII } from '../theme/theme';
import {
  buildBulkReceiptsHtml,
  extractTenDigitPhone,
  formatBookedDateTime,
  openWhatsAppForParcel,
  shareHtmlAsPdf,
} from '../utils/parcelReceipt';

const STATUS_FILTERS = ['ALL', 'BOOKED', 'OUT', 'DELIVERED', 'RETURNED'];
const PAYMENT_FILTERS = ['ALL', 'PAID', 'TOPAY', 'ACCOUNT'];

export default function TodaysBookingsScreen({ onOpenReceipt }) {
  const today = offsetIsoDate(0);
  const yesterday = offsetIsoDate(-1);

  const [date, setDate] = useState(today);
  const [dateDraft, setDateDraft] = useState(today);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [parcels, setParcels] = useState([]);
  const [selectedNos, setSelectedNos] = useState([]);
  const [phonePromptParcel, setPhonePromptParcel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = useCallback(() => {
    setLoading(true);
    listParcels({ date })
      .then((rows) => {
        setParcels(rows);
        setSelectedNos((prev) => prev.filter((no) => rows.some((r) => r.parcelNo === no)));
        setError('');
      })
      .catch((err) => setError(err.message || 'Failed to load bookings.'))
      .finally(() => setLoading(false));
  }, [date]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const visibleParcels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parcels.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (paymentFilter !== 'ALL' && p.paymentType !== paymentFilter) return false;
      if (!q) return true;
      return (
        p.parcelNo.toLowerCase().includes(q) ||
        (p.shopName || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q) ||
        (p.deliveryBoy || '').toLowerCase().includes(q)
      );
    });
  }, [parcels, search, statusFilter, paymentFilter]);

  const totals = useMemo(() => {
    const amount = visibleParcels.reduce((s, p) => s + Number(p.amount || 0), 0);
    const boxes = visibleParcels.reduce((s, p) => s + Number(p.boxCount || 1), 0);
    return { count: visibleParcels.length, boxes, amount };
  }, [visibleParcels]);

  const selectedParcels = useMemo(
    () => visibleParcels.filter((p) => selectedNos.includes(p.parcelNo)),
    [visibleParcels, selectedNos]
  );

  const allSelected =
    visibleParcels.length > 0 && visibleParcels.every((p) => selectedNos.includes(p.parcelNo));

  function toggleAll() {
    if (allSelected) {
      setSelectedNos([]);
    } else {
      setSelectedNos(visibleParcels.map((p) => p.parcelNo));
    }
  }

  function toggleRow(parcelNo) {
    setSelectedNos((prev) =>
      prev.includes(parcelNo) ? prev.filter((id) => id !== parcelNo) : [...prev, parcelNo]
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Compact Filter Card */}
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
              onSubmitEditing={() => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(dateDraft.trim())) {
                  setDate(dateDraft.trim());
                }
              }}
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
            placeholder="Search parcel, shop, area..."
            placeholderTextColor={COLORS.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={15} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {STATUS_FILTERS.map((st) => (
            <TouchableOpacity
              key={st}
              style={[styles.chip, statusFilter === st && styles.chipActive]}
              onPress={() => setStatusFilter(st)}
            >
              <Text style={[styles.chipTxt, statusFilter === st && styles.chipTxtActive]}>
                {st === 'ALL' ? 'All' : st}
              </Text>
            </TouchableOpacity>
          ))}
          {PAYMENT_FILTERS.slice(1).map((pt) => (
            <TouchableOpacity
              key={pt}
              style={[styles.chip, paymentFilter === pt && styles.chipOrangeActive]}
              onPress={() => setPaymentFilter((cur) => (cur === pt ? 'ALL' : pt))}
            >
              <Text style={[styles.chipTxt, paymentFilter === pt && styles.chipTxtActive]}>
                {pt}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Summary Strip */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLbl}>Bookings</Text>
          <Text style={styles.statVal}>{totals.count}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLbl}>Boxes</Text>
          <Text style={styles.statVal}>{totals.boxes}</Text>
        </View>
        <View style={[styles.statBox, styles.statHighlight]}>
          <Text style={styles.statLbl}>Freight</Text>
          <Text style={[styles.statVal, { color: COLORS.orangeHover }]}>
            ₹{totals.amount.toFixed(0)}
          </Text>
        </View>
      </View>

      {/* Select All / Bulk Share Bar */}
      <View style={styles.bulkBar}>
        <TouchableOpacity style={styles.selectAllBtn} onPress={toggleAll}>
          <Ionicons
            name={allSelected ? 'checkbox' : 'square-outline'}
            size={17}
            color={allSelected ? COLORS.orangePrimary : COLORS.navyPrimary}
          />
          <Text style={styles.selectAllTxt}>
            Select All ({selectedParcels.length})
          </Text>
        </TouchableOpacity>
        {selectedParcels.length > 0 ? (
          <TouchableOpacity
            style={styles.bulkPrintBtn}
            onPress={() =>
              shareHtmlAsPdf(
                buildBulkReceiptsHtml(selectedParcels),
                `AMMU ${selectedParcels.length} Receipts`
              )
            }
          >
            <Ionicons name="print-outline" size={14} color={COLORS.navyPrimary} />
            <Text style={styles.bulkPrintTxt}>Print / PDF ({selectedParcels.length})</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? (
        <View style={styles.errBox}>
          <Text style={styles.errTxt}>{error}</Text>
        </View>
      ) : null}

      {loading && parcels.length === 0 ? <TruckLoader label="Loading bookings..." /> : null}

      <FlatList
        data={visibleParcels}
        keyExtractor={(item) => item.parcelNo}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 14, gap: 8 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadBookings} colors={[COLORS.orangePrimary]} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyBox}>
              <Ionicons name="cube-outline" size={28} color={COLORS.textMuted} />
              <Text style={styles.emptyTxt}>No bookings on {date}</Text>
            </View>
          ) : null
        }
        renderItem={({ item: p }) => {
          const checked = selectedNos.includes(p.parcelNo);
          return (
            <View style={[styles.rowCard, checked && styles.rowCardChecked]}>
              <View style={styles.rowTop}>
                <TouchableOpacity style={styles.checkWrap} onPress={() => toggleRow(p.parcelNo)}>
                  <Ionicons
                    name={checked ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={checked ? COLORS.orangePrimary : COLORS.textMuted}
                  />
                  <Text style={styles.parcelNo}>{p.parcelNo}</Text>
                </TouchableOpacity>

                <Text style={styles.timeTxt}>{formatBookedDateTime(p.bookedDate)}</Text>
                <StatusBadge value={p.status} />
              </View>

              <Text style={styles.routeTxt}>
                {p.shopName} → {p.area}
              </Text>
              <Text style={styles.metaTxt}>
                {p.receiverAddr} • {p.boxCount} box{p.boxCount > 1 ? 'es' : ''} •{' '}
                <Text style={{ fontWeight: '800', color: COLORS.navyPrimary }}>
                  ₹{Number(p.amount).toFixed(2)}
                </Text>{' '}
                ({p.paymentType})
              </Text>

              <View style={styles.rowActions}>
                <TouchableOpacity
                  style={styles.waBtn}
                  onPress={() => {
                    const valid10 = extractTenDigitPhone(p.senderPhone);
                    if (!valid10) {
                      setPhonePromptParcel(p);
                      return;
                    }
                    openWhatsAppForParcel(p, valid10);
                  }}
                >
                  <Ionicons name="logo-whatsapp" size={13} color="#fff" />
                  <Text style={styles.waBtnTxt}>WhatsApp</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.recBtn} onPress={() => onOpenReceipt(p.parcelNo)}>
                  <Ionicons name="qr-code-outline" size={13} color={COLORS.navyPrimary} />
                  <Text style={styles.recBtnTxt}>Receipt</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      <PhonePromptModal
        parcel={phonePromptParcel}
        onClose={() => setPhonePromptParcel(null)}
        onSaved={(updated) => {
          setParcels((prev) =>
            prev.map((row) => (row.parcelNo === updated.parcelNo ? updated : row))
          );
          setPhonePromptParcel(null);
          openWhatsAppForParcel(updated, updated.senderPhone);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  filterCard: {
    ...CARD_BASE,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 },
  dateGroup: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: RADII.md,
    padding: 3,
    gap: 3,
  },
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
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    marginRight: 6,
  },
  chipActive: { backgroundColor: COLORS.navyPrimary, borderColor: COLORS.navyPrimary },
  chipOrangeActive: { backgroundColor: COLORS.orangePrimary, borderColor: COLORS.orangePrimary },
  chipTxt: { fontSize: 11.5, fontWeight: '600', color: COLORS.textSecondary },
  chipTxtActive: { color: COLORS.white },
  statsRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 10 },
  statBox: {
    flex: 1,
    ...CARD_BASE,
    padding: 10,
  },
  statHighlight: { backgroundColor: COLORS.orangeLight, borderColor: COLORS.orangeBorder },
  statLbl: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  statVal: { fontSize: 16, fontWeight: '700', color: COLORS.navyPrimary, marginTop: 2 },
  bulkBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 10,
  },
  selectAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  selectAllTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.navyPrimary },
  bulkPrintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.orangePrimary,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: RADII.sm,
  },
  bulkPrintTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navyPrimary },
  errBox: { backgroundColor: COLORS.dangerBg, borderRadius: RADII.md, padding: 10, marginHorizontal: 16, marginBottom: 8 },
  errTxt: { color: COLORS.dangerText, fontSize: 12.5 },
  rowCard: {
    ...CARD_BASE,
    padding: 14,
    marginHorizontal: 4,
  },
  rowCardChecked: { backgroundColor: COLORS.orangeLight, borderColor: COLORS.orangePrimary },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  checkWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  parcelNo: { fontSize: 13.5, fontWeight: '700', color: COLORS.navyPrimary },
  timeTxt: { fontSize: 11, color: COLORS.textMuted },
  routeTxt: { fontSize: 13, fontWeight: '700', color: COLORS.navyPrimary },
  metaTxt: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.whatsapp,
    paddingHorizontal: 11,
    height: 32,
    borderRadius: RADII.sm,
  },
  waBtnTxt: { color: COLORS.white, fontSize: 11.5, fontWeight: '700' },
  recBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bgMain,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 11,
    height: 32,
    borderRadius: RADII.sm,
  },
  recBtnTxt: { color: COLORS.navyPrimary, fontSize: 11.5, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 30, gap: 6 },
  emptyTxt: { fontSize: 13, color: COLORS.textSecondary },
});
