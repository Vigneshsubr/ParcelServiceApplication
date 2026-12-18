import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  approveParcelReturn,
  listFailedAndReturns,
  rejectParcelReturn,
  requestParcelReturn,
  rescheduleParcel,
  updateReturnProgress,
} from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, offsetIsoDate, RADII } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';

const TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'FAILED', label: 'Failed' },
  { id: 'BOOKED', label: 'Rescheduled' },
  { id: 'RETURN_REQUESTED', label: 'Requested' },
  { id: 'RETURN_APPROVED', label: 'Approved' },
  { id: 'RETURN_IN_TRANSIT', label: 'In Transit' },
  { id: 'RETURN_REJECTED', label: 'Rejected' },
  { id: 'RETURNED_TO_SENDER', label: 'Returned' },
];

export default function FailedReturnsScreen({ user, onOpenReceipt }) {
  const isAdmin = String(user?.role || '').toUpperCase() === 'ADMIN';
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modal, setModal] = useState(null); // { type: 'request'|'approve'|'reject'|'reschedule', parcel }
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [nextDate, setNextDate] = useState(() => offsetIsoDate(1));
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await listFailedAndReturns(statusFilter === 'ALL' ? '' : statusFilter);
      setItems(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load returns.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function handleModalConfirm() {
    if (!modal?.parcel) return;
    const pNo = modal.parcel.parcelNo;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (modal.type === 'request') {
        await requestParcelReturn(pNo, { reason: reason.trim(), notes: notes.trim() || null });
        setNotice(`Return requested for ${pNo}.`);
      } else if (modal.type === 'approve') {
        await approveParcelReturn(pNo, { notes: notes.trim() || null });
        setNotice(`Return approved for ${pNo} (no auto-refund).`);
      } else if (modal.type === 'reject') {
        await rejectParcelReturn(pNo, { reason: reason.trim(), notes: notes.trim() || null });
        setNotice(`Return rejected for ${pNo}.`);
      } else if (modal.type === 'reschedule') {
        await rescheduleParcel(pNo, { rescheduleDate: nextDate, remarks: notes.trim() || null });
        setNotice(`Rescheduled ${pNo} to ${nextDate}.`);
      }
      setModal(null);
      setReason('');
      setNotes('');
      await load();
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleProgress(parcelNo, nextStatus) {
    setError('');
    setNotice('');
    try {
      await updateReturnProgress(parcelNo, { status: nextStatus });
      setNotice(`${parcelNo} updated to ${nextStatus.replace(/_/g, ' ')}.`);
      await load();
    } catch (err) {
      setError(err.message || 'Progress update failed.');
    }
  }

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            colors={[COLORS.primary]}
          />
        }
      >
        <Text style={styles.title}>Failed & Return Parcels</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {TABS.map((t) => {
            const active = statusFilter === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setStatusFilter(t.id)}
              >
                <Text style={[styles.chipTxt, active && { color: COLORS.onSecondary }]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {error ? <Text style={styles.errBox}>{error}</Text> : null}
        {notice ? <Text style={styles.okBox}>{notice}</Text> : null}
        {loading ? <ActivityIndicator color={COLORS.primary} /> : null}

        {items.length === 0 && !loading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.meta}>No failed or return parcels match this filter.</Text>
          </View>
        ) : (
          items.map(({ parcel, returnHistory }) => {
            const latestReq = (returnHistory || [])[0];
            return (
              <View key={parcel.parcelNo} style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <TouchableOpacity onPress={() => onOpenReceipt?.(parcel.parcelNo)}>
                    <Text style={styles.mono}>{parcel.parcelNo} • {parcel.shopName}</Text>
                  </TouchableOpacity>
                  <StatusBadge value={parcel.status} />
                </View>

                <Text style={styles.meta}>
                  Area: {parcel.area} • ₹{Number(parcel.amount || 0).toFixed(0)} ({parcel.paymentType})
                </Text>
                <Text style={styles.meta}>
                  Booked By: {parcel.bookedBy || parcel.broughtBy || '—'} • Assigned: {parcel.assignedStaff || parcel.deliveryBoy || 'Unassigned'}
                </Text>

                {parcel.failureReason ? (
                  <Text style={styles.failTxt}>Failure: {parcel.failureReason}</Text>
                ) : null}
                {parcel.returnReason ? (
                  <Text style={styles.meta}>Return Reason: {parcel.returnReason}</Text>
                ) : null}
                {parcel.rescheduleCount > 0 ? (
                  <Text style={{ fontSize: 12, color: COLORS.secondary, fontWeight: '600' }}>
                    Rescheduled {parcel.rescheduleCount}x (Target: {parcel.scheduledDeliveryDate})
                  </Text>
                ) : null}
                {(parcel.status === 'RETURN_REJECTED' || parcel.returnRejectionReason) ? (
                  <View style={styles.rejectBox}>
                    <Text style={styles.rejectTxt}>
                      Rejected by {parcel.returnReviewedBy || 'Admin'}: {parcel.returnRejectionReason || latestReq?.rejectionReason}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.actionsRow}>
                  {(parcel.status === 'FAILED' || parcel.status === 'RETURN_REJECTED') && (
                    <>
                      <TouchableOpacity
                        style={styles.outlineBtn}
                        onPress={() => {
                          setReason(parcel.failureReason || '');
                          setNotes('');
                          setModal({ type: 'request', parcel });
                        }}
                      >
                        <Text style={styles.outlineTxt}>Request Return</Text>
                      </TouchableOpacity>
                      {isAdmin && (
                        <TouchableOpacity
                          style={styles.navyBtn}
                          onPress={() => {
                            setNextDate(offsetIsoDate(1));
                            setNotes('');
                            setModal({ type: 'reschedule', parcel });
                          }}
                        >
                          <Text style={styles.whiteTxt}>Reschedule</Text>
                        </TouchableOpacity>
                      )}
                      {isAdmin && parcel.status === 'FAILED' && (
                        <TouchableOpacity
                          style={styles.orangeBtn}
                          onPress={() => {
                            setNotes('');
                            setModal({ type: 'approve', parcel });
                          }}
                        >
                          <Text style={styles.darkTxt}>Approve Return</Text>
                        </TouchableOpacity>
                      )}
                    </>
                  )}

                  {isAdmin && parcel.status === 'RETURN_REQUESTED' && (
                    <>
                      <TouchableOpacity
                        style={styles.orangeBtn}
                        onPress={() => {
                          setNotes('');
                          setModal({ type: 'approve', parcel });
                        }}
                      >
                        <Text style={styles.darkTxt}>Approve Return</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.redBtn}
                        onPress={() => {
                          setReason('');
                          setNotes('');
                          setModal({ type: 'reject', parcel });
                        }}
                      >
                        <Text style={styles.whiteTxt}>Reject Return</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {parcel.status === 'RETURN_APPROVED' && (
                    <TouchableOpacity
                      style={styles.orangeBtn}
                      onPress={() => handleProgress(parcel.parcelNo, 'RETURN_IN_TRANSIT')}
                    >
                      <Text style={styles.darkTxt}>Start Return Transit</Text>
                    </TouchableOpacity>
                  )}

                  {parcel.status === 'RETURN_IN_TRANSIT' && (
                    <TouchableOpacity
                      style={styles.navyBtn}
                      onPress={() => handleProgress(parcel.parcelNo, 'RETURNED_TO_SENDER')}
                    >
                      <Text style={styles.whiteTxt}>Returned to Sender</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <Text style={styles.timeTxt}>Updated: {formatBookedDateTime(parcel.updatedAt || parcel.bookedDate)}</Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={Boolean(modal)} transparent animationType="slide" onRequestClose={() => setModal(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {modal?.type === 'request' && `Request Return (${modal.parcel.parcelNo})`}
              {modal?.type === 'approve' && `Approve Return (${modal.parcel.parcelNo})`}
              {modal?.type === 'reject' && `Reject Return (${modal.parcel.parcelNo})`}
              {modal?.type === 'reschedule' && `Reschedule (${modal.parcel.parcelNo})`}
            </Text>

            {(modal?.type === 'request' || modal?.type === 'reject') && (
              <TextInput
                style={styles.input}
                placeholder={modal.type === 'reject' ? 'Rejection Reason *' : 'Return Reason *'}
                value={reason}
                onChangeText={setReason}
              />
            )}

            {modal?.type === 'reschedule' && (
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                value={nextDate}
                onChangeText={setNextDate}
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Optional notes"
              value={notes}
              onChangeText={setNotes}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setModal(null)}>
                <Text style={styles.outlineTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.orangeBtn} onPress={handleModalConfirm} disabled={saving}>
                <Text style={styles.darkTxt}>{saving ? 'Saving...' : 'Confirm'}</Text>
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
  content: { padding: 16, gap: 10, paddingBottom: 30 },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.secondary },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.secondary, borderColor: COLORS.secondary },
  chipTxt: { fontSize: 12, fontWeight: '600', color: COLORS.onSurface },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    gap: 6,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 24,
    alignItems: 'center',
  },
  mono: { fontSize: 13.5, fontWeight: '800', color: COLORS.secondary },
  meta: { fontSize: 12, color: COLORS.onSurfaceVariant },
  failTxt: { fontSize: 12, fontWeight: '700', color: COLORS.error },
  rejectBox: { padding: 8, borderRadius: RADII.sm, backgroundColor: COLORS.errorContainer },
  rejectTxt: { fontSize: 12, fontWeight: '700', color: COLORS.onErrorContainer },
  actionsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  orangeBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.sm, backgroundColor: COLORS.primary },
  navyBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.sm, backgroundColor: COLORS.secondary },
  redBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.sm, backgroundColor: COLORS.error },
  outlineBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.sm, borderWidth: 1, borderColor: COLORS.outlineVariant },
  darkTxt: { fontSize: 12, fontWeight: '700', color: COLORS.onPrimary },
  whiteTxt: { fontSize: 12, fontWeight: '700', color: COLORS.onSecondary },
  outlineTxt: { fontSize: 12, fontWeight: '600', color: COLORS.secondary },
  timeTxt: { fontSize: 11, color: COLORS.outline },
  errBox: { padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer },
  okBox: { padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.successContainer, color: COLORS.onSuccessContainer },
  modalWrap: { flex: 1, backgroundColor: 'rgba(23,37,84,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: RADII.xl, borderTopRightRadius: RADII.xl, padding: 18, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.secondary },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    color: COLORS.onSurface,
  },
});
