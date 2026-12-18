import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getDashboardReport, listParcels } from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';

export default function DashboardScreen({
  user,
  onNavigate,
  onOpenReceipt,
  openDrawer,
  openNotifications,
  unreadCount = 0,
}) {
  const [range, setRange] = useState('30d');
  const [report, setReport] = useState(null);
  const [recentParcels, setRecentParcels] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const today = new Date();
    const to = today.toISOString().slice(0, 10);
    const fromDt = new Date(today);
    if (range === '7d') fromDt.setDate(fromDt.getDate() - 6);
    if (range === '30d') fromDt.setDate(fromDt.getDate() - 29);
    const from =
      range === 'today'
        ? to
        : range === 'month'
          ? `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
          : fromDt.toISOString().slice(0, 10);

    try {
      const [dash, parcels] = await Promise.all([getDashboardReport(from, to), listParcels()]);
      setReport(dash);
      setRecentParcels(Array.isArray(parcels) ? parcels.slice(0, 4) : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load admin dashboard.');
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  const statusMap = {};
  (report?.statusSplit || []).forEach((s) => {
    statusMap[s.status] = Number(s.count || 0);
  });
  const totalInStatus = Math.max(
    1,
    Object.values(statusMap).reduce((sum, n) => sum + n, 0)
  );
  const deliveredVal = statusMap.DELIVERED || 0;
  const transitVal = (statusMap.PICKED_UP || 0) + (statusMap.IN_TRANSIT || 0) + (statusMap.OUT || 0);
  const pendingVal = statusMap.BOOKED || 0;

  const areas = (report?.areaWiseParcels || []).slice(0, 4);
  const maxAreaCount = Math.max(1, ...areas.map((a) => Number(a.count || 0)));

  return (
    <ScrollView
      style={styles.root}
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
      {/* Stitch Admin Top App Bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.circleBtn} onPress={openDrawer}>
            <MaterialCommunityIcons name="menu" size={22} color={COLORS.onSecondary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.eyebrow}>ADMIN CONSOLE</Text>
            <Text style={styles.headerTitle}>Dashboard</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity style={styles.circleBtn} onPress={openNotifications}>
            <MaterialCommunityIcons name="bell-outline" size={20} color={COLORS.onSecondary} />
            {unreadCount > 0 && (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.avatarRing}>
            <Text style={styles.avatarText}>{(user?.fullName || 'AD').slice(0, 2).toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <View style={styles.main}>
        {/* Date Range Pills */}
        <View style={styles.rangeRow}>
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7D' },
            { id: '30d', label: '30D' },
            { id: 'month', label: 'Month' },
          ].map((opt) => {
            const active = range === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[styles.rangePill, active && styles.rangePillActive]}
                onPress={() => setRange(opt.id)}
              >
                <Text style={[styles.rangeText, active && styles.rangeTextActive]}>{opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {error ? <Text style={styles.errorBox}>{error}</Text> : null}

        {/* Reconciled Stitch Admin KPIs Grid */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Bookings (Today / Range)</Text>
            <Text style={styles.kpiValue}>{report?.todaysBookings ?? 0} / {report?.totalBookingsInRange ?? 0}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Net Revenue (Gross - Ref)</Text>
            <Text style={[styles.kpiValue, { color: COLORS.onSuccessContainer }]}>
              ₹{Number(report?.netCollection ?? report?.collectedTotal ?? 0).toFixed(0)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Cash / UPI / Card</Text>
            <Text style={[styles.kpiValue, { fontSize: 14 }]}>
              ₹{Number(report?.cashTotal || 0).toFixed(0)} / ₹{Number(report?.upiTotal || 0).toFixed(0)} / ₹{Number(report?.cardTotal || 0).toFixed(0)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Refunds / Driver Cash</Text>
            <Text style={[styles.kpiValue, { fontSize: 15, color: COLORS.primaryText }]}>
              -₹{Number(report?.totalRefunds || 0).toFixed(0)} / ₹{Number(report?.driverCashBalance || 0).toFixed(0)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Pending / Shop Due</Text>
            <Text style={[styles.kpiValue, { fontSize: 15, color: COLORS.error }]}>
              ₹{Number(report?.pendingPaymentsTotal || 0).toFixed(0)} / ₹{Number(report?.shopPendingTotal || 0).toFixed(0)}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Deliv / Pend / Failed</Text>
            <Text style={[styles.kpiValue, { fontSize: 16 }]}>
              {report?.deliveredCount ?? 0} / {report?.pendingCount ?? 0} / {report?.failedCount ?? 0}
            </Text>
          </View>
        </View>

        {/* Parcel Status Distribution Chart (Stitch Progress Bars) */}
        <View style={styles.sectionCard}>
          <Text style={styles.cardTitle}>Parcel Status Distribution</Text>
          {[
            { label: 'Delivered', count: deliveredVal, color: COLORS.success },
            { label: 'In Transit / Out', count: transitVal, color: COLORS.primary },
            { label: 'Booked / Pending', count: pendingVal, color: COLORS.warning },
          ].map((row) => {
            const pct = Math.round((row.count / totalInStatus) * 100);
            return (
              <View key={row.label} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.barLabel}>{row.label} ({pct}%)</Text>
                  <Text style={styles.barVal}>{row.count}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.max(4, pct)}%`, backgroundColor: row.color }]} />
                </View>
              </View>
            );
          })}
        </View>

        {/* Area-Wise Bookings Bar Chart */}
        <View style={styles.sectionCard}>
          <Text style={styles.cardTitle}>Area-Wise Bookings</Text>
          {areas.length === 0 ? (
            <Text style={{ fontSize: 12.5, color: COLORS.onSurfaceVariant }}>No bookings in selected date range.</Text>
          ) : (
            <View style={styles.barsRow}>
              {areas.map((a, idx) => {
                const h = Math.max(16, Math.round((Number(a.count) / maxAreaCount) * 86));
                const bg =
                  idx === 0 ? COLORS.primary : idx === 1 ? COLORS.secondary : COLORS.secondaryContainer;
                return (
                  <View key={a.area} style={styles.barCol}>
                    <Text style={styles.barTopNum}>{a.count}</Text>
                    <View style={[styles.barBlock, { height: h, backgroundColor: bg }]} />
                    <Text style={styles.barCode} numberOfLines={1}>
                      {a.area.slice(0, 6)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Recent Bookings */}
        <View style={styles.recentHead}>
          <Text style={styles.cardTitle}>Recent Bookings</Text>
          <TouchableOpacity onPress={() => onNavigate('deliveries')}>
            <Text style={styles.viewAllLink}>View All</Text>
          </TouchableOpacity>
        </View>

        {recentParcels.map((p) => (
          <TouchableOpacity
            key={p.parcelNo}
            style={styles.recentRow}
            onPress={() => onOpenReceipt(p.parcelNo)}
            activeOpacity={0.8}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.mono}>{p.trackingNumber || p.parcelNo}</Text>
              <Text style={styles.recentSub} numberOfLines={1}>
                {p.shopName} • {p.area} ({p.boxCount} Boxes)
              </Text>
            </View>
            <Text style={styles.recentAmt}>₹{Number(p.amount || 0).toFixed(0)}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 24 },
  header: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    borderBottomLeftRadius: RADII.xl,
    borderBottomRightRadius: RADII.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 11, fontWeight: '700', color: COLORS.primary, letterSpacing: 0.4 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.onSecondary },
  avatarRing: {
    width: 40,
    height: 40,
    borderRadius: RADII.full,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700', color: COLORS.secondary },
  notifDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDotText: { fontSize: 9, fontWeight: '700', color: COLORS.onPrimary },
  main: { paddingHorizontal: 16, marginTop: -18, gap: 14 },
  rangeRow: { flexDirection: 'row', gap: 6, alignSelf: 'flex-end' },
  rangePill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  rangePillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  rangeText: { fontSize: 11.5, fontWeight: '600', color: COLORS.onSurfaceVariant },
  rangeTextActive: { color: COLORS.onPrimary },
  errorBox: { backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer, padding: 10, borderRadius: RADII.md },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: {
    width: '48.8%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 12,
    gap: 4,
    elevation: 1,
  },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  kpiValue: { fontSize: 20, fontWeight: '700', color: COLORS.onSurface },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 16,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: COLORS.onSurface },
  barLabel: { fontSize: 12, fontWeight: '600', color: COLORS.onSurface },
  barVal: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  track: { height: 10, borderRadius: RADII.full, backgroundColor: COLORS.surfaceVariant, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADII.full },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 124, paddingTop: 10 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  barTopNum: { fontSize: 11, fontWeight: '700', color: COLORS.onSurface },
  barBlock: { width: '100%', borderRadius: RADII.sm },
  barCode: { fontSize: 11, fontWeight: '600', color: COLORS.onSurfaceVariant },
  recentHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  viewAllLink: { fontSize: 12.5, fontWeight: '600', color: COLORS.primaryText },
  recentRow: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mono: { fontFamily: 'monospace', fontSize: 13, fontWeight: '700', color: COLORS.onSurface },
  recentSub: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 2 },
  recentAmt: { fontSize: 14, fontWeight: '700', color: COLORS.onSurface },
});
