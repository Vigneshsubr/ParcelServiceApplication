import { useCallback, useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getRouteSheet, listRoutes, updateRouteStops } from '../api/parcelApi';
import { TruckLoader } from '../components/CourierTruckBadge';
import StatusBadge from '../components/StatusBadge';
import { CARD_BASE, COLORS, RADII } from '../theme/theme';
import { buildRouteSheetHtml, shareHtmlAsPdf } from '../utils/parcelReceipt';

export default function RoutesScreen({ onOpenReceipt }) {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [driverName, setDriverName] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [stops, setStops] = useState([]);
  const [newStop, setNewStop] = useState('');
  const [sheetDate, setSheetDate] = useState('');
  const [sheet, setSheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSheet = useCallback((routeId, date = '') => {
    if (!routeId) return;
    getRouteSheet(routeId, date)
      .then((res) => {
        setSheet(res);
        setError('');
      })
      .catch((err) => setError(err.message || 'Failed to load route sheet.'));
  }, []);

  useEffect(() => {
    setLoading(true);
    listRoutes()
      .then((rows) => {
        setRoutes(rows);
        if (rows.length > 0) {
          const first = rows[0];
          setSelectedRouteId(first.id);
          setDriverName(first.driverName || '');
          setVehicleNo(first.vehicleNo || '');
          setStops((first.stops || []).map((s) => s.areaName));
          loadSheet(first.id, '');
        }
      })
      .catch((err) => setError(err.message || 'Failed to load routes.'))
      .finally(() => setLoading(false));
  }, [loadSheet]);

  function selectRoute(r) {
    setSelectedRouteId(r.id);
    setDriverName(r.driverName || '');
    setVehicleNo(r.vehicleNo || '');
    setStops((r.stops || []).map((s) => s.areaName));
    setNotice('');
    loadSheet(r.id, sheetDate);
  }

  function moveStop(idx, dir) {
    const next = idx + dir;
    if (next < 0 || next >= stops.length) return;
    const copy = [...stops];
    const tmp = copy[idx];
    copy[idx] = copy[next];
    copy[next] = tmp;
    setStops(copy);
  }

  function addStop() {
    const clean = newStop.trim();
    if (!clean) return;
    if (stops.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setError(`"${clean}" is already in this route.`);
      return;
    }
    setStops((prev) => [...prev, clean]);
    setNewStop('');
    setError('');
  }

  async function saveOrder() {
    if (!selectedRouteId || stops.length === 0) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateRouteStops(selectedRouteId, {
        driverName,
        vehicleNo,
        stops,
      });
      setRoutes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setStops((updated.stops || []).map((s) => s.areaName));
      setNotice('Stop order saved.');
      loadSheet(selectedRouteId, sheetDate);
    } catch (err) {
      setError(err.message || 'Failed to save route order.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
      {/* Route Selector Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {routes.map((r) => {
          const active = r.id === selectedRouteId;
          return (
            <TouchableOpacity
              key={r.id}
              style={[styles.routeTab, active && styles.routeTabActive]}
              onPress={() => selectRoute(r)}
            >
              <Ionicons name="git-branch" size={14} color={active ? '#fff' : COLORS.navyPrimary} />
              <Text style={[styles.routeTabTxt, active && { color: '#fff' }]}>{r.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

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

      {loading ? <TruckLoader label="Loading routes..." /> : null}

      {/* Editable Stops Card */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Editable Stop Order</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Driver"
            value={driverName}
            onChangeText={setDriverName}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Vehicle No"
            value={vehicleNo}
            onChangeText={setVehicleNo}
          />
        </View>

        {stops.map((areaName, idx) => (
          <View key={`${areaName}-${idx}`} style={styles.stopRow}>
            <View style={styles.stopNum}>
              <Text style={styles.stopNumTxt}>{idx + 1}</Text>
            </View>
            <Text style={styles.stopName}>{areaName}</Text>
            <TouchableOpacity onPress={() => moveStop(idx, -1)} disabled={idx === 0} style={styles.stepBtn}>
              <Ionicons name="arrow-up" size={14} color={idx === 0 ? COLORS.textMuted : COLORS.navyPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => moveStop(idx, 1)}
              disabled={idx === stops.length - 1}
              style={styles.stepBtn}
            >
              <Ionicons
                name="arrow-down"
                size={14}
                color={idx === stops.length - 1 ? COLORS.textMuted : COLORS.navyPrimary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setStops((prev) => prev.filter((_, i) => i !== idx))}
              style={styles.stepBtn}
            >
              <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        ))}

        <View style={{ flexDirection: 'row', gap: 7, marginTop: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Add area stop..."
            value={newStop}
            onChangeText={setNewStop}
          />
          <TouchableOpacity style={styles.secBtn} onPress={addStop}>
            <Text style={styles.secBtnTxt}>Add</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.saveOrderBtn} onPress={saveOrder} disabled={saving}>
          <Text style={styles.saveOrderTxt}>{saving ? 'Saving...' : 'Save Route Order'}</Text>
        </TouchableOpacity>
      </View>

      {/* Route Sheet Preview */}
      {sheet ? (
        <View style={styles.card}>
          <View style={styles.sheetHead}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Route Sheet ({sheet.route?.name})</Text>
              <Text style={styles.metaTxt}>
                {sheet.totalParcels} parcels • {sheet.totalBoxes} boxes • ₹
                {Number(sheet.totalAmount || 0).toFixed(2)}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.pdfBtn}
              onPress={() => shareHtmlAsPdf(buildRouteSheetHtml(sheet, sheetDate), 'Route Sheet')}
            >
              <Ionicons name="share-outline" size={14} color={COLORS.navyPrimary} />
              <Text style={styles.pdfBtnTxt}>PDF</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: 6, marginVertical: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Filter date YYYY-MM-DD (blank = active)"
              value={sheetDate}
              onChangeText={setSheetDate}
            />
            <TouchableOpacity style={styles.secBtn} onPress={() => loadSheet(selectedRouteId, sheetDate)}>
              <Text style={styles.secBtnTxt}>Load</Text>
            </TouchableOpacity>
          </View>

          {(sheet.stops || []).map((st) => (
            <View key={st.areaName} style={styles.stopBlock}>
              <Text style={styles.stopBlockHead}>
                #{st.stopOrder} {st.areaName} ({st.parcels?.length || 0})
              </Text>
              {!st.parcels?.length ? (
                <Text style={styles.emptyStop}>No parcels for this stop.</Text>
              ) : (
                st.parcels.map((p) => (
                  <TouchableOpacity
                    key={p.parcelNo}
                    style={styles.sheetParcelRow}
                    onPress={() => onOpenReceipt(p.parcelNo)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.parcelNo}>
                        {p.parcelNo} • {p.shopName}
                      </Text>
                      <Text style={styles.metaTxt}>{p.receiverAddr}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 2 }}>
                      <Text style={styles.amt}>₹{Number(p.amount).toFixed(0)}</Text>
                      <StatusBadge value={p.status} />
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 10 },
  routeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    marginRight: 7,
  },
  routeTabActive: { backgroundColor: COLORS.navyPrimary, borderColor: COLORS.navyPrimary },
  routeTabTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.navyPrimary },
  errBox: { backgroundColor: COLORS.dangerBg, borderRadius: RADII.md, padding: 10 },
  errTxt: { color: COLORS.dangerText, fontSize: 12.5, fontWeight: '600' },
  noticeBox: { backgroundColor: COLORS.successBg, borderRadius: RADII.md, padding: 10 },
  noticeTxt: { color: COLORS.successText, fontSize: 12.5, fontWeight: '600' },
  card: {
    ...CARD_BASE,
    padding: 16,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.navyPrimary, marginBottom: 8 },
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
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  stopNum: {
    width: 24,
    height: 24,
    borderRadius: RADII.full,
    backgroundColor: COLORS.navyPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumTxt: { color: COLORS.white, fontSize: 11.5, fontWeight: '700' },
  stopName: { flex: 1, fontSize: 13.5, fontWeight: '700', color: COLORS.navyPrimary },
  stepBtn: {
    padding: 7,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.bgMain,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secBtn: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    justifyContent: 'center',
  },
  secBtnTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.navyPrimary },
  saveOrderBtn: {
    marginTop: 12,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.orangePrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveOrderTxt: { color: COLORS.navyPrimary, fontSize: 13.5, fontWeight: '700' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaTxt: { fontSize: 12, color: COLORS.textSecondary },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.orangePrimary,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: RADII.sm,
  },
  pdfBtnTxt: { color: COLORS.navyPrimary, fontSize: 12, fontWeight: '700' },
  stopBlock: {
    marginTop: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  stopBlockHead: {
    backgroundColor: COLORS.secondaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.onSecondaryContainer,
  },
  emptyStop: { padding: 10, fontSize: 11.5, color: COLORS.textMuted },
  sheetParcelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  parcelNo: { fontSize: 12.5, fontWeight: '700', color: COLORS.navyPrimary },
  amt: { fontSize: 12.5, fontWeight: '800', color: COLORS.navyPrimary },
});
