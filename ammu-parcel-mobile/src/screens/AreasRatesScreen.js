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
import { createArea, listAreas, toggleArea, updateArea } from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';

export default function AreasRatesScreen() {
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', pricePerBox: '70' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listAreas(true);
      setAreas(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load areas.');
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
      const payload = {
        name: form.name,
        code: form.code,
        pricePerBox: Number(form.pricePerBox),
      };
      if (editing?.isNew) {
        await createArea(payload);
      } else {
        await updateArea(editing.id, payload);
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
        <Text style={styles.heading}>Areas & Per-Box Rates ({areas.length})</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            setEditing({ isNew: true });
            setForm({ name: '', code: '', pricePerBox: '70' });
          }}
        >
          <MaterialCommunityIcons name="plus" size={18} color={COLORS.onPrimary} />
          <Text style={styles.addBtnText}>Add Area</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errBox}>{error}</Text> : null}
      {loading ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 14 }} /> : null}

      <FlatList
        data={areas}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item: a }) => (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={styles.name}>{a.name} ({a.code})</Text>
                <Text style={styles.rate}>₹{Number(a.pricePerBox || 0).toFixed(2)} per box</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: a.active ? COLORS.successContainer : COLORS.errorContainer }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: a.active ? COLORS.onSuccessContainer : COLORS.onErrorContainer }}>
                  {a.active ? 'Active' : 'Disabled'}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={styles.chipBtn}
                onPress={() => {
                  setEditing(a);
                  setForm({
                    name: a.name || '',
                    code: a.code || '',
                    pricePerBox: a.pricePerBox != null ? String(a.pricePerBox) : '',
                  });
                }}
              >
                <Text style={styles.chipBtnTxt}>Edit Rate</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.chipBtn}
                onPress={() => toggleArea(a.id).then(load).catch((e) => setError(e.message))}
              >
                <Text style={styles.chipBtnTxt}>{a.active ? 'Disable' : 'Enable'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <Modal visible={Boolean(editing)} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editing?.isNew ? 'Add Delivery Area' : `Edit ${editing?.name}`}</Text>
            <TextInput style={styles.input} placeholder="Area Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
            <TextInput style={styles.input} placeholder="Short Code (e.g. AMP)" autoCapitalize="characters" value={form.code} onChangeText={(v) => setForm({ ...form, code: v })} />
            <TextInput style={styles.input} placeholder="Price Per Box (₹) *" keyboardType="decimal-pad" value={form.pricePerBox} onChangeText={(v) => setForm({ ...form, pricePerBox: v })} />
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setEditing(null)}>
                <Text style={{ fontWeight: '600', color: COLORS.onSurface }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                <Text style={{ fontWeight: '700', color: COLORS.onPrimary }}>{saving ? 'Saving...' : 'Save Rate'}</Text>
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
  rate: { fontSize: 13, fontWeight: '700', color: COLORS.primaryText, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADII.full },
  chipBtn: { backgroundColor: COLORS.secondaryContainer, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.sm },
  chipBtnTxt: { fontSize: 12, fontWeight: '600', color: COLORS.onSecondaryContainer },
  modalWrap: { flex: 1, backgroundColor: 'rgba(23,37,84,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: RADII.xl, borderTopRightRadius: RADII.xl, padding: 18, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  input: { borderWidth: 1, borderColor: COLORS.outlineVariant, borderRadius: RADII.md, paddingHorizontal: 12, height: 44, color: COLORS.onSurface },
  outlineBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.outlineVariant },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADII.md, backgroundColor: COLORS.primary },
});
