import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getRoleSummary } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, RADII } from '../theme/theme';

export default function StaffDashboardScreen({
  user,
  onNavigate,
  onTrackCode,
  onOpenReceipt,
  openDrawer,
  openNotifications,
  unreadCount = 0,
}) {
  const [summary, setSummary] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getRoleSummary();
      setSummary(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load staff dashboard.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
      {/* Stitch Navy Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity style={styles.circleBtn} onPress={openDrawer}>
              <MaterialCommunityIcons name="menu" size={22} color={COLORS.onSecondary} />
            </TouchableOpacity>
            <View>
              <Text style={styles.eyebrow}>STAFF DISPATCH</Text>
              <Text style={styles.title}>{user?.fullName || 'Staff'}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.circleBtn} onPress={openNotifications}>
            <MaterialCommunityIcons name="bell-outline" size={21} color={COLORS.onSecondary} />
            {unreadCount > 0 && (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.main}>
        {error ? <Text style={styles.errorBox}>{error}</Text> : null}

        {/* 4 Staff KPI Cards */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Today's Bookings</Text>
            <Text style={styles.kpiValue}>{summary?.todaysBookings ?? 0}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Pending Deliveries</Text>
            <Text style={[styles.kpiValue, { color: COLORS.primaryText }]}>{summary?.pendingDeliveries ?? 0}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Delivered</Text>
            <Text style={[styles.kpiValue, { color: COLORS.success }]}>{summary?.deliveredCount ?? 0}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Cash Collected Today</Text>
            <Text style={styles.kpiValue}>₹{Number(summary?.collectedCashToday || 0).toFixed(0)}</Text>
          </View>
        </View>

        {/* Quick Operations Row */}
        <View style={styles.quickGrid}>
          <TouchableOpacity style={[styles.quickCard, { backgroundColor: COLORS.primary }]} onPress={() => onNavigate('add')}>
            <MaterialCommunityIcons name="package-variant-closed-plus" size={22} color={COLORS.onPrimary} />
            <Text style={[styles.quickText, { color: COLORS.onPrimary }]}>New Booking</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickCard, { backgroundColor: COLORS.secondary }]} onPress={() => onNavigate('deliveries')}>
            <MaterialCommunityIcons name="truck-delivery" size={22} color={COLORS.onSecondary} />
            <Text style={[styles.quickText, { color: COLORS.onSecondary }]}>My Deliveries</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickCard} onPress={() => onNavigate('track')}>
            <MaterialCommunityIcons name="map-marker-path" size={22} color={COLORS.primaryText} />
            <Text style={styles.quickText}>Trace</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <TouchableOpacity onPress={() => onNavigate('deliveries')}>
            <Text style={styles.link}>Deliveries →</Text>
          </TouchableOpacity>
        </View>

        {(summary?.recentParcels || []).map((p) => (
          <TouchableOpacity
            key={p.parcelNo}
            style={styles.card}
            onPress={() => onOpenReceipt(p.parcelNo)}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mono}>{p.parcelNo} • {p.area}</Text>
                <Text style={styles.sub}>{p.shopName} ({p.boxCount} boxes)</Text>
              </View>
              <StatusBadge value={p.status} />
            </View>
            <View style={styles.foot}>
              <Text style={styles.footAmt}>₹{Number(p.amount || 0).toFixed(0)} • {p.paymentType}</Text>
              <TouchableOpacity
                onPress={() => {
                  onTrackCode(p.trackingNumber || p.parcelNo);
                  onNavigate('track');
                }}
              >
                <Text style={styles.link}>Trace / History</Text>
              </TouchableOpacity>
            </View>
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
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 11, fontWeight: '700', color: COLORS.primary, letterSpacing: 0.4 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.onSecondary },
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
  errorBox: { backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer, padding: 10, borderRadius: RADII.md },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: {
    width: '48.8%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    gap: 4,
    elevation: 1,
  },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  kpiValue: { fontSize: 22, fontWeight: '700', color: COLORS.onSurface },
  quickGrid: { flexDirection: 'row', gap: 8 },
  quickCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.lg,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
  },
  quickText: { fontSize: 12, fontWeight: '700', color: COLORS.onSurface },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.onSurface },
  link: { fontSize: 12.5, fontWeight: '600', color: COLORS.primaryText },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    gap: 8,
  },
  mono: { fontFamily: 'monospace', fontSize: 13.5, fontWeight: '700', color: COLORS.onSurface },
  sub: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 2 },
  foot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 8,
  },
  footAmt: { fontSize: 12.5, fontWeight: '700', color: COLORS.onSurface },
});
