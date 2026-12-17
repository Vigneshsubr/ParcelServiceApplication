import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  assignDeliveryBoy,
  cancelParcel,
  listParcels,
  listStaff,
  updateParcelStatus,
} from '../api/parcelApi';
import { TruckLoader } from '../components/CourierTruckBadge';
import StatusBadge from '../components/StatusBadge';
import { AREA_OPTIONS, CARD_BASE, COLORS, RADII, STAFF_OPTIONS } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'BOOKED', label: 'Booked' },
  { id: 'PICKED_UP', label: 'Picked' },
  { id: 'IN_TRANSIT', label: 'Transit' },
  { id: 'OUT', label: 'Out' },
  { id: 'DELIVERED', label: 'Delivered' },
  { id: 'RETURNED', label: 'Returned' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

export default function DeliveriesScreen({ user, onOpenReceipt, onTrackCode, onNavigate }) {
  const isStaff = String(user?.role || '').toUpperCase() === 'STAFF';
  const isAdmin = String(user?.role || '').toUpperCase() === 'ADMIN';
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('');
  const [status, setStatus] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [assignedToMe, setAssignedToMe] = useState(isStaff);
  const [staffNames, setStaffNames] = useState(STAFF_OPTIONS);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [staffModalParcel, setStaffModalParcel] = useState(null);
  const [topayParcel, setTopayParcel] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    listStaff(false)
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setStaffNames(Array.from(new Set([...rows.map((r) => r.name), ...STAFF_OPTIONS])));
        }
      })
      .catch(() => {});
  }, []);

  const loadDeliveries = useCallback(() => {
    setLoading(true);
    listParcels({ area, assignedToMe })
      .then((rows) => {
        setParcels(rows);
        setError('');
      })
      .catch((err) => setError(err.message || 'Failed to load deliveries.'))
      .finally(() => setLoading(false));
  }, [area, assignedToMe]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const counts = useMemo(() => {
    const map = {
      '': parcels.length,
      BOOKED: 0,
      PICKED_UP: 0,
      IN_TRANSIT: 0,
      OUT: 0,
      DELIVERED: 0,
      RETURNED: 0,
      CANCELLED: 0,
    };
    parcels.forEach((p) => {
      if (map[p.status] !== undefined) map[p.status] += 1;
    });
    return map;
  }, [parcels]);

  const visibleParcels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parcels.filter((p) => {
      if (status && p.status !== status) return false;
      if (paymentFilter !== 'ALL' && p.paymentType !== paymentFilter) return false;
      if (!q) return true;
      return (
        p.parcelNo.toLowerCase().includes(q) ||
        (p.shopName || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q) ||
        (p.deliveryBoy || '').toLowerCase().includes(q)
      );
    });
  }, [parcels, search, status, paymentFilter]);

  async function handleAssignStaff(parcelNo, staff) {
    setStaffModalParcel(null);
    setBusyId(parcelNo);
    setError('');
    setNotice('');
    try {
      const updated = await assignDeliveryBoy(parcelNo, staff);
      setParcels((prev) => prev.map((p) => (p.parcelNo === parcelNo ? updated : p)));
      setNotice(`Assigned ${staff} to ${parcelNo}.`);
    } catch (err) {
      setError(err.message || 'Failed to assign staff.');
    } finally {
      setBusyId('');
    }
  }

  async function handleMarkOut(parcel) {
    if (!parcel.deliveryBoy) {
      setError(`Assign a delivery staff to ${parcel.parcelNo} before marking Out.`);
      return;
    }
    setBusyId(parcel.parcelNo);
    setError('');
    setNotice('');
    try {
      const updated = await updateParcelStatus(parcel.parcelNo, 'OUT');
      setParcels((prev) => prev.map((p) => (p.parcelNo === parcel.parcelNo ? updated : p)));
      setNotice(`${parcel.parcelNo} is now OUT for delivery.`);
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setBusyId('');
    }
  }

  async function handleMarkDelivered(parcel, paymentMode = null) {
    if (parcel.paymentType === 'TOPAY' && !parcel.paymentMode && !paymentMode) {
      setTopayParcel(parcel);
      return;
    }
    setBusyId(parcel.parcelNo);
    setError('');
    setNotice('');
    try {
      const updated = await updateParcelStatus(parcel.parcelNo, 'DELIVERED', paymentMode);
      setParcels((prev) => prev.map((p) => (p.parcelNo === parcel.parcelNo ? updated : p)));
      setTopayParcel(null);
      setNotice(`${parcel.parcelNo} marked DELIVERED.`);
    } catch (err) {
      setError(err.message || 'Failed to mark delivered.');
    } finally {
      setBusyId('');
    }
  }

  async function handleStepTransition(parcel, nextStatus) {
    setBusyId(parcel.parcelNo);
    setError('');
    setNotice('');
    try {
      const updated = await updateParcelStatus(parcel.parcelNo, nextStatus);
      setParcels((prev) => prev.map((p) => (p.parcelNo === parcel.parcelNo ? updated : p)));
      setNotice(`${parcel.parcelNo} moved to ${nextStatus.replace(/_/g, ' ')}.`);
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setBusyId('');
    }
  }

  async function confirmCancelParcel() {
    if (!cancelTarget || !cancelReason.trim()) {
      setError('Cancellation reason is required.');
      return;
    }
    const targetNo = cancelTarget.parcelNo;
    setCancelTarget(null);
    setBusyId(targetNo);
    setError('');
    try {
      const updated = await cancelParcel(targetNo, cancelReason.trim());
      setParcels((prev) => prev.map((p) => (p.parcelNo === targetNo ? updated : p)));
      setCancelReason('');
      setNotice(`${targetNo} cancelled.`);
    } catch (err) {
      setError(err.message || 'Cancellation failed.');
    } finally {
      setBusyId('');
    }
  }

  async function handleMarkReturned(parcel) {
    setBusyId(parcel.parcelNo);
    setError('');
    setNotice('');
    try {
      const updated = await updateParcelStatus(parcel.parcelNo, 'RETURNED');
      setParcels((prev) => prev.map((p) => (p.parcelNo === parcel.parcelNo ? updated : p)));
      setNotice(`${parcel.parcelNo} marked RETURNED.`);
    } catch (err) {
      setError(err.message || 'Failed to mark returned.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Filter Card */}
      <View style={styles.filterCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {STATUS_TABS.map((t) => {
            const active = status === t.id;
            return (
              <TouchableOpacity
                key={t.id || 'all'}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setStatus(t.id)}
              >
                <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>
                  {t.label} ({counts[t.id] || 0})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={14} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search parcel, shop, or rider..."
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
          <TouchableOpacity
            style={[styles.miniChip, area === '' && styles.miniChipActive]}
            onPress={() => setArea('')}
          >
            <Text style={[styles.miniChipTxt, area === '' && styles.miniChipTxtActive]}>All Areas</Text>
          </TouchableOpacity>
          {AREA_OPTIONS.map((a) => (
            <TouchableOpacity
              key={a}
              style={[styles.miniChip, area === a && styles.miniChipActive]}
              onPress={() => setArea((cur) => (cur === a ? '' : a))}
            >
              <Text style={[styles.miniChipTxt, area === a && styles.miniChipTxtActive]}>{a}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
          {isStaff && (
            <TouchableOpacity
              style={[styles.miniChip, assignedToMe && styles.miniChipActive]}
              onPress={() => setAssignedToMe((v) => !v)}
            >
              <Text style={[styles.miniChipTxt, assignedToMe && styles.miniChipTxtActive]}>
                {assignedToMe ? '✓ My Assigned' : 'My Assigned'}
              </Text>
            </TouchableOpacity>
          )}
          {['ALL', 'PAID', 'TOPAY', 'ACCOUNT'].map((pt) => (
            <TouchableOpacity
              key={pt}
              style={[styles.miniChip, paymentFilter === pt && styles.miniChipOrange]}
              onPress={() => setPaymentFilter(pt)}
            >
              <Text style={[styles.miniChipTxt, paymentFilter === pt && styles.miniChipTxtActive]}>
                {pt === 'ALL' ? 'All Pay' : pt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {error ? (
        <View style={styles.errBox}>
          <Text style={styles.errTxt}>{error}</Text>
          <TouchableOpacity onPress={() => setError('')}>
            <Ionicons name="close" size={16} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      ) : null}

      {notice ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeTxt}>{notice}</Text>
          <TouchableOpacity onPress={() => setNotice('')}>
            <Ionicons name="close" size={15} color={COLORS.success} />
          </TouchableOpacity>
        </View>
      ) : null}

      {loading && parcels.length === 0 ? <TruckLoader label="Loading deliveries..." /> : null}

      <FlatList
        data={visibleParcels}
        keyExtractor={(item) => item.parcelNo}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadDeliveries} colors={[COLORS.orangePrimary]} />
        }
        renderItem={({ item: p }) => {
          const isTerminal =
            p.status === 'DELIVERED' || p.status === 'RETURNED' || p.status === 'CANCELLED';
          const isBusy = busyId === p.parcelNo;
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <TouchableOpacity
                  onPress={() => {
                    if (onTrackCode && onNavigate) {
                      onTrackCode(p.trackingNumber || p.parcelNo);
                      onNavigate('track');
                    } else {
                      onOpenReceipt(p.parcelNo);
                    }
                  }}
                >
                  <Text style={styles.parcelNo}>{p.parcelNo}</Text>
                </TouchableOpacity>
                <Text style={styles.dateTxt}>{formatBookedDateTime(p.bookedDate)}</Text>
                <StatusBadge value={p.status} />
              </View>

              <Text style={styles.routeTxt}>
                {p.shopName} → {p.area}
              </Text>
              <Text style={styles.metaTxt}>
                {p.receiverAddr} • <Text style={{ fontWeight: '800', color: COLORS.navyPrimary }}>₹{Number(p.amount).toFixed(2)}</Text> •{' '}
                {p.paymentType}
                {p.paymentMode ? ` (${p.paymentMode})` : ''}
              </Text>

              <View style={styles.cardFoot}>
                {isTerminal ? (
                  <Text style={styles.staffFinal}>Staff: {p.deliveryBoy || '—'}</Text>
                ) : (
                  <TouchableOpacity
                    style={styles.staffBtn}
                    disabled={isBusy}
                    onPress={() => setStaffModalParcel(p)}
                  >
                    <Ionicons name="person-outline" size={13} color={COLORS.navyPrimary} />
                    <Text style={styles.staffBtnTxt}>{p.deliveryBoy || 'Assign staff...'}</Text>
                    <Ionicons name="chevron-down" size={12} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                )}

                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {p.status === 'BOOKED' ? (
                    <>
                      <TouchableOpacity
                        style={styles.recBtn}
                        disabled={isBusy}
                        onPress={() => handleStepTransition(p, 'PICKED_UP')}
                      >
                        <Text style={styles.recBtnTxt}>Pick Up</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.outBtn}
                        disabled={isBusy}
                        onPress={() => handleMarkOut(p)}
                      >
                        <Text style={styles.outBtnTxt}>{isBusy ? '...' : 'Out'}</Text>
                      </TouchableOpacity>
                      {isAdmin && (
                        <TouchableOpacity
                          style={styles.retBtn}
                          disabled={isBusy}
                          onPress={() => {
                            setCancelReason('');
                            setCancelTarget(p);
                          }}
                        >
                          <Text style={styles.actBtnTxt}>Cancel</Text>
                        </TouchableOpacity>
                      )}
                    </>
                  ) : p.status === 'PICKED_UP' || p.status === 'IN_TRANSIT' ? (
                    <>
                      {p.status === 'PICKED_UP' && (
                        <TouchableOpacity
                          style={styles.recBtn}
                          disabled={isBusy}
                          onPress={() => handleStepTransition(p, 'IN_TRANSIT')}
                        >
                          <Text style={styles.recBtnTxt}>Transit</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.outBtn}
                        disabled={isBusy}
                        onPress={() => handleMarkOut(p)}
                      >
                        <Text style={styles.outBtnTxt}>{isBusy ? '...' : 'Out'}</Text>
                      </TouchableOpacity>
                    </>
                  ) : p.status === 'OUT' ? (
                    <>
                      <TouchableOpacity
                        style={styles.delBtn}
                        disabled={isBusy}
                        onPress={() => handleMarkDelivered(p)}
                      >
                        <Text style={styles.actBtnTxt}>{isBusy ? '...' : 'Delivered'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.retBtn}
                        disabled={isBusy}
                        onPress={() => handleMarkReturned(p)}
                      >
                        <Text style={styles.actBtnTxt}>Returned</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <TouchableOpacity style={styles.recBtn} onPress={() => onOpenReceipt(p.parcelNo)}>
                      <Text style={styles.recBtnTxt}>Receipt</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Staff Picker Modal */}
      <Modal
        visible={Boolean(staffModalParcel)}
        transparent
        animationType="fade"
        onRequestClose={() => setStaffModalParcel(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Assign Staff ({staffModalParcel?.parcelNo})
            </Text>
            {staffNames.map((name) => (
              <TouchableOpacity
                key={name}
                style={styles.staffPickRow}
                onPress={() => handleAssignStaff(staffModalParcel.parcelNo, name)}
              >
                <Ionicons name="person-circle-outline" size={18} color={COLORS.orangePrimary} />
                <Text style={styles.staffPickName}>{name}</Text>
                {staffModalParcel?.deliveryBoy === name ? (
                  <Ionicons name="checkmark" size={17} color={COLORS.success} />
                ) : null}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setStaffModalParcel(null)}>
              <Text style={styles.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* TOPAY Cash / UPI Modal */}
      <Modal
        visible={Boolean(topayParcel)}
        transparent
        animationType="fade"
        onRequestClose={() => setTopayParcel(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Collect TOPAY ({topayParcel?.parcelNo})</Text>
            <Text style={styles.modalSub}>
              How was ₹{Number(topayParcel?.amount || 0).toFixed(2)} collected in {topayParcel?.area}?
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.payModeBtn, { backgroundColor: COLORS.orangePrimary }]}
                onPress={() => handleMarkDelivered(topayParcel, 'CASH')}
              >
                <Text style={styles.outBtnTxt}>CASH</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.payModeBtn, { backgroundColor: COLORS.navyPrimary }]}
                onPress={() => handleMarkDelivered(topayParcel, 'UPI')}
              >
                <Text style={styles.actBtnTxt}>UPI</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setTopayParcel(null)}>
              <Text style={styles.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Admin Cancel Reason Modal */}
      <Modal
        visible={Boolean(cancelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel Parcel ({cancelTarget?.parcelNo})</Text>
            <Text style={styles.modalSub}>Provide a cancellation reason for audit records:</Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: COLORS.outlineVariant,
                borderRadius: 10,
                padding: 10,
                marginBottom: 12,
                color: COLORS.onSurface,
              }}
              placeholder="e.g., Customer requested cancellation"
              value={cancelReason}
              onChangeText={setCancelReason}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setCancelTarget(null)}>
                <Text style={styles.cancelTxt}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.payModeBtn, { backgroundColor: COLORS.error }]}
                onPress={confirmCancelParcel}
              >
                <Text style={styles.actBtnTxt}>Confirm Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    marginRight: 6,
  },
  chipActive: { backgroundColor: COLORS.navyPrimary, borderColor: COLORS.navyPrimary },
  chipTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.textSecondary },
  chipTxtActive: { color: COLORS.white },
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
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    marginRight: 6,
  },
  miniChipActive: { backgroundColor: COLORS.navyPrimary, borderColor: COLORS.navyPrimary },
  miniChipOrange: { backgroundColor: COLORS.orangePrimary, borderColor: COLORS.orangePrimary },
  miniChipTxt: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  miniChipTxtActive: { color: COLORS.white },
  errBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADII.md,
    padding: 10,
    marginHorizontal: 16,
    marginTop: 10,
  },
  errTxt: { flex: 1, color: COLORS.dangerText, fontSize: 12.5, fontWeight: '600' },
  noticeBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.successBg,
    borderRadius: RADII.md,
    padding: 10,
    marginHorizontal: 16,
    marginTop: 10,
  },
  noticeTxt: { flex: 1, color: COLORS.successText, fontSize: 12.5, fontWeight: '600' },
  card: {
    ...CARD_BASE,
    padding: 14,
    marginHorizontal: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  parcelNo: { fontSize: 13.5, fontWeight: '700', color: COLORS.orangeHover },
  dateTxt: { fontSize: 11, color: COLORS.textMuted },
  routeTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.navyPrimary },
  metaTxt: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  cardFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  staffFinal: { fontSize: 12, fontWeight: '700', color: COLORS.navyPrimary },
  staffBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
  },
  staffBtnTxt: { fontSize: 12, fontWeight: '600', color: COLORS.navyPrimary },
  outBtn: { backgroundColor: COLORS.orangePrimary, height: 34, paddingHorizontal: 14, borderRadius: RADII.sm, justifyContent: 'center' },
  outBtnTxt: { color: COLORS.navyPrimary, fontSize: 12, fontWeight: '700' },
  delBtn: { backgroundColor: COLORS.success, height: 34, paddingHorizontal: 12, borderRadius: RADII.sm, justifyContent: 'center' },
  retBtn: { backgroundColor: COLORS.danger, height: 34, paddingHorizontal: 12, borderRadius: RADII.sm, justifyContent: 'center' },
  recBtn: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    justifyContent: 'center',
  },
  recBtnTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navyPrimary },
  actBtnTxt: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(23, 43, 77, 0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: COLORS.bgCard, borderRadius: RADII.lg, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.navyPrimary, marginBottom: 8 },
  modalSub: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 14 },
  staffPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  staffPickName: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.navyPrimary },
  payModeBtn: { flex: 1, height: 44, borderRadius: RADII.md, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: {
    marginTop: 12,
    height: 38,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelTxt: { fontSize: 13, fontWeight: '600', color: COLORS.navyPrimary },
});
