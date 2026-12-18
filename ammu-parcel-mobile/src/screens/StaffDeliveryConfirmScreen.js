import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  collectPayment,
  confirmParcelDelivery,
  getCollectionReport,
  getDailyDeliveries,
  recordDriverHandover,
} from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, offsetIsoDate, RADII } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';

const FAILURE_REASONS = [
  'Customer Unavailable',
  'Customer Refused',
  'Wrong Address',
  'Other',
];

const PAYMENT_METHODS = ['CASH', 'UPI', 'CARD'];

function shiftDate(iso, delta) {
  const dt = new Date(`${iso}T12:00:00`);
  dt.setDate(dt.getDate() + delta);
  return dt.toISOString().slice(0, 10);
}

export default function StaffDeliveryConfirmScreen({
  onOpenReceipt,
  openDrawer,
  openNotifications,
  unreadCount = 0,
}) {
  const today = offsetIsoDate(0);
  const [selectedDate, setSelectedDate] = useState(today);
  const [subTab, setSubTab] = useState('deliveries'); // 'deliveries' | 'report'
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [daily, setDaily] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Modal state
  const [activeParcel, setActiveParcel] = useState(null);
  const [outcome, setOutcome] = useState('DELIVERED');
  const [collectedAmt, setCollectedAmt] = useState('0');
  const [payMethod, setPayMethod] = useState('CASH');
  const [failReason, setFailReason] = useState('Customer Unavailable');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Additional balance collection for delivered partial/zero
  const [extraAmt, setExtraAmt] = useState('');
  const [extraMethod, setExtraMethod] = useState('CASH');

  // Handover input
  const [handoverAmt, setHandoverAmt] = useState('');
  const [handoverNotes, setHandoverNotes] = useState('');

  const load = useCallback(async () => {
    try {
      const [d, r] = await Promise.all([
        getDailyDeliveries(selectedDate),
        getCollectionReport(selectedDate),
      ]);
      setDaily(d);
      setReport(r);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load daily deliveries.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const visibleParcels = useMemo(() => {
    const list = daily?.parcels || [];
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (statusFilter === 'PENDING') {
        if (p.deliveryStatus === 'DELIVERED' || p.deliveryStatus === 'FAILED' || p.deliveryStatus === 'RETURNED') return false;
      } else if (statusFilter === 'DELIVERED' && p.deliveryStatus !== 'DELIVERED') {
        return false;
      } else if (statusFilter === 'FAILED' && p.deliveryStatus !== 'FAILED') {
        return false;
      }
      if (!q) return true;
      return (
        (p.parcelNo || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.customerPhone || '').toLowerCase().includes(q) ||
        (p.deliveryAddress || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q)
      );
    });
  }, [daily, statusFilter, search]);

  function openConfirm(item) {
    setActiveParcel(item);
    setOutcome('DELIVERED');
    const rem = item.paymentType === 'ACCOUNT' ? 0 : Number(item.outstandingAmount || 0);
    setCollectedAmt(rem > 0 ? String(rem.toFixed(0)) : '0');
    setPayMethod(item.paymentMethod || 'CASH');
    setFailReason('Customer Unavailable');
    setNotes('');
    setExtraAmt(rem > 0 ? String(rem.toFixed(0)) : '');
    setExtraMethod('CASH');
    setError('');
  }

  const remainingExpected = activeParcel ? Number(activeParcel.outstandingAmount || 0) : 0;
  const parsedCollected = Math.max(0, Number(collectedAmt || 0));
  const exceedsExpected = parsedCollected > remainingExpected + 0.001;
  const autoOutstanding = Math.max(0, remainingExpected - parsedCollected);

  function previewCollectionStatus() {
    if (!activeParcel) return 'NOT_COLLECTED';
    const total = Number(activeParcel.expectedAmount || 0);
    const totalPaid = Number(activeParcel.collectedAmount || 0) + parsedCollected;
    if (total > 0 && totalPaid >= total - 0.001) return 'FULLY_COLLECTED';
    if (totalPaid > 0) return 'PARTIALLY_COLLECTED';
    return 'NOT_COLLECTED';
  }

  async function handleConfirmSubmit() {
    if (!activeParcel) return;
    if (outcome === 'DELIVERED' && exceedsExpected) {
      setError(`Collected amount cannot exceed ₹${remainingExpected.toFixed(2)}.`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const effectiveCollected = activeParcel.paymentType === 'ACCOUNT' ? 0 : parsedCollected;
      const payload =
        outcome === 'DELIVERED'
          ? {
              status: 'DELIVERED',
              deliveryDate: selectedDate,
              collectedAmount: effectiveCollected,
              paymentMethod: effectiveCollected > 0 ? payMethod : null,
              notes: notes.trim() || null,
              idempotencyKey: `MOB-DEL-${activeParcel.parcelNo}-${Date.now()}`,
            }
          : {
              status: 'FAILED',
              deliveryDate: selectedDate,
              failureReason: failReason,
              notes: notes.trim() || null,
              idempotencyKey: `MOB-FAIL-${activeParcel.parcelNo}-${Date.now()}`,
            };
      const updated = await confirmParcelDelivery(activeParcel.parcelNo, payload);
      setNotice(
        outcome === 'DELIVERED'
          ? `${updated.parcelNo} confirmed Delivered (${String(updated.collectionStatus).replace(/_/g, ' ')}).`
          : `${updated.parcelNo} marked Failed (${failReason}) and rescheduled.`
      );
      setActiveParcel(null);
      await load();
    } catch (err) {
      setError(err.message || 'Could not confirm delivery.');
    } finally {
      setSaving(false);
    }
  }

  async function handleExtraCollection() {
    if (!activeParcel || !extraAmt || Number(extraAmt) <= 0) return;
    setSaving(true);
    setError('');
    try {
      await collectPayment(activeParcel.parcelNo, {
        amount: Number(extraAmt),
        paymentMode: extraMethod,
        notes: 'Balance collected after delivery',
        idempotencyKey: `MOB-COL-${activeParcel.parcelNo}-${Date.now()}`,
      });
      setNotice(`Collected ₹${Number(extraAmt).toFixed(2)} for ${activeParcel.parcelNo}.`);
      setActiveParcel(null);
      await load();
    } catch (err) {
      setError(err.message || 'Balance collection failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleHandoverSubmit() {
    if (!handoverAmt || Number(handoverAmt) <= 0) {
      setError('Enter handover amount greater than ₹0.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await recordDriverHandover({
        date: selectedDate,
        driverId: report?.driverId || daily?.driverId,
        amountHandover: Number(handoverAmt),
        notes: handoverNotes.trim() || null,
        idempotencyKey: `MOB-HND-${selectedDate}-${Date.now()}`,
      });
      setReport(updated);
      setHandoverAmt('');
      setHandoverNotes('');
      setNotice('Driver handover recorded successfully.');
    } catch (err) {
      setError(err.message || 'Failed to record handover.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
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
        {/* Stitch Navy Rounded Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity style={styles.iconCircle} onPress={openDrawer}>
                <MaterialCommunityIcons name="menu" size={21} color={COLORS.onSecondary} />
              </TouchableOpacity>
              <View>
                <Text style={styles.eyebrow}>DRIVER: {String(daily?.driverName || 'RAVI').toUpperCase()}</Text>
                <Text style={styles.headerTitle}>
                  {selectedDate === today ? "Today's Delivery" : `History: ${selectedDate}`}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.iconCircle} onPress={openNotifications}>
              <MaterialCommunityIcons name="bell-outline" size={20} color={COLORS.onSecondary} />
              {unreadCount > 0 && (
                <View style={styles.notifDot}>
                  <Text style={styles.notifDotTxt}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Date Stepper Bar */}
          <View style={styles.dateBar}>
            <TouchableOpacity style={styles.dateStepBtn} onPress={() => setSelectedDate((d) => shiftDate(d, -1))}>
              <MaterialCommunityIcons name="chevron-left" size={20} color={COLORS.onSurface} />
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.dateText}>{selectedDate}</Text>
              <Text style={{ fontSize: 10.5, color: COLORS.onSurfaceVariant }}>
                {selectedDate === today ? 'Today' : 'Historical Record'}
              </Text>
            </View>
            {selectedDate !== today && (
              <TouchableOpacity style={styles.todayChip} onPress={() => setSelectedDate(today)}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.onPrimary }}>Today</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.dateStepBtn}
              disabled={selectedDate >= today}
              onPress={() => setSelectedDate((d) => (d < today ? shiftDate(d, 1) : d))}
            >
              <MaterialCommunityIcons name="chevron-right" size={20} color={selectedDate >= today ? COLORS.outlineVariant : COLORS.onSurface} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.main}>
          {/* Stitch Segmented Switch: Delivery vs Collection Report */}
          <View style={styles.segWrap}>
            <TouchableOpacity
              style={[styles.segBtn, subTab === 'deliveries' && styles.segBtnActive]}
              onPress={() => setSubTab('deliveries')}
            >
              <Text style={[styles.segTxt, subTab === 'deliveries' && styles.segTxtActive]}>
                Deliveries ({daily?.totalParcels ?? 0})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segBtn, subTab === 'report' && styles.segBtnActive]}
              onPress={() => setSubTab('report')}
            >
              <Text style={[styles.segTxt, subTab === 'report' && styles.segTxtActive]}>
                Collection Report
              </Text>
            </TouchableOpacity>
          </View>

          {daily?.assignmentMessage ? (
            <View style={{ padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.errorContainer }}>
              <Text style={{ color: COLORS.onErrorContainer, fontWeight: '700', fontSize: 12.5 }}>{daily.assignmentMessage}</Text>
            </View>
          ) : null}
          {error ? <Text style={styles.errBox}>{error}</Text> : null}
          {notice ? <Text style={styles.okBox}>{notice}</Text> : null}
          {loading ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 14 }} /> : null}

          {/* 6 Compact Stitch Summary Cards */}
          {daily && (
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Total Parcels</Text>
                <Text style={styles.kpiVal}>{daily.totalParcels}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Delivered</Text>
                <Text style={[styles.kpiVal, { color: COLORS.success }]}>{daily.deliveredCount}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Pending</Text>
                <Text style={[styles.kpiVal, { color: COLORS.warning }]}>{daily.pendingCount}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Failed</Text>
                <Text style={[styles.kpiVal, { color: COLORS.error }]}>{daily.failedCount}</Text>
              </View>
              <View style={styles.kpiCardWide}>
                <Text style={styles.kpiLabel}>Collected</Text>
                <Text style={[styles.kpiVal, { color: COLORS.success }]}>
                  ₹{Number(daily.totalAmountCollected || 0).toFixed(0)}
                </Text>
              </View>
              <View style={[styles.kpiCardWide, { borderColor: COLORS.primary }]}>
                <Text style={styles.kpiLabel}>Outstanding</Text>
                <Text style={[styles.kpiVal, { color: COLORS.primaryText }]}>
                  ₹{Number(daily.outstandingAmount || 0).toFixed(0)}
                </Text>
              </View>
            </View>
          )}

          {subTab === 'deliveries' && (
            <>
              <View style={styles.searchBox}>
                <MaterialCommunityIcons name="magnify" size={18} color={COLORS.onSurfaceVariant} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search parcel ID, customer, phone, address..."
                  value={search}
                  onChangeText={setSearch}
                />
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {['ALL', 'PENDING', 'DELIVERED', 'FAILED'].map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.chip, statusFilter === st && styles.chipActive]}
                    onPress={() => setStatusFilter(st)}
                  >
                    <Text style={[styles.chipTxt, statusFilter === st && styles.chipTxtActive]}>{st}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {visibleParcels.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={{ color: COLORS.onSurfaceVariant }}>No parcels found for {selectedDate}.</Text>
                </View>
              ) : (
                visibleParcels.map((p) => (
                  <View key={p.parcelNo} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.mono}>{p.parcelNo} • {p.area}</Text>
                        <Text style={styles.custName}>{p.customerName}</Text>
                      </View>
                      <StatusBadge value={p.deliveryStatus} />
                    </View>

                    <Text style={styles.addrTxt}>
                      {p.deliveryAddress} {p.customerPhone ? `• ${p.customerPhone}` : ''}
                    </Text>
                    <Text style={styles.amtMeta}>
                      Booked By: {p.bookedBy || '—'} • Assigned: {p.driverName || 'Unassigned'}
                    </Text>
                    {p.failureReason ? (
                      <Text style={{ fontSize: 11.5, color: COLORS.error, fontWeight: '600' }}>
                        Last failure: {p.failureReason}
                      </Text>
                    ) : null}

                    <View style={styles.amtRow}>
                      <Text style={styles.amtMeta}>
                        Exp: ₹{Number(p.expectedAmount || 0).toFixed(0)} • Col: ₹{Number(p.collectedAmount || 0).toFixed(0)} • Bal: ₹{Number(p.outstandingAmount || 0).toFixed(0)}
                      </Text>
                      <StatusBadge value={p.collectionStatus} />
                    </View>

                    <View style={styles.cardActions}>
                      <TouchableOpacity
                        style={[
                          styles.actionBtn,
                          p.deliveryStatus === 'DELIVERED' ? styles.actionSecondary : styles.actionPrimary,
                        ]}
                        onPress={() => openConfirm(p)}
                      >
                        <Text
                          style={[
                            styles.actionBtnTxt,
                            p.deliveryStatus === 'DELIVERED' ? { color: COLORS.onSecondaryContainer } : { color: COLORS.onPrimary },
                          ]}
                        >
                          {p.deliveryStatus === 'DELIVERED' ? 'Details / Collect' : 'Confirm Delivery'}
                        </Text>
                      </TouchableOpacity>
                      {onOpenReceipt && (
                        <TouchableOpacity style={styles.receiptBtn} onPress={() => onOpenReceipt(p.parcelNo)}>
                          <MaterialCommunityIcons name="qrcode" size={16} color={COLORS.secondary} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              )}
            </>
          )}

          {subTab === 'report' && report && (
            <View style={{ gap: 12 }}>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Collection Reconciliation ({report.date})</Text>
                {[
                  ['Expected Collection', report.expectedCollection, COLORS.onSurface],
                  ['Gross Collected', report.grossCollection ?? report.actuallyCollected, COLORS.onSurface],
                  ['Refunds', report.refundAmount ?? 0, COLORS.error],
                  ['Net Collected', report.netCollection ?? report.actuallyCollected, COLORS.success],
                  ['Outstanding Collection', report.outstandingCollection, COLORS.primaryText],
                  ['Cash Collection', report.cashCollection, COLORS.onSurface],
                  ['UPI Collection', report.upiCollection, COLORS.onSurface],
                  ['Card Collection', report.cardCollection, COLORS.onSurface],
                  ['Verified / Pending Handover', report.verifiedHandedOver ?? 0, COLORS.secondary],
                  ['Driver Remaining Balance', report.driverRemainingBalance, COLORS.primaryText],
                ].map(([lbl, val, clr]) => (
                  <View key={lbl} style={styles.reportLine}>
                    <Text style={{ fontSize: 13, color: COLORS.onSurfaceVariant }}>{lbl}</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: clr }}>
                      ₹{Number(val || 0).toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Record Driver Cash Handover</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Handover Amount (₹)"
                  keyboardType="decimal-pad"
                  value={handoverAmt}
                  onChangeText={setHandoverAmt}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Notes (optional)"
                  value={handoverNotes}
                  onChangeText={setHandoverNotes}
                />
                <TouchableOpacity style={styles.submitBtn} onPress={handleHandoverSubmit} disabled={saving}>
                  <Text style={styles.submitTxt}>{saving ? 'Saving...' : 'Save Handover'}</Text>
                </TouchableOpacity>
              </View>

              {(report.handovers || []).map((h) => (
                <View key={h.id} style={styles.card}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.mono}>{h.handoverRef} • {h.status || 'UNVERIFIED'}</Text>
                    <Text style={{ fontWeight: '700', color: COLORS.success }}>₹{Number(h.amountHandover).toFixed(2)}</Text>
                  </View>
                  <Text style={{ fontSize: 12, color: COLORS.onSurfaceVariant }}>
                    By {h.recordedByName} • {formatBookedDateTime(h.handoverTimestamp)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Sheet Delivery Confirmation & History Modal */}
      <Modal visible={Boolean(activeParcel)} transparent animationType="slide" onRequestClose={() => setActiveParcel(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '86%' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={styles.modalTitle}>
                  {activeParcel?.parcelNo} • {activeParcel?.customerName}
                </Text>
                <TouchableOpacity onPress={() => setActiveParcel(null)}>
                  <MaterialCommunityIcons name="close" size={22} color={COLORS.onSurfaceVariant} />
                </TouchableOpacity>
              </View>

              <Text style={{ fontSize: 12.5, color: COLORS.onSurfaceVariant, marginBottom: 10 }}>
                {activeParcel?.area} • {activeParcel?.deliveryAddress} • {activeParcel?.customerPhone || 'No phone'}
              </Text>

              <View style={styles.amtSummaryStrip}>
                <Text style={{ fontSize: 12, fontWeight: '600' }}>Exp: ₹{Number(activeParcel?.expectedAmount || 0).toFixed(0)}</Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.success }}>Paid: ₹{Number(activeParcel?.collectedAmount || 0).toFixed(0)}</Text>
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primaryText }}>Bal: ₹{remainingExpected.toFixed(0)}</Text>
              </View>

              {activeParcel?.deliveryStatus !== 'DELIVERED' ? (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={[styles.outcomeBtn, outcome === 'DELIVERED' && styles.outcomeDelivered]}
                      onPress={() => setOutcome('DELIVERED')}
                    >
                      <Text style={[styles.outcomeTxt, outcome === 'DELIVERED' && { color: COLORS.onPrimary }]}>
                        Delivered Successfully
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.outcomeBtn, outcome === 'FAILED' && styles.outcomeFailed]}
                      onPress={() => setOutcome('FAILED')}
                    >
                      <Text style={[styles.outcomeTxt, outcome === 'FAILED' && { color: '#fff' }]}>
                        Delivery Failed
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {outcome === 'DELIVERED' ? (
                    activeParcel?.paymentType === 'ACCOUNT' ? (
                      <View style={{ backgroundColor: COLORS.secondaryContainer, padding: 10, borderRadius: RADII.md }}>
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: COLORS.onSecondaryContainer }}>
                          ACCOUNT Parcel: Delivery staff cannot collect ACCOUNT payments. Balance remains in Shop Pending.
                        </Text>
                      </View>
                    ) : (
                    <>
                      <Text style={styles.lbl}>Collected Amount (₹) — Max ₹{remainingExpected.toFixed(2)}</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="decimal-pad"
                        value={collectedAmt}
                        onChangeText={setCollectedAmt}
                      />
                      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                        <TouchableOpacity style={styles.quickAmt} onPress={() => setCollectedAmt(String(remainingExpected))}>
                          <Text style={styles.quickAmtTxt}>Full (₹{remainingExpected.toFixed(0)})</Text>
                        </TouchableOpacity>
                        {remainingExpected > 1 && (
                          <TouchableOpacity style={styles.quickAmt} onPress={() => setCollectedAmt(String((remainingExpected / 2).toFixed(0)))}>
                            <Text style={styles.quickAmtTxt}>Half</Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity style={styles.quickAmt} onPress={() => setCollectedAmt('0')}>
                          <Text style={styles.quickAmtTxt}>₹0 (Not Collected)</Text>
                        </TouchableOpacity>
                      </View>
                      {exceedsExpected && (
                        <Text style={{ color: COLORS.error, fontSize: 12, fontWeight: '600' }}>
                          Collected amount cannot exceed ₹{remainingExpected.toFixed(2)}.
                        </Text>
                      )}

                      {parsedCollected > 0 && (
                        <>
                          <Text style={styles.lbl}>Payment Method</Text>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            {PAYMENT_METHODS.map((m) => (
                              <TouchableOpacity
                                key={m}
                                style={[styles.modePill, payMethod === m && styles.modePillActive]}
                                onPress={() => setPayMethod(m)}
                              >
                                <Text style={[styles.modePillTxt, payMethod === m && { color: COLORS.onSecondary }]}>{m}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </>
                      )}

                      <View style={styles.previewRow}>
                        <Text style={{ fontSize: 12.5, fontWeight: '600' }}>
                          Outstanding: ₹{autoOutstanding.toFixed(2)}
                        </Text>
                        <StatusBadge value={previewCollectionStatus()} />
                      </View>
                    </>
                    )
                  ) : (
                    <>
                      <Text style={styles.lbl}>Failure Reason</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {FAILURE_REASONS.map((r) => (
                          <TouchableOpacity
                            key={r}
                            style={[styles.modePill, failReason === r && styles.modePillActive]}
                            onPress={() => setFailReason(r)}
                          >
                            <Text style={[styles.modePillTxt, failReason === r && { color: COLORS.onSecondary }]}>{r}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </>
                  )}

                  <TextInput
                    style={styles.input}
                    placeholder="Optional notes"
                    value={notes}
                    onChangeText={setNotes}
                  />

                  <TouchableOpacity
                    style={[styles.submitBtn, exceedsExpected && outcome === 'DELIVERED' && { opacity: 0.5 }]}
                    disabled={saving || (outcome === 'DELIVERED' && exceedsExpected)}
                    onPress={handleConfirmSubmit}
                  >
                    <Text style={styles.submitTxt}>
                      {saving ? 'Saving...' : outcome === 'DELIVERED' ? 'Confirm Delivery' : 'Save Failed Attempt'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <StatusBadge value={activeParcel.deliveryStatus} />
                    <StatusBadge value={activeParcel.collectionStatus} />
                  </View>
                  {remainingExpected > 0 && (
                    <View style={{ backgroundColor: COLORS.primaryContainer, padding: 12, borderRadius: RADII.md, gap: 8 }}>
                      <Text style={{ fontWeight: '700', fontSize: 13 }}>Collect Remaining ₹{remainingExpected.toFixed(2)}</Text>
                      <TextInput style={styles.input} keyboardType="decimal-pad" value={extraAmt} onChangeText={setExtraAmt} />
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {PAYMENT_METHODS.map((m) => (
                          <TouchableOpacity
                            key={m}
                            style={[styles.modePill, extraMethod === m && styles.modePillActive]}
                            onPress={() => setExtraMethod(m)}
                          >
                            <Text style={[styles.modePillTxt, extraMethod === m && { color: COLORS.onSecondary }]}>{m}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                      <TouchableOpacity style={styles.submitBtn} onPress={handleExtraCollection} disabled={saving}>
                        <Text style={styles.submitTxt}>{saving ? 'Recording...' : 'Collect Balance'}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              {/* Preserved Attempt History */}
              <Text style={[styles.lbl, { marginTop: 14 }]}>
                Attempt History ({(activeParcel?.attempts || []).length})
              </Text>
              {(activeParcel?.attempts || []).length === 0 ? (
                <Text style={{ fontSize: 12, color: COLORS.onSurfaceVariant }}>No attempts logged yet.</Text>
              ) : (
                activeParcel.attempts.map((a) => (
                  <View key={a.id} style={styles.attemptRow}>
                    <Text style={{ fontWeight: '700', fontSize: 12.5 }}>
                      {a.deliveryStatus} • {a.failureReason || a.notes || 'Confirmed'}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: COLORS.onSurfaceVariant }}>
                      Collected: ₹{Number(a.collectedAmount || 0).toFixed(2)} {a.paymentMethod ? `(${a.paymentMethod})` : ''} • {formatBookedDateTime(a.deliveryTimestamp)}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
    borderBottomLeftRadius: RADII.xl,
    borderBottomRightRadius: RADII.xl,
    gap: 12,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 10.5, fontWeight: '700', color: COLORS.primary, letterSpacing: 0.4 },
  headerTitle: { fontSize: 19, fontWeight: '700', color: COLORS.onSecondary },
  notifDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 15,
    height: 15,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDotTxt: { fontSize: 9, fontWeight: '700', color: COLORS.onPrimary },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
  },
  dateStepBtn: { padding: 6, borderRadius: RADII.sm, backgroundColor: COLORS.surfaceVariant },
  dateText: { fontSize: 13.5, fontWeight: '700', color: COLORS.onSurface },
  todayChip: { backgroundColor: COLORS.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADII.sm },
  main: { paddingHorizontal: 16, marginTop: -14, gap: 10 },
  segWrap: { flexDirection: 'row', backgroundColor: COLORS.surfaceVariant, borderRadius: RADII.md, padding: 4, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: RADII.sm, alignItems: 'center' },
  segBtnActive: { backgroundColor: COLORS.secondary },
  segTxt: { fontSize: 12.5, fontWeight: '600', color: COLORS.onSurfaceVariant },
  segTxtActive: { color: COLORS.onSecondary },
  errBox: { backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer, padding: 10, borderRadius: RADII.md, fontSize: 12.5 },
  okBox: { backgroundColor: COLORS.successContainer, color: COLORS.onSuccessContainer, padding: 10, borderRadius: RADII.md, fontSize: 12.5 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: {
    width: '23%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 10,
  },
  kpiCardWide: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 10,
  },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: COLORS.onSurfaceVariant },
  kpiVal: { fontSize: 17, fontWeight: '700', color: COLORS.onSurface, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 10,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.onSurface },
  chip: { backgroundColor: COLORS.secondaryContainer, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.full },
  chipActive: { backgroundColor: COLORS.secondary },
  chipTxt: { fontSize: 11.5, fontWeight: '600', color: COLORS.onSecondaryContainer },
  chipTxtActive: { color: COLORS.onSecondary },
  emptyCard: { backgroundColor: COLORS.surface, padding: 24, borderRadius: RADII.lg, alignItems: 'center', borderWidth: 1, borderColor: COLORS.outlineVariant },
  card: { backgroundColor: COLORS.surface, borderRadius: RADII.lg, borderWidth: 1, borderColor: COLORS.outlineVariant, padding: 14, gap: 8 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  mono: { fontFamily: 'monospace', fontSize: 12.5, fontWeight: '700', color: COLORS.primaryText },
  custName: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  addrTxt: { fontSize: 12.5, color: COLORS.onSurfaceVariant },
  amtRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: COLORS.outlineVariant, paddingTop: 8 },
  amtMeta: { fontSize: 12, fontWeight: '600', color: COLORS.onSurface, flex: 1 },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  actionBtn: { flex: 1, paddingVertical: 9, borderRadius: RADII.sm, alignItems: 'center' },
  actionPrimary: { backgroundColor: COLORS.primary },
  actionSecondary: { backgroundColor: COLORS.secondaryContainer },
  actionBtnTxt: { fontSize: 13, fontWeight: '700' },
  receiptBtn: { width: 40, borderRadius: RADII.sm, backgroundColor: COLORS.surfaceVariant, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  reportLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.outlineVariant },
  input: { borderWidth: 1, borderColor: COLORS.outlineVariant, borderRadius: RADII.md, paddingHorizontal: 12, height: 42, color: COLORS.onSurface, backgroundColor: COLORS.surface },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: RADII.md, paddingVertical: 12, alignItems: 'center' },
  submitTxt: { fontSize: 14, fontWeight: '700', color: COLORS.onPrimary },
  modalWrap: { flex: 1, backgroundColor: 'rgba(23,37,84,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: RADII.xl, borderTopRightRadius: RADII.xl, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  amtSummaryStrip: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.background, padding: 10, borderRadius: RADII.md, marginBottom: 12 },
  outcomeBtn: { flex: 1, paddingVertical: 10, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.outlineVariant, alignItems: 'center' },
  outcomeDelivered: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  outcomeFailed: { backgroundColor: COLORS.error, borderColor: COLORS.error },
  outcomeTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.onSurface },
  lbl: { fontSize: 12, fontWeight: '700', color: COLORS.onSurface },
  quickAmt: { backgroundColor: COLORS.secondaryContainer, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.sm },
  quickAmtTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.onSecondaryContainer },
  modePill: { flex: 1, paddingVertical: 8, borderRadius: RADII.sm, backgroundColor: COLORS.surfaceVariant, alignItems: 'center', paddingHorizontal: 10 },
  modePillActive: { backgroundColor: COLORS.secondary },
  modePillTxt: { fontSize: 12, fontWeight: '700', color: COLORS.onSurfaceVariant },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.background, padding: 10, borderRadius: RADII.sm },
  attemptRow: { padding: 8, borderRadius: RADII.sm, borderWidth: 1, borderColor: COLORS.outlineVariant, marginTop: 6 },
});
