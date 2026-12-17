import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createShop, listShops } from '../api/parcelApi';
import { AREA_OPTIONS, COLORS, RADII } from '../theme/theme';

export default function ShopSelectorField({
  label,
  value,
  shopType = 'PICKUP',
  placeholder = 'Search or select shop...',
  required = false,
  onSelectShop,
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState(value || '');
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState('');
  const [newShop, setNewShop] = useState({
    name: '',
    shopType,
    phone: '',
    area: '',
    address: '',
  });

  useEffect(() => {
    if (!pickerOpen) return;
    let active = true;
    const t = setTimeout(() => {
      setLoading(true);
      listShops(query, { type: shopType })
        .then((rows) => {
          if (active) setShops(rows);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [pickerOpen, query, shopType]);

  function openPicker() {
    setQuery(value || '');
    setPickerOpen(true);
  }

  function openAddShop() {
    setPickerOpen(false);
    setAddError('');
    setNewShop({
      name: (query || value || '').trim(),
      shopType,
      phone: '',
      area: '',
      address: '',
    });
    setAddOpen(true);
  }

  async function handleSaveNewShop() {
    if (!newShop.name.trim()) {
      setAddError('Shop name is required.');
      return;
    }
    setSaving(true);
    setAddError('');
    try {
      const created = await createShop({
        name: newShop.name.trim(),
        shopType: newShop.shopType,
        phone: newShop.phone.trim() || null,
        area: newShop.area.trim() || null,
        address: newShop.address.trim() || null,
      });
      onSelectShop(created, false);
      setAddOpen(false);
    } catch (err) {
      setAddError(err.message || 'Failed to add shop.');
    } finally {
      setSaving(false);
    }
  }

  const trimmed = (query || '').trim();
  const hasExact = shops.some((s) => s.name.toLowerCase() === trimmed.toLowerCase());

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>
        {label} {required ? '*' : ''}
      </Text>

      <TouchableOpacity style={styles.selectorBtn} onPress={openPicker} activeOpacity={0.8}>
        <Ionicons name="storefront-outline" size={16} color={COLORS.orangePrimary} />
        <Text style={[styles.selectorVal, !value && styles.placeholder]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
      </TouchableOpacity>

      {/* Searchable Shop Modal */}
      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <TouchableOpacity onPress={() => setPickerOpen(false)} style={styles.iconBtn}>
                <Ionicons name="close" size={18} color={COLORS.navyPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={15} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Type shop name or area..."
                placeholderTextColor={COLORS.textMuted}
                value={query}
                onChangeText={(txt) => {
                  setQuery(txt);
                  onSelectShop({ name: txt, phone: '', area: '', address: '' }, true);
                }}
                autoFocus
              />
              {query ? (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            {loading && shops.length === 0 ? (
              <View style={styles.centerEmpty}>
                <ActivityIndicator color={COLORS.orangePrimary} />
              </View>
            ) : (
              <FlatList
                data={shops}
                keyExtractor={(item) => String(item.id)}
                style={styles.list}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>No matching shop found.</Text>
                }
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.row}
                    onPress={() => {
                      onSelectShop(item, false);
                      setPickerOpen(false);
                    }}
                  >
                    <View style={styles.rowLeft}>
                      <Ionicons name="storefront" size={15} color={COLORS.orangePrimary} />
                      <View>
                        <Text style={styles.rowName}>{item.name}</Text>
                        {item.area || item.phone ? (
                          <Text style={styles.rowMeta}>
                            {[item.area, item.phone].filter(Boolean).join(' • ')}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={15} color={COLORS.textMuted} />
                  </TouchableOpacity>
                )}
              />
            )}

            {!hasExact ? (
              <TouchableOpacity style={styles.addRowBtn} onPress={openAddShop}>
                <Ionicons name="add-circle" size={17} color={COLORS.orangeHover} />
                <Text style={styles.addRowText}>
                  + Add new shop{trimmed ? ` "${trimmed}"` : ''}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Inline Add Shop Modal */}
      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.backdropCenter}>
          <View style={styles.addCard}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Add New Shop</Text>
              <TouchableOpacity onPress={() => setAddOpen(false)} style={styles.iconBtn}>
                <Ionicons name="close" size={18} color={COLORS.navyPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              {addError ? (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{addError}</Text>
                </View>
              ) : null}

              <Text style={styles.modalLbl}>Shop Name *</Text>
              <TextInput
                style={styles.modalInput}
                value={newShop.name}
                onChangeText={(v) => setNewShop((s) => ({ ...s, name: v }))}
                placeholder="Shop name"
              />

              <Text style={styles.modalLbl}>Shop Type *</Text>
              <View style={styles.segRow}>
                {['PICKUP', 'DELIVERY', 'BOTH'].map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.segPill, newShop.shopType === t && styles.segActive]}
                    onPress={() => setNewShop((s) => ({ ...s, shopType: t }))}
                  >
                    <Text style={[styles.segTxt, newShop.shopType === t && styles.segTxtActive]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalLbl}>Phone</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="phone-pad"
                value={newShop.phone}
                onChangeText={(v) => setNewShop((s) => ({ ...s, phone: v }))}
                placeholder="e.g., 9876543210"
              />

              <Text style={styles.modalLbl}>Area</Text>
              <TextInput
                style={styles.modalInput}
                value={newShop.area}
                onChangeText={(v) => setNewShop((s) => ({ ...s, area: v }))}
                placeholder="e.g., Omalur"
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                {AREA_OPTIONS.map((a) => (
                  <TouchableOpacity
                    key={a}
                    style={[styles.miniChip, newShop.area === a && styles.miniChipActive]}
                    onPress={() => setNewShop((s) => ({ ...s, area: a }))}
                  >
                    <Text style={[styles.miniChipTxt, newShop.area === a && styles.miniChipTxtActive]}>
                      {a}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.modalLbl}>Address</Text>
              <TextInput
                style={styles.modalInput}
                value={newShop.address}
                onChangeText={(v) => setNewShop((s) => ({ ...s, address: v }))}
                placeholder="Door no, street, landmark"
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddOpen(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveNewShop} disabled={saving}>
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
  fieldWrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navyPrimary,
    marginBottom: 4,
  },
  selectorBtn: {
    height: 44,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectorVal: {
    flex: 1,
    fontSize: 14,
    color: COLORS.navyPrimary,
    fontWeight: '600',
  },
  placeholder: {
    color: COLORS.textMuted,
    fontWeight: '400',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 33, 58, 0.48)',
    justifyContent: 'flex-end',
  },
  backdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(16, 33, 58, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    backgroundColor: COLORS.bgCard,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    maxHeight: '78%',
  },
  addCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: 16,
    padding: 16,
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyPrimary,
  },
  iconBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: COLORS.bgInput,
  },
  searchBox: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgInput,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.navyPrimary,
  },
  list: {
    maxHeight: 280,
  },
  centerEmpty: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 20,
    color: COLORS.textSecondary,
    fontSize: 12.5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  rowName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
  rowMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  addRowBtn: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.orangePrimary,
    backgroundColor: COLORS.orangeLight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  addRowText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.orangeHover,
  },
  modalLbl: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navyPrimary,
    marginBottom: 4,
    marginTop: 6,
  },
  modalInput: {
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgInput,
    paddingHorizontal: 10,
    fontSize: 13,
    color: COLORS.navyPrimary,
  },
  segRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segPill: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segActive: {
    backgroundColor: COLORS.orangeLight,
    borderColor: COLORS.orangePrimary,
  },
  segTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segTxtActive: {
    color: COLORS.orangeHover,
  },
  miniChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgInput,
    marginRight: 6,
    marginTop: 6,
  },
  miniChipActive: {
    backgroundColor: COLORS.navyPrimary,
    borderColor: COLORS.navyPrimary,
  },
  miniChipTxt: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  miniChipTxtActive: {
    color: '#fff',
  },
  errBox: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: 8,
    padding: 8,
    marginBottom: 6,
  },
  errText: {
    color: COLORS.danger,
    fontSize: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  cancelBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.navyPrimary,
  },
  saveBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: RADII.md,
    backgroundColor: COLORS.orangePrimary,
    justifyContent: 'center',
  },
  saveBtnTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
});
