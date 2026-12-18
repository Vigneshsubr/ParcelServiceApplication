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
import {
  createCustomer,
  getCustomerParcels,
  listCustomers,
  toggleCustomer,
  updateCustomer,
} from '../api/parcelApi';
import StatusBadge from '../components/StatusBadge';
import { COLORS, RADII } from '../theme/theme';
import ShopsScreen from './ShopsScreen';

export default function CustomersShopsScreen({ user, onOpenReceipt }) {
  const [subTab, setSubTab] = useState('customers'); // 'customers' | 'shops'
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [editModal, setEditModal] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', area: '' });
  const [saving, setSaving] = useState(false);

  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [historyParcels, setHistoryParcels] = useState([]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listCustomers(search, includeInactive);
      setCustomers(rows || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, [search, includeInactive]);

  useEffect(() => {
    if (subTab === 'customers') {
      loadCustomers();
    }
  }, [subTab, loadCustomers]);

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      if (editModal?.isNew) {
        await createCustomer(form);
      } else {
        await updateCustomer(editModal.id, form);
      }
      setEditModal(null);
      await loadCustomers();
    } catch (err) {
      setError(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(c) {
    setHistoryCustomer(c);
    try {
      const rows = await getCustomerParcels(c.id);
      setHistoryParcels(rows || []);
    } catch {
      setHistoryParcels([]);
    }
  }

  return (
    <View style={styles.root}>
      {/* Stitch Segmented Toggle */}
      <View style={styles.segBar}>
        <View style={styles.segPillWrap}>
          <TouchableOpacity
            style={[styles.segBtn, subTab === 'customers' && styles.segBtnActive]}
            onPress={() => setSubTab('customers')}
          >
            <Text style={[styles.segTxt, subTab === 'customers' && styles.segTxtActive]}>Customers</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, subTab === 'shops' && styles.segBtnActive]}
            onPress={() => setSubTab('shops')}
          >
            <Text style={[styles.segTxt, subTab === 'shops' && styles.segTxtActive]}>Shops</Text>
          </TouchableOpacity>
        </View>
      </View>

      {subTab === 'shops' ? (
        <ShopsScreen user={user} />
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.searchBarRow}>
            <View style={styles.searchBox}>
              <MaterialCommunityIcons name="magnify" size={18} color={COLORS.onSurfaceVariant} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search customer or phone..."
                value={search}
                onChangeText={setSearch}
              />
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => {
                setEditModal({ isNew: true });
                setForm({ name: '', phone: '', email: '', address: '', area: '' });
              }}
            >
              <MaterialCommunityIcons name="plus" size={20} color={COLORS.onPrimary} />
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 }}>
            <TouchableOpacity onPress={() => setIncludeInactive((v) => !v)}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.primaryText }}>
                {includeInactive ? '✓ Showing Inactive' : 'Show Inactive'}
              </Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 12, color: COLORS.onSurfaceVariant }}>{customers.length} customers</Text>
          </View>

          {error ? <Text style={styles.errBox}>{error}</Text> : null}
          {loading ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 12 }} /> : null}

          <FlatList
            data={customers}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 10 }}
            renderItem={({ item: c }) => (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{c.name}</Text>
                    <Text style={styles.meta}>
                      {c.phone} {c.area ? `• ${c.area}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.spend}>₹{Number(c.totalAmount || 0).toFixed(0)} ({c.parcelCount})</Text>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.chipBtn} onPress={() => openHistory(c)}>
                    <Text style={styles.chipBtnText}>History</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.chipBtn}
                    onPress={() => {
                      setEditModal(c);
                      setForm({
                        name: c.name || '',
                        phone: c.phone || '',
                        email: c.email || '',
                        address: c.address || '',
                        area: c.area || '',
                      });
                    }}
                  >
                    <Text style={styles.chipBtnText}>Edit</Text>
                  </TouchableOpacity>
                  {String(user?.role).toUpperCase() === 'ADMIN' && (
                    <TouchableOpacity
                      style={[styles.chipBtn, !c.active && { backgroundColor: COLORS.successContainer }]}
                      onPress={() => toggleCustomer(c.id).then(loadCustomers).catch((e) => setError(e.message))}
                    >
                      <Text style={styles.chipBtnText}>{c.active ? 'Deactivate' : 'Activate'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* Edit / Add Customer Modal */}
      <Modal visible={Boolean(editModal)} transparent animationType="slide" onRequestClose={() => setEditModal(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editModal?.isNew ? 'Add Customer' : `Edit ${editModal?.name}`}</Text>
            <TextInput style={styles.input} placeholder="Full Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
            <TextInput style={styles.input} placeholder="10-Digit Phone *" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
            <TextInput style={styles.input} placeholder="Email" keyboardType="email-address" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
            <TextInput style={styles.input} placeholder="Area" value={form.area} onChangeText={(v) => setForm({ ...form, area: v })} />
            <TextInput style={styles.input} placeholder="Address" value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setEditModal(null)}>
                <Text style={{ color: COLORS.onSurface, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                <Text style={{ color: COLORS.onPrimary, fontWeight: '700' }}>{saving ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Customer Parcel History Modal */}
      <Modal visible={Boolean(historyCustomer)} transparent animationType="slide" onRequestClose={() => setHistoryCustomer(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.modalTitle}>{historyCustomer?.name} Parcels</Text>
              <TouchableOpacity onPress={() => setHistoryCustomer(null)}>
                <MaterialCommunityIcons name="close" size={20} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={historyParcels}
              keyExtractor={(item) => item.parcelNo}
              style={{ maxHeight: 340 }}
              ListEmptyComponent={<Text style={{ textAlign: 'center', padding: 20, color: COLORS.onSurfaceVariant }}>No parcels yet.</Text>}
              renderItem={({ item: p }) => (
                <TouchableOpacity
                  style={styles.histRow}
                  onPress={() => {
                    setHistoryCustomer(null);
                    onOpenReceipt(p.parcelNo);
                  }}
                >
                  <View>
                    <Text style={{ fontWeight: '700', color: COLORS.onSurface }}>{p.parcelNo} • {p.area}</Text>
                    <Text style={{ fontSize: 12, color: COLORS.onSurfaceVariant }}>₹{Number(p.amount).toFixed(0)} • {p.paymentType}</Text>
                  </View>
                  <StatusBadge value={p.status} />
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  segBar: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  segPillWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: RADII.md,
    padding: 4,
    gap: 4,
  },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: RADII.sm, alignItems: 'center' },
  segBtnActive: { backgroundColor: COLORS.secondary },
  segTxt: { fontSize: 13, fontWeight: '600', color: COLORS.onSurfaceVariant },
  segTxtActive: { color: COLORS.onSecondary },
  searchBarRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    paddingHorizontal: 10,
    height: 44,
  },
  searchInput: { flex: 1, color: COLORS.onSurface },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errBox: { marginHorizontal: 16, marginBottom: 8, padding: 10, backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer, borderRadius: RADII.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    gap: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  meta: { fontSize: 12.5, color: COLORS.onSurfaceVariant, marginTop: 2 },
  spend: { fontSize: 13, fontWeight: '700', color: COLORS.primaryText },
  actionRow: { flexDirection: 'row', gap: 8 },
  chipBtn: {
    backgroundColor: COLORS.secondaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  chipBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.onSecondaryContainer },
  modalWrap: { flex: 1, backgroundColor: 'rgba(23,37,84,0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  input: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.onSurface,
  },
  outlineBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.outlineVariant },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADII.md, backgroundColor: COLORS.primary },
  histRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
});
