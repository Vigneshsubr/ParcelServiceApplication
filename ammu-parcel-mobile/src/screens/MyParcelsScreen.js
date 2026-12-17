import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { listParcels } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, RADII } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';

const STATUS_CHIPS = ['', 'BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'OUT', 'DELIVERED', 'CANCELLED'];

export default function MyParcelsScreen({ onTrackCode, onNavigate, onOpenReceipt }) {
  const [parcels, setParcels] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const rows = await listParcels();
      setParcels(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load parcels.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = parcels.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (q) {
        const hit =
          (p.parcelNo || '').toLowerCase().includes(q) ||
          (p.trackingNumber || '').toLowerCase().includes(q) ||
          (p.area || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const da = new Date(a.bookedDate || 0).getTime();
      const db = new Date(b.bookedDate || 0).getTime();
      return sortDesc ? db - da : da - db;
    });
  }, [parcels, search, statusFilter, sortDesc]);

  return (
    <View style={styles.root}>
      <View style={styles.filterHeader}>
        <View style={styles.searchBox}>
          <MaterialCommunityIcons name="magnify" size={18} color={COLORS.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search tracking ID, parcel no, area..."
            placeholderTextColor={COLORS.outline}
            value={search}
            onChangeText={setSearch}
          />
          <TouchableOpacity onPress={() => setSortDesc((v) => !v)}>
            <MaterialCommunityIcons name={sortDesc ? 'sort-calendar-descending' : 'sort-calendar-ascending'} size={20} color={COLORS.primaryText} />
          </TouchableOpacity>
        </View>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATUS_CHIPS}
          keyExtractor={(item) => item || 'ALL'}
          contentContainerStyle={{ gap: 6, paddingTop: 10 }}
          renderItem={({ item }) => {
            const active = statusFilter === item;
            return (
              <TouchableOpacity
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setStatusFilter(item)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item ? item.replace(/_/g, ' ') : 'All'}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {error ? <Text style={styles.errorBox}>{error}</Text> : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.parcelNo}
        contentContainerStyle={{ padding: 16, gap: 10 }}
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
        ListEmptyComponent={
          <Text style={{ textAlign: 'center', color: COLORS.onSurfaceVariant, marginTop: 32 }}>
            No parcels found.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mono}>{item.trackingNumber || item.parcelNo}</Text>
                <Text style={styles.sub}>{item.area} • {item.boxCount} Box(es)</Text>
              </View>
              <StatusBadge value={item.status} />
            </View>
            <Text style={styles.dateText}>{formatBookedDateTime(item.bookedDate)}</Text>
            <View style={styles.rowFoot}>
              <Text style={styles.amt}>₹{Number(item.amount || 0).toFixed(2)} • {item.paymentType}</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={styles.actionPill}
                  onPress={() => {
                    onTrackCode(item.trackingNumber || item.parcelNo);
                    onNavigate('track');
                  }}
                >
                  <Text style={styles.actionText}>Track</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionPill, styles.actionPrimary]} onPress={() => onOpenReceipt(item.parcelNo)}>
                  <Text style={[styles.actionText, { color: COLORS.onPrimary }]}>Receipt</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filterHeader: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    paddingHorizontal: 10,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: COLORS.onSurface },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    backgroundColor: COLORS.secondaryContainer,
  },
  chipActive: { backgroundColor: COLORS.secondary },
  chipText: { fontSize: 11.5, fontWeight: '600', color: COLORS.onSecondaryContainer },
  chipTextActive: { color: COLORS.onSecondary },
  errorBox: { margin: 16, padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    gap: 6,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mono: { fontFamily: 'monospace', fontSize: 13.5, fontWeight: '700', color: COLORS.onSurface },
  sub: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 2 },
  dateText: { fontSize: 11.5, color: COLORS.outline },
  rowFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 8,
    marginTop: 4,
  },
  amt: { fontSize: 12.5, fontWeight: '700', color: COLORS.onSurface },
  actionPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.secondaryContainer,
  },
  actionPrimary: { backgroundColor: COLORS.primary },
  actionText: { fontSize: 12, fontWeight: '700', color: COLORS.onSecondaryContainer },
});
