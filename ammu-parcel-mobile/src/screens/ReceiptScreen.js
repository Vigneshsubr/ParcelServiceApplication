import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getParcel, listParcels, photoFullUrl } from '../api/parcelApi';
import { TruckLoader } from '../components/CourierTruckBadge';
import ParcelQrCode from '../components/ParcelQrCode';
import PhonePromptModal from '../components/PhonePromptModal';
import StatusBadge from '../components/StatusBadge';
import { CARD_BASE, COLORS, RADII } from '../theme/theme';
import {
  buildSingleReceiptHtml,
  extractTenDigitPhone,
  formatBookedDateTime,
  formatShortDate,
  openWhatsAppForParcel,
  printHtmlDocument,
  shareHtmlAsPdf,
} from '../utils/parcelReceipt';

export default function ReceiptScreen({ initialParcelNo }) {
  const [lookupNo, setLookupNo] = useState(initialParcelNo || 'P001');
  const [recentParcels, setRecentParcels] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [parcel, setParcel] = useState(null);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [phonePromptParcel, setPhonePromptParcel] = useState(null);
  const [sharingPdf, setSharingPdf] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadParcel = useCallback(async (parcelNo) => {
    const clean = (parcelNo || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await getParcel(clean);
      setParcel(data);
      setLookupNo(data.parcelNo);
      setWhatsappPhone(data.senderPhone || '');
    } catch (err) {
      setParcel(null);
      setError(err.message || 'Parcel not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    listParcels()
      .then((rows) => {
        setRecentParcels(rows);
        loadParcel(initialParcelNo || rows[0]?.parcelNo || 'P001');
      })
      .catch(() => loadParcel(initialParcelNo || 'P001'));
  }, [initialParcelNo, loadParcel]);

  function handleWhatsApp() {
    if (!parcel) return;
    const validPhone = extractTenDigitPhone(whatsappPhone || parcel.senderPhone);
    if (!validPhone) {
      setPhonePromptParcel(parcel);
      return;
    }
    openWhatsAppForParcel(parcel, validPhone);
  }

  async function handleSharePdf() {
    if (!parcel) return;
    setSharingPdf(true);
    try {
      await shareHtmlAsPdf(buildSingleReceiptHtml(parcel), `${parcel.parcelNo} Receipt`);
    } catch (err) {
      setError(err.message || 'Failed to generate PDF.');
    } finally {
      setSharingPdf(false);
    }
  }

  const stepIndex = parcel
    ? parcel.status === 'DELIVERED' || parcel.status === 'RETURNED'
      ? 2
      : parcel.status === 'OUT'
        ? 1
        : 0
    : 0;

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Compact Lookup Bar */}
      <View style={styles.lookupCard}>
        <View style={styles.findRow}>
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={14} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Parcel No (e.g., P001)"
              autoCapitalize="characters"
              value={lookupNo}
              onChangeText={setLookupNo}
              onSubmitEditing={() => loadParcel(lookupNo)}
            />
          </View>
          <TouchableOpacity style={styles.findBtn} onPress={() => loadParcel(lookupNo)}>
            <Text style={styles.findBtnTxt}>Find</Text>
          </TouchableOpacity>
          {recentParcels.length > 0 ? (
            <TouchableOpacity style={styles.recentBtn} onPress={() => setPickerOpen(true)}>
              <Ionicons name="list-outline" size={16} color={COLORS.navyPrimary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={[styles.searchWrap, { marginTop: 8 }]}>
          <Ionicons name="call-outline" size={14} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            keyboardType="phone-pad"
            maxLength={10}
            placeholder="10-digit WhatsApp mobile"
            value={whatsappPhone}
            onChangeText={(txt) => setWhatsappPhone(txt.replace(/\D/g, '').slice(0, 10))}
          />
        </View>
      </View>

      {error ? (
        <View style={styles.errBox}>
          <Text style={styles.errTxt}>{error}</Text>
        </View>
      ) : null}

      {loading ? <TruckLoader label="Loading parcel receipt..." /> : null}

      {parcel ? (
        <View style={styles.waybillCard}>
          {/* Navy + Orange Header */}
          <View style={styles.banner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>AMMU PARCEL SERVICE • WAYBILL</Text>
              <Text style={styles.bannerTitle}>Parcel Receipt</Text>
              <Text style={styles.bannerDate}>
                Booked: {formatBookedDateTime(parcel.bookedDate)}
                {parcel.deliveredDate ? ` • Del: ${formatShortDate(parcel.deliveredDate)}` : ''}
              </Text>
            </View>
            <View style={styles.idBox}>
              <Text style={styles.idNo}>{parcel.parcelNo}</Text>
              <StatusBadge value={parcel.status} />
            </View>
          </View>

          <View style={styles.body}>
            {/* Compact Tracking Stepper */}
            <View style={styles.trackBox}>
              <View style={styles.trackBar}>
                <View
                  style={[
                    styles.trackFill,
                    {
                      width: stepIndex === 0 ? '20%' : stepIndex === 1 ? '60%' : '100%',
                      backgroundColor: parcel.status === 'RETURNED' ? COLORS.danger : COLORS.orangePrimary,
                    },
                  ]}
                />
              </View>
              <View style={styles.trackLabels}>
                <Text style={styles.trackLbl}>Booked</Text>
                <Text style={styles.trackLbl}>Out</Text>
                <Text style={styles.trackLbl}>
                  {parcel.status === 'RETURNED' ? 'Returned' : 'Delivered'}
                </Text>
              </View>
            </View>

            {/* From / To Cards */}
            <View style={styles.row2}>
              <View style={styles.partyBox}>
                <Text style={styles.partyHead}>FROM (PICKUP)</Text>
                <Text style={styles.partyName}>{parcel.shopName}</Text>
                <Text style={styles.partyMeta}>
                  By: {parcel.broughtBy || 'Shop'} • {parcel.senderPhone || '—'}
                </Text>
              </View>
              <View style={styles.partyBox}>
                <Text style={styles.partyHead}>TO (DELIVERY)</Text>
                <Text style={styles.partyName}>{parcel.deliveryShop || parcel.area}</Text>
                <Text style={styles.partyMeta}>
                  {parcel.receiverAddr} • {parcel.area}
                </Text>
              </View>
            </View>

            {/* Metrics */}
            <View style={styles.metricsRow}>
              <View style={styles.mCell}>
                <Text style={styles.mLbl}>BOXES</Text>
                <Text style={styles.mVal}>{parcel.boxCount}</Text>
              </View>
              <View style={styles.mCell}>
                <Text style={styles.mLbl}>STAFF</Text>
                <Text style={styles.mVal} numberOfLines={1}>
                  {parcel.deliveryBoy || 'Unassigned'}
                </Text>
              </View>
              <View style={styles.mCell}>
                <Text style={styles.mLbl}>PAYMENT</Text>
                <Text style={styles.mVal}>
                  {parcel.paymentType}
                  {parcel.paymentMode ? ` (${parcel.paymentMode})` : ''}
                </Text>
              </View>
              <View style={[styles.mCell, styles.mAmtCell]}>
                <Text style={[styles.mLbl, { color: COLORS.onPrimaryContainer }]}>FREIGHT</Text>
                <Text style={styles.mAmtVal}>₹{Number(parcel.amount).toFixed(2)}</Text>
              </View>
            </View>

            {parcel.photoUrl ? (
              <Image source={{ uri: photoFullUrl(parcel.photoUrl) }} style={styles.photoPreview} />
            ) : null}

            {/* QR Code + Actions */}
            <View style={styles.footer}>
              <View style={styles.qrRow}>
                <ParcelQrCode parcel={parcel} size={70} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.qrTag}>{parcel.parcelNo} • QR VERIFIED</Text>
                  <Text style={styles.qrHint}>Scan QR code to view receipt &amp; booking details</Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.secBtn}
                  onPress={() => printHtmlDocument(buildSingleReceiptHtml(parcel))}
                >
                  <Ionicons name="print-outline" size={14} color={COLORS.navyPrimary} />
                  <Text style={styles.secBtnTxt}>Print</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secBtn}
                  disabled={sharingPdf}
                  onPress={handleSharePdf}
                >
                  <Ionicons name="share-outline" size={14} color={COLORS.navyPrimary} />
                  <Text style={styles.secBtnTxt}>{sharingPdf ? 'PDF...' : 'Share PDF'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.waBtn} onPress={handleWhatsApp}>
                  <Ionicons name="logo-whatsapp" size={14} color="#fff" />
                  <Text style={styles.waBtnTxt}>Send on WhatsApp</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {/* Recent Parcel Picker Modal */}
      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Select Parcel</Text>
              <TouchableOpacity onPress={() => setPickerOpen(false)}>
                <Ionicons name="close" size={20} color={COLORS.navyPrimary} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={recentParcels}
              keyExtractor={(item) => item.parcelNo}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.pickRow}
                  onPress={() => {
                    setPickerOpen(false);
                    loadParcel(item.parcelNo);
                  }}
                >
                  <Text style={styles.pickNo}>{item.parcelNo}</Text>
                  <Text style={styles.pickMeta} numberOfLines={1}>
                    {item.shopName} • {item.area}
                  </Text>
                  <StatusBadge value={item.status} />
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <PhonePromptModal
        parcel={phonePromptParcel}
        onClose={() => setPhonePromptParcel(null)}
        onSaved={(updated) => {
          setParcel(updated);
          setWhatsappPhone(updated.senderPhone || '');
          setRecentParcels((prev) =>
            prev.map((row) => (row.parcelNo === updated.parcelNo ? updated : row))
          );
          setPhonePromptParcel(null);
          openWhatsAppForParcel(updated, updated.senderPhone);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  lookupCard: {
    ...CARD_BASE,
    padding: 12,
  },
  findRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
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
  findBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: RADII.md,
    backgroundColor: COLORS.orangePrimary,
    justifyContent: 'center',
  },
  findBtnTxt: { color: COLORS.navyPrimary, fontSize: 13, fontWeight: '700' },
  recentBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errBox: { backgroundColor: COLORS.dangerBg, borderRadius: RADII.md, padding: 12 },
  errTxt: { color: COLORS.dangerText, fontSize: 12.5, fontWeight: '600' },
  waybillCard: {
    ...CARD_BASE,
    overflow: 'hidden',
  },
  banner: {
    backgroundColor: COLORS.navyPrimary,
    padding: 16,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.orangePrimary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kicker: { fontSize: 10, fontWeight: '700', color: COLORS.orangePrimary, letterSpacing: 0.7 },
  bannerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.white, marginVertical: 2 },
  bannerDate: { fontSize: 11.5, color: COLORS.surfaceVariant },
  idBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    gap: 4,
  },
  idNo: { fontSize: 15, fontWeight: '700', color: COLORS.navyPrimary },
  body: { padding: 16, gap: 12 },
  trackBox: {
    backgroundColor: COLORS.bgMain,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
  },
  trackBar: { height: 6, backgroundColor: COLORS.border, borderRadius: RADII.full, overflow: 'hidden', marginBottom: 6 },
  trackFill: { height: '100%', borderRadius: RADII.full },
  trackLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  trackLbl: { fontSize: 11, fontWeight: '700', color: COLORS.navyPrimary },
  row2: { flexDirection: 'row', gap: 10 },
  partyBox: {
    flex: 1,
    backgroundColor: COLORS.bgMain,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
  },
  partyHead: { fontSize: 10, fontWeight: '700', color: COLORS.orangeHover, marginBottom: 3 },
  partyName: { fontSize: 13, fontWeight: '700', color: COLORS.navyPrimary, marginBottom: 2 },
  partyMeta: { fontSize: 11.5, color: COLORS.textSecondary, lineHeight: 16 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mCell: {
    width: '48.5%',
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  mLbl: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  mVal: { fontSize: 13, fontWeight: '700', color: COLORS.navyPrimary, marginTop: 2 },
  mAmtCell: { backgroundColor: COLORS.orangePrimary, borderColor: COLORS.orangePrimary },
  mAmtVal: { fontSize: 16, fontWeight: '700', color: COLORS.navyPrimary, marginTop: 2 },
  photoPreview: { width: '100%', height: 160, borderRadius: RADII.md, backgroundColor: COLORS.bgMain },
  footer: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12, gap: 12 },
  qrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.bgMain,
    padding: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qrTag: { fontSize: 12.5, fontWeight: '700', color: COLORS.navyPrimary },
  qrHint: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  secBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 38,
    paddingHorizontal: 13,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  secBtnTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.navyPrimary },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.whatsapp,
  },
  waBtnTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.white },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(23, 43, 77, 0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: COLORS.bgCard,
    borderTopLeftRadius: RADII.lg,
    borderTopRightRadius: RADII.lg,
    padding: 18,
    maxHeight: '70%',
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.navyPrimary },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickNo: { fontSize: 13, fontWeight: '700', color: COLORS.navyPrimary, width: 52 },
  pickMeta: { flex: 1, fontSize: 12.5, color: COLORS.textSecondary },
});
