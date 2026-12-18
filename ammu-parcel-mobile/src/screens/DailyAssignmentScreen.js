import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { assignDateToStaff, getDailyAssignment, listStaff } from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, offsetIsoDate, RADII } from '../theme/theme';
import { formatBookedDateTime } from '../utils/parcelReceipt';

function shiftDate(iso, delta) {
  const dt = new Date(`${iso}T12:00:00`);
  dt.setDate(dt.getDate() + delta);
  return dt.toISOString().slice(0, 10);
}

export default function DailyAssignmentScreen({ onOpenReceipt }) {
  const today = offsetIsoDate(0);
  const [date, setDate] = useState(today);
  const [staffList, setStaffList] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState(null);
  const [notes, setNotes] = useState('');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, staffRows] = await Promise.all([getDailyAssignment(date), listStaff(false)]);
      const active = (staffRows || []).filter((s) => s.active);
      setStaffList(active);
      setOverview(ov);
      if (ov?.activeAssignment?.staffId) {
        setSelectedStaffId(ov.activeAssignment.staffId);
      } else if (active.length > 0 && !selectedStaffId) {
        setSelectedStaffId(active[0].id);
      }
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load daily assignments.');
    } finally {
      setLoading(false);
    }
  }, [date, selectedStaffId]);

  useEffect(() => {
    load();
  }, [date]);

  async function handleAssign() {
    if (!selectedStaffId) {
      setError('Select an active staff member.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await assignDateToStaff({
        date,
        staffId: selectedStaffId,
        notes: notes.trim() || null,
      });
      setOverview(updated);
      setNotes('');
      setNotice(
        `Assigned ${updated.eligibleParcelCount} eligible parcel(s) for ${date} to ${updated.activeAssignment?.staffName}.`
      );
    } catch (err) {
      setError(err.message || 'Assignment failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Daily Staff Assignment</Text>
      <Text style={styles.sub}>
        One date = One active staff member = All eligible parcels.
      </Text>

      <View style={styles.dateRow}>
        <TouchableOpacity style={styles.stepBtn} onPress={() => setDate((d) => shiftDate(d, -1))}>
          <Text style={styles.stepTxt}>◀</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.dateInput}
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
        />
        <TouchableOpacity style={styles.stepBtn} onPress={() => setDate((d) => shiftDate(d, 1))}>
          <Text style={styles.stepTxt}>▶</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.chip, date === today && styles.chipActive]} onPress={() => setDate(today)}>
          <Text style={[styles.chipTxt, date === today && { color: COLORS.onSecondary }]}>Today</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errBox}>{error}</Text> : null}
      {notice ? <Text style={styles.okBox}>{notice}</Text> : null}
      {loading ? <ActivityIndicator color={COLORS.primary} /> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Current Date Status ({date})</Text>
        {overview?.activeAssignment ? (
          <View style={styles.activeBanner}>
            <Text style={styles.activeLabel}>ASSIGNED STAFF</Text>
            <Text style={styles.activeName}>{overview.activeAssignment.staffName}</Text>
            <Text style={styles.meta}>
              Assigned: {overview.activeAssignment.assignedParcelCount} • Eligible: {overview.eligibleParcelCount}
            </Text>
          </View>
        ) : (
          <Text style={styles.meta}>
            No staff assigned yet • Eligible parcels waiting: {overview?.eligibleParcelCount ?? 0}
          </Text>
        )}

        <Text style={styles.lbl}>Select Active Staff Member</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {staffList.map((s) => {
            const active = selectedStaffId === s.id;
            return (
              <TouchableOpacity
                key={s.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedStaffId(s.id)}
              >
                <Text style={[styles.chipTxt, active && { color: COLORS.onSecondary }]}>
                  {s.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Optional note / reassignment reason"
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity style={styles.assignBtn} onPress={handleAssign} disabled={saving}>
          <Text style={styles.assignTxt}>
            {saving
              ? 'Assigning...'
              : overview?.activeAssignment
                ? `Reassign ${date} (${overview?.eligibleParcelCount ?? 0})`
                : `Assign ${date} (${overview?.eligibleParcelCount ?? 0})`}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Eligible Parcels ({overview?.eligibleParcelCount ?? 0})</Text>
        {(overview?.eligibleParcels || []).length === 0 ? (
          <Text style={styles.meta}>No eligible parcels due on {date}.</Text>
        ) : (
          overview.eligibleParcels.map((p) => (
            <TouchableOpacity
              key={p.parcelNo}
              style={styles.rowItem}
              onPress={() => onOpenReceipt?.(p.parcelNo)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.mono}>{p.parcelNo} • {p.shopName} → {p.area}</Text>
                <Text style={styles.meta}>
                  Booked By: {p.bookedBy || p.broughtBy || '—'} • Assigned: {p.assignedStaff || p.deliveryBoy || 'Unassigned'}
                </Text>
              </View>
              <StatusBadge value={p.status} />
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Assignment History</Text>
        {(overview?.history || []).slice(0, 15).map((h) => (
          <View key={h.id} style={styles.rowItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.mono}>
                {h.assignmentDate} → {h.staffName} ({h.assignedParcelCount} parcels)
              </Text>
              <Text style={styles.meta}>
                {h.active ? 'ACTIVE' : 'SUPERSEDED'} • {h.assignedByName || 'Admin'} • {formatBookedDateTime(h.createdAt)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 12, paddingBottom: 30 },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.secondary },
  sub: { fontSize: 12.5, color: COLORS.onSurfaceVariant, marginTop: -6 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTxt: { fontWeight: '700', color: COLORS.secondary },
  dateInput: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    textAlign: 'center',
    fontWeight: '700',
    color: COLORS.secondary,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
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
    gap: 10,
  },
  cardTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.secondary },
  activeBanner: {
    padding: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  activeLabel: { fontSize: 10.5, fontWeight: '700', color: COLORS.primaryText },
  activeName: { fontSize: 17, fontWeight: '800', color: COLORS.secondary, marginTop: 2 },
  lbl: { fontSize: 12, fontWeight: '700', color: COLORS.onSurfaceVariant },
  meta: { fontSize: 12, color: COLORS.onSurfaceVariant },
  input: {
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    color: COLORS.onSurface,
  },
  assignBtn: {
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assignTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.onPrimary },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    gap: 8,
  },
  mono: { fontSize: 12.5, fontWeight: '700', color: COLORS.secondary },
  errBox: { padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer },
  okBox: { padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.successContainer, color: COLORS.onSuccessContainer },
});
