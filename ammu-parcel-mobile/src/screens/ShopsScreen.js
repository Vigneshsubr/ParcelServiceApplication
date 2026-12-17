import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  createShop,
  deleteShop,
  listShops,
  restoreShop,
  updateShop,
} from '../api/parcelApi';
import { TruckLoader } from '../components/CourierTruckBadge';
import StatusBadge from '../components/StatusBadge';
import { AREA_OPTIONS, CARD_BASE, COLORS, RADII } from '../theme/theme';

const EMPTY_FORM = { name: '', shopType: 'BOTH', phone: '', area: '', address: '' };

export default function ShopsScreen() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalErr, setModalErr] = useState('');

  const loadShops = useCallback(() => {
    setLoading(true);
    listShops(search, { type: typeFilter, includeInactive: showInactive })
      .then((rows) => {
        setShops(rows);
        setError('');
      })
      .catch((err) => setError(err.message || 'Failed to load shops.'))
      .finally(() => setLoading(false));
  }, [search, typeFilter, showInactive]);

  useEffect(() => {
    const t = setTimeout(loadShops, 140);
    return () => clearTimeout(t);
  }, [loadShops]);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalErr('');
    setModalOpen(true);
  }

  function openEdit(shop) {
    setEditing(shop);
    setForm({
      name: shop.name || '',
      shopType: shop.shopType || 'BOTH',
      phone: shop.phone || '',
      area: shop.area || '',
      address: shop.address || '',
    });
    setModalErr('');
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setModalErr('Shop name is required.');
      return;
    }
    setSaving(true);
    setModalErr('');
    try {
      const payload = {
        name: form.name.trim(),
        shopType: form.shopType,
        phone: form.phone.trim() || null,
        area: form.area.trim() || null,
        address: form.address.trim() || null,
      };
      if (editing) {
        await updateShop(editing.id, payload);
        setNotice(`Updated "${payload.name}".`);
      } else {
        await createShop(payload);
        setNotice(`Added "${payload.name}".`);
      }
      setModalOpen(false);
      loadShops();
    } catch (err) {
      setModalErr(err.message || 'Failed to save shop.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(shop) {
    setError('');
    setNotice('');
    try {
      const res = await deleteShop(shop.id);
      setNotice(res.message || (res.inactivated ? `${shop.name} marked inactive.` : `${shop.name} deleted.`));
      loadShops();
    } catch (err) {
      setError(err.message || 'Failed to delete shop.');
    }
  }

  async function handleRestore(shop) {
    setError('');
    setNotice('');
    try {
      await restoreShop(shop.id);
      setNotice(`Restored "${shop.name}".`);
      loadShops();
    } catch (err) {
      setError(err.message || 'Failed to restore shop.');
    }
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Filter + Add Shop Header */}
      <View style={styles.filterCard}>
        <View style={styles.topBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[
              { id: '', label: 'All' },
              { id: 'PICKUP', label: 'Pickup' },
              { id: 'DELIVERY', label: 'Delivery' },
              { id: 'BOTH', label: 'Both' },
            ].map((t) => (
              <TouchableOpacity
                key={t.id || 'all'}
                style={[styles.chip, typeFilter === t.id && styles.chipActive]}
                onPress={() => setTypeFilter(t.id)}
              >
                <Text style={[styles.chipTxt, typeFilter === t.id && styles.chipTxtActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="add" size={15} color={COLORS.navyPrimary} />
            <Text style={styles.addBtnTxt}>Add</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={14} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search shop, area, phone..."
              placeholderTextColor={COLORS.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <TouchableOpacity
            style={[styles.inactiveToggle, !showInactive && styles.inactiveToggleActive]}
            onPress={() => setShowInactive((v) => !v)}
          >
            <Text style={[styles.inactiveTxt, !showInactive && { color: '#fff' }]}>
              {showInactive ? 'All Status' : 'Active Only'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <View style={styles.errBox}>
          <Text style={styles.errTxt}>{error}</Text>
        </View>
      ) : null}
      {notice ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeTxt}>{notice}</Text>
        </View>
      ) : null}

      {loading && shops.length === 0 ? <TruckLoader label="Loading shops..." /> : null}

      <FlatList
        data={shops}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadShops} colors={[COLORS.orangePrimary]} />
        }
        renderItem={({ item: s }) => (
          <View style={[styles.card, !s.active && { opacity: 0.65 }]}>
            <View style={styles.cardTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Ionicons name="storefront" size={15} color={COLORS.orangePrimary} />
                <Text style={styles.shopName} numberOfLines={1}>{s.name}</Text>
              </View>
              <StatusBadge value={s.shopType || 'BOTH'} />
              <StatusBadge value={s.active ? 'ACTIVE' : 'INACTIVE'} />
            </View>

            <Text style={styles.metaTxt}>
              {[s.area, s.phone, `${s.parcelCount || 0} parcels`].filter(Boolean).join(' • ')}
            </Text>
            {s.address ? <Text style={styles.addrTxt}>{s.address}</Text> : null}

            <View style={styles.cardActions}>
              <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(s)}>
                <Ionicons name="pencil" size={12} color={COLORS.navyPrimary} />
                <Text style={styles.editTxt}>Edit</Text>
              </TouchableOpacity>
              {s.active ? (
                <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(s)}>
                  <Ionicons name="trash" size={12} color="#fff" />
                  <Text style={styles.btnWhite}>{s.parcelCount > 0 ? 'Deactivate' : 'Delete'}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.restoreBtn} onPress={() => handleRestore(s)}>
                  <Ionicons name="refresh" size={12} color="#fff" />
                  <Text style={styles.btnWhite}>Restore</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editing ? 'Edit Shop' : 'Add New Shop'}</Text>
            {modalErr ? (
              <View style={styles.errBox}>
                <Text style={styles.errTxt}>{modalErr}</Text>
              </View>
            ) : null}

            <ScrollView style={{ maxHeight: 400 }}>
              <Text style={styles.lbl}>Shop Name *</Text>
              <TextInput
                style={styles.input}
                value={form.name}
                onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
              />

              <Text style={styles.lbl}>Shop Type *</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                {['PICKUP', 'DELIVERY', 'BOTH'].map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.typeBtn, form.shopType === t && styles.typeBtnActive]}
                    onPress={() => setForm((f) => ({ ...f, shopType: t }))}
                  >
                    <Text style={[styles.typeTxt, form.shopType === t && { color: COLORS.orangeHover }]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.lbl}>Phone</Text>
              <TextInput
                style={styles.input}
                keyboardType="phone-pad"
                value={form.phone}
                onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))}
              />

              <Text style={styles.lbl}>Area</Text>
              <TextInput
                style={styles.input}
                value={form.area}
                onChangeText={(v) => setForm((f) => ({ ...f, area: v }))}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 5 }}>
                {AREA_OPTIONS.map((a) => (
                  <TouchableOpacity
                    key={a}
                    style={[styles.chip, form.area === a && styles.chipActive]}
                    onPress={() => setForm((f) => ({ ...f, area: a }))}
                  >
                    <Text style={[styles.chipTxt, form.area === a && styles.chipTxtActive]}>{a}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.lbl}>Address</Text>
              <TextInput
                style={styles.input}
                value={form.address}
                onChangeText={(v) => setForm((f) => ({ ...f, address: v }))}
              />
            </ScrollView>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <TouchableOpacity style={styles.editBtn} onPress={() => setModalOpen(false)}>
                <Text style={styles.editTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                <Text style={styles.saveBtnTxt}>{saving ? 'Saving...' : 'Save Shop'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  filterCard: {
    ...CARD_BASE,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    gap: 10,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    marginRight: 6,
  },
  chipActive: { backgroundColor: COLORS.navyPrimary, borderColor: COLORS.navyPrimary },
  chipTxt: { fontSize: 11.5, fontWeight: '600', color: COLORS.textSecondary },
  chipTxtActive: { color: COLORS.white },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.orangePrimary,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: RADII.sm,
  },
  addBtnTxt: { color: COLORS.navyPrimary, fontSize: 12, fontWeight: '700' },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchWrap: {
    flex: 1,
    height: 40,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.navyPrimary },
  inactiveToggle: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    justifyContent: 'center',
  },
  inactiveToggleActive: { backgroundColor: COLORS.navyPrimary, borderColor: COLORS.navyPrimary },
  inactiveTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.navyPrimary },
  errBox: { backgroundColor: COLORS.dangerBg, borderRadius: RADII.md, padding: 10, marginHorizontal: 16, marginTop: 10 },
  errTxt: { color: COLORS.dangerText, fontSize: 12.5, fontWeight: '600' },
  noticeBox: { backgroundColor: COLORS.successBg, borderRadius: RADII.md, padding: 10, marginHorizontal: 16, marginTop: 10 },
  noticeTxt: { color: COLORS.successText, fontSize: 12.5, fontWeight: '600' },
  card: {
    ...CARD_BASE,
    padding: 14,
    marginHorizontal: 4,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 5 },
  shopName: { flex: 1, fontSize: 14, fontWeight: '700', color: COLORS.navyPrimary },
  metaTxt: { fontSize: 12, color: COLORS.textSecondary },
  addrTxt: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 3 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
  },
  editTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navyPrimary },
  delBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.danger,
  },
  restoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.success,
  },
  saveBtn: {
    height: 34,
    paddingHorizontal: 16,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.orangePrimary,
    justifyContent: 'center',
  },
  saveBtnTxt: { color: COLORS.navyPrimary, fontSize: 12, fontWeight: '700' },
  btnWhite: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(23, 43, 77, 0.55)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: COLORS.bgCard, borderRadius: RADII.lg, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.navyPrimary, marginBottom: 8 },
  lbl: { fontSize: 12, fontWeight: '600', color: COLORS.navyPrimary, marginBottom: 4, marginTop: 8 },
  input: {
    height: 42,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: 12,
    fontSize: 13.5,
    color: COLORS.navyPrimary,
  },
  typeBtn: {
    flex: 1,
    height: 38,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnActive: { backgroundColor: COLORS.orangeLight, borderColor: COLORS.orangePrimary },
  typeTxt: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
});
