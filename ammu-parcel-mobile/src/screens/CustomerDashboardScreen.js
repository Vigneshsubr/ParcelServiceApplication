import { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getRoleSummary } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, RADII } from '../theme/theme';

export default function CustomerDashboardScreen({
  user,
  onNavigate,
  onTrackCode,
  onOpenReceipt,
  openNotifications,
  unreadCount = 0,
}) {
  const [summary, setSummary] = useState(null);
  const [quickCode, setQuickCode] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getRoleSummary();
      setSummary(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function handleQuickSearch() {
    const clean = quickCode.trim();
    if (clean) {
      onTrackCode(clean);
    }
    onNavigate('track');
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
    >
      {/* Stitch Navy Rounded-Bottom Welcome Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {(user?.fullName || 'C').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.welcomeLabel}>Welcome back,</Text>
              <Text style={styles.welcomeName}>{user?.fullName || 'Customer'}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.notifBtn} onPress={openNotifications}>
            <MaterialCommunityIcons name="bell-outline" size={21} color={COLORS.onSecondary} />
            {unreadCount > 0 && (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Quick Parcel Tracking Search Bar */}
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={20} color={COLORS.primaryText} />
          <TextInput
            style={styles.searchInput}
            placeholder="Track parcel (e.g. AMP20261214001 or P001)"
            placeholderTextColor={COLORS.onSurfaceVariant}
            value={quickCode}
            onChangeText={setQuickCode}
            onSubmitEditing={handleQuickSearch}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={handleQuickSearch}>
            <MaterialCommunityIcons name="arrow-right-circle" size={22} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content overlapping Header (-mt-4) */}
      <View style={styles.main}>
        {error ? <Text style={styles.errorBox}>{error}</Text> : null}

        {/* 3 Stitch Summary Cards: Active, Delivered, To Pay */}
        <View style={styles.summaryGrid}>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIcon, { backgroundColor: COLORS.primaryContainer }]}>
              <MaterialCommunityIcons name="truck-fast-outline" size={18} color={COLORS.onPrimaryContainer} />
            </View>
            <Text style={styles.kpiValue}>{summary?.activeCount ?? 0}</Text>
            <Text style={styles.kpiLabel}>Active</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIcon, { backgroundColor: COLORS.successContainer }]}>
              <MaterialCommunityIcons name="check-circle-outline" size={18} color={COLORS.onSuccessContainer} />
            </View>
            <Text style={styles.kpiValue}>{summary?.deliveredCount ?? 0}</Text>
            <Text style={styles.kpiLabel}>Delivered</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIcon, { backgroundColor: COLORS.warningContainer }]}>
              <MaterialCommunityIcons name="cash" size={18} color={COLORS.onWarningContainer} />
            </View>
            <Text style={styles.kpiValue}>₹{Number(summary?.pendingPaymentAmount || 0).toFixed(0)}</Text>
            <Text style={styles.kpiLabel}>To Pay</Text>
          </View>
        </View>

        {/* Quick Book Parcel CTA */}
        <TouchableOpacity style={styles.bookBanner} onPress={() => onNavigate('add')} activeOpacity={0.85}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.kpiIcon, { backgroundColor: COLORS.primary }]}>
              <MaterialCommunityIcons name="package-variant-closed-plus" size={18} color={COLORS.onPrimary} />
            </View>
            <View>
              <Text style={{ fontWeight: '700', fontSize: 14, color: COLORS.onSurface }}>Book a New Parcel</Text>
              <Text style={{ fontSize: 12, color: COLORS.onSurfaceVariant }}>Auto area pricing & instant receipt</Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.primaryText} />
        </TouchableOpacity>

        {/* Recent Parcels Section */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Recent Parcels</Text>
          <TouchableOpacity onPress={() => onNavigate('my-parcels')}>
            <Text style={styles.viewAllLink}>View All</Text>
          </TouchableOpacity>
        </View>

        {(summary?.recentParcels || []).length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={{ color: COLORS.onSurfaceVariant, fontSize: 13 }}>
              No parcels booked under your account yet.
            </Text>
          </View>
        ) : (
          summary.recentParcels.map((p) => (
            <TouchableOpacity
              key={p.parcelNo}
              style={styles.parcelCard}
              onPress={() => {
                onTrackCode(p.trackingNumber || p.parcelNo);
                onNavigate('track');
              }}
              activeOpacity={0.8}
            >
              <View style={styles.parcelTop}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View style={styles.boxIcon}>
                    <MaterialCommunityIcons name="package-variant-closed" size={22} color={COLORS.primaryText} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.trackingId}>{p.trackingNumber || p.parcelNo}</Text>
                    <Text style={styles.parcelSub} numberOfLines={1}>
                      To: {p.area} • {p.boxCount} Box(es)
                    </Text>
                  </View>
                </View>
                <StatusBadge value={p.status} />
              </View>

              <View style={styles.parcelFoot}>
                <Text style={styles.footMeta}>
                  ₹{Number(p.amount || 0).toFixed(0)} • {p.paymentType}
                </Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity onPress={() => onOpenReceipt(p.parcelNo)}>
                    <Text style={styles.footLink}>Receipt</Text>
                  </TouchableOpacity>
                  <Text style={styles.footLink}>Trace Parcel →</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: RADII.full,
    backgroundColor: COLORS.secondaryContainer,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '700', color: COLORS.secondary },
  welcomeLabel: { fontSize: 12, color: COLORS.surfaceVariant },
  welcomeName: { fontSize: 20, fontWeight: '700', color: COLORS.onSecondary },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    height: 46,
    elevation: 2,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: COLORS.onSurface },
  main: { paddingHorizontal: 16, marginTop: -16, gap: 14 },
  errorBox: {
    backgroundColor: COLORS.errorContainer,
    color: COLORS.onErrorContainer,
    padding: 10,
    borderRadius: RADII.md,
    fontSize: 12.5,
  },
  summaryGrid: { flexDirection: 'row', gap: 8 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 12,
    gap: 6,
    elevation: 1,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: { fontSize: 20, fontWeight: '700', color: COLORS.onSurface },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  bookBanner: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.onSurface },
  viewAllLink: { fontSize: 12.5, fontWeight: '600', color: COLORS.primaryText },
  parcelCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    gap: 10,
    elevation: 1,
  },
  parcelTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  boxIcon: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackingId: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
    color: COLORS.onSurface,
  },
  parcelSub: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 2 },
  parcelFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
  },
  footMeta: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  footLink: { fontSize: 12, fontWeight: '600', color: COLORS.primaryText },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 20,
    alignItems: 'center',
  },
});
