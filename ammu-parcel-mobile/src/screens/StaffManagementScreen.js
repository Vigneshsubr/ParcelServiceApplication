import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createStaff, listStaff, toggleStaff, updateStaff } from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';

export default function StaffManagementScreen() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    username: '',
    password: '',
    name: '',
    phone: '',
    email: '',
    vehicleNo: '',
    assignedAreas: '',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listStaff(true);
      setStaffList(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load staff.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      if (editing?.isNew) {
        await createStaff(form);
      } else {
        await updateStaff(editing.id, form);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.topRow}>
        <Text style={styles.heading}>Delivery Staff ({staffList.length})</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            setEditing({ isNew: true });
            setForm({ username: '', password: '', name: '', phone: '', email: '', vehicleNo: '', assignedAreas: '' });
          }}
        >
          <MaterialCommunityIcons name="plus" size={18} color={COLORS.onPrimary} />
          <Text style={styles.addBtnText}>Add Staff</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errBox}>{error}</Text> : null}
      {loading ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 14 }} /> : null}

      <FlatList
        data={staffList}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item: s }) => (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{s.name} ({s.staffCode})</Text>
                <Text style={styles.meta}>@{s.username} • {s.phone || 'No phone'} • {s.vehicleNo || 'No vehicle'}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: s.active ? COLORS.successContainer : COLORS.errorContainer }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: s.active ? COLORS.onSuccessContainer : COLORS.onErrorContainer }}>
                  {s.active ? 'Active' : 'Inactive'}
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <Text style={styles.statTxt}>Assigned: {s.assignedCount}</Text>
              <Text style={styles.statTxt}>Delivered: {s.deliveredCount}</Text>
              <Text style={styles.statTxt}>Cash: ₹{Number(s.collectedCash || 0).toFixed(0)}</Text>
              <Text style={styles.statTxt}>UPI: ₹{Number(s.collectedUpi || 0).toFixed(0)}</Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={styles.chipBtn}
                onPress={() => {
                  setEditing(s);
                  setForm({
                    username: s.username || '',
                    password: '',
                    name: s.name || '',
                    phone: s.phone || '',
                    email: s.email || '',
                    vehicleNo: s.vehicleNo || '',
                    assignedAreas: s.assignedAreas || '',
                  });
                }}
              >
                <Text style={styles.chipBtnTxt}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.chipBtn}
                onPress={() => toggleStaff(s.id).then(load).catch((e) => setError(e.message))}
              >
                <Text style={styles.chipBtnTxt}>{s.active ? 'Deactivate' : 'Activate'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <Modal visible={Boolean(editing)} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editing?.isNew ? 'Create Staff' : `Edit ${editing?.name}`}</Text>
            {editing?.isNew && (
              <TextInput style={styles.input} placeholder="Username *" autoCapitalize="none" value={form.username} onChangeText={(v) => setForm({ ...form, username: v })} />
            )}
            <TextInput style={styles.input} placeholder="Full Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
            <TextInput style={styles.input} placeholder="10-Digit Phone" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
            <TextInput style={styles.input} placeholder="Vehicle No" value={form.vehicleNo} onChangeText={(v) => setForm({ ...form, vehicleNo: v })} />
            <TextInput style={styles.input} placeholder="Assigned Areas" value={form.assignedAreas} onChangeText={(v) => setForm({ ...form, assignedAreas: v })} />
            <TextInput
              style={styles.input}
              placeholder={editing?.isNew ? 'Initial Password *' : 'New Password (optional)'}
              secureTextEntry
              value={form.password}
              onChangeText={(v) => setForm({ ...form, password: v })}
            />
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setEditing(null)}>
                <Text style={{ fontWeight: '600', color: COLORS.onSurface }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                <Text style={{ fontWeight: '700', color: COLORS.onPrimary }}>{saving ? 'Saving...' : 'Save Staff'}</Text>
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
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14 },
  heading: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.md },
  addBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.onPrimary },
  errBox: { margin: 16, padding: 10, borderRadius: RADII.md, backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer },
  card: { backgroundColor: COLORS.surface, borderRadius: RADII.lg, borderWidth: 1, borderColor: COLORS.outlineVariant, padding: 14, gap: 10 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  meta: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADII.full },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, backgroundColor: COLORS.background, padding: 8, borderRadius: RADII.sm },
  statTxt: { fontSize: 12, fontWeight: '600', color: COLORS.onSurface },
  chipBtn: { backgroundColor: COLORS.secondaryContainer, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.sm },
  chipBtnTxt: { fontSize: 12, fontWeight: '600', color: COLORS.onSecondaryContainer },
  modalWrap: { flex: 1, backgroundColor: 'rgba(23,37,84,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: RADII.xl, borderTopRightRadius: RADII.xl, padding: 18, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  input: { borderWidth: 1, borderColor: COLORS.outlineVariant, borderRadius: RADII.md, paddingHorizontal: 12, height: 44, color: COLORS.onSurface },
  outlineBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.outlineVariant },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADII.md, backgroundColor: COLORS.primary },
});
