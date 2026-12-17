import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { createParcel, listAreas, uploadParcelPhoto } from '../api/parcelApi';
import PhonePromptModal from '../components/PhonePromptModal';
import ShopSelectorField from '../components/ShopSelectorField';
import { AREA_OPTIONS, CARD_BASE, COLORS, RADII, SHADOWS } from '../theme/theme';
import {
  buildSingleReceiptHtml,
  extractTenDigitPhone,
  formatBookedDateTime,
  openWhatsAppForParcel,
  shareHtmlAsPdf,
} from '../utils/parcelReceipt';

const PAYMENT_OPTIONS = [
  { id: 'PAID', title: 'PAID', desc: 'Collected now' },
  { id: 'TOPAY', title: 'TOPAY', desc: 'Collect at door' },
  { id: 'ACCOUNT', title: 'ACCOUNT', desc: 'Shop credit' },
];

const INITIAL_FORM = {
  shopName: '',
  deliveryShop: '',
  broughtBy: 'Shop',
  senderPhone: '',
  receiverAddr: '',
  area: '',
  boxCount: '1',
  amount: '',
  paymentType: 'TOPAY',
  paymentMode: '',
};

export default function AddParcelScreen({ onOpenReceipt }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [photoAsset, setPhotoAsset] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdParcel, setCreatedParcel] = useState(null);
  const [phonePromptParcel, setPhonePromptParcel] = useState(null);
  const [sharingPdf, setSharingPdf] = useState(false);
  const [areaRates, setAreaRates] = useState([]);
  const [manualAmt, setManualAmt] = useState(false);

  useEffect(() => {
    listAreas(false)
      .then((rows) => {
        if (Array.isArray(rows)) setAreaRates(rows);
      })
      .catch(() => {});
  }, []);

  function findRate(areaName) {
    const clean = (areaName || '').trim().toLowerCase();
    return clean ? areaRates.find((a) => a.name.toLowerCase() === clean) : null;
  }

  function updateField(field, value) {
    if (field === 'amount') {
      setManualAmt(true);
    }
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'area') {
        const rate = findRate(value);
        if (rate?.pricePerBox) {
          setManualAmt(false);
          const boxes = Math.max(1, Number(next.boxCount) || 1);
          next.amount = String((Number(rate.pricePerBox) * boxes).toFixed(2));
        }
      } else if (field === 'boxCount' && !manualAmt) {
        const rate = findRate(next.area);
        if (rate?.pricePerBox) {
          const boxes = Math.max(1, Number(value) || 1);
          next.amount = String((Number(rate.pricePerBox) * boxes).toFixed(2));
        }
      }
      return next;
    });
  }

  function handlePaymentType(type) {
    setForm((prev) => ({
      ...prev,
      paymentType: type,
      paymentMode: type === 'PAID' ? prev.paymentMode || 'CASH' : '',
    }));
  }

  async function pickPhoto(useCamera) {
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError('Camera permission is required to capture box photo.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.75,
        });
        if (!res.canceled && res.assets?.[0]) {
          setPhotoAsset(res.assets[0]);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setError('Gallery permission is required to select box photo.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.75,
        });
        if (!res.canceled && res.assets?.[0]) {
          setPhotoAsset(res.assets[0]);
        }
      }
    } catch (err) {
      setError(err.message || 'Could not pick photo.');
    }
  }

  async function handleSubmit() {
    setError('');
    setSubmitting(true);
    try {
      const matchedArea = findRate(form.area);
      const payload = {
        shopName: form.shopName.trim(),
        deliveryShop: form.deliveryShop.trim() || null,
        broughtBy: form.broughtBy.trim() || 'Shop',
        senderPhone: form.senderPhone.trim() || null,
        receiverAddr: form.receiverAddr.trim(),
        area: form.area.trim(),
        areaId: matchedArea?.id || null,
        boxCount: Number(form.boxCount) || 1,
        amount: Number(form.amount),
        paymentType: form.paymentType,
        paymentMode: form.paymentType === 'PAID' ? form.paymentMode : null,
      };
      let saved = await createParcel(payload);
      if (photoAsset) {
        saved = await uploadParcelPhoto(saved.parcelNo, photoAsset);
      }
      setCreatedParcel(saved);
      setForm(INITIAL_FORM);
      setPhotoAsset(null);
    } catch (err) {
      setError(err.message || 'Failed to create parcel.');
    } finally {
      setSubmitting(false);
    }
  }

  const parsedAmount = Number(form.amount || 0);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {error ? (
        <View style={styles.errBox}>
          <Text style={styles.errTxt}>{error}</Text>
          <TouchableOpacity onPress={() => setError('')}>
            <Ionicons name="close" size={16} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      ) : null}

      {createdParcel ? (
        <View style={styles.successBox}>
          <Text style={styles.successTitle}>
            Booked {createdParcel.parcelNo} • {createdParcel.shopName}
          </Text>
          <Text style={styles.successSub}>
            ₹{Number(createdParcel.amount).toFixed(2)} • {createdParcel.paymentType} •{' '}
            {formatBookedDateTime(createdParcel.bookedDate)}
          </Text>
          <View style={styles.successActions}>
            <TouchableOpacity
              style={styles.waBtn}
              onPress={() => {
                const valid10 = extractTenDigitPhone(createdParcel.senderPhone);
                if (!valid10) {
                  setPhonePromptParcel(createdParcel);
                  return;
                }
                openWhatsAppForParcel(createdParcel, valid10);
              }}
            >
              <Ionicons name="logo-whatsapp" size={14} color="#fff" />
              <Text style={styles.btnTxtWhite}>WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secBtn}
              disabled={sharingPdf}
              onPress={async () => {
                setSharingPdf(true);
                try {
                  await shareHtmlAsPdf(buildSingleReceiptHtml(createdParcel), `${createdParcel.parcelNo} Receipt`);
                } finally {
                  setSharingPdf(false);
                }
              }}
            >
              <Ionicons name="share-outline" size={14} color={COLORS.navyPrimary} />
              <Text style={styles.secBtnTxt}>{sharingPdf ? 'PDF...' : 'Share PDF'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.openBtn}
              onPress={() => onOpenReceipt(createdParcel.parcelNo)}
            >
              <Ionicons name="receipt-outline" size={14} color="#fff" />
              <Text style={styles.btnTxtWhite}>Receipt</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Section 1: Shop & Sender */}
      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={[styles.sectionIconBadge, { backgroundColor: COLORS.secondaryContainer }]}>
            <Ionicons name="storefront-outline" size={16} color={COLORS.onSecondaryContainer} />
          </View>
          <Text style={styles.sectionTitle}>Shop &amp; Sender</Text>
        </View>

        <ShopSelectorField
          label="Pickup Shop"
          value={form.shopName}
          shopType="PICKUP"
          placeholder="Search pickup shop..."
          required
          onSelectShop={(shop, isTyping = false) =>
            setForm((prev) => ({
              ...prev,
              shopName: shop.name,
              senderPhone: !isTyping && !prev.senderPhone && shop.phone ? shop.phone : prev.senderPhone,
            }))
          }
        />

        <ShopSelectorField
          label="Delivery Shop (optional)"
          value={form.deliveryShop}
          shopType="DELIVERY"
          placeholder="Search delivery shop..."
          onSelectShop={(shop, isTyping = false) =>
            setForm((prev) => ({
              ...prev,
              deliveryShop: shop.name,
              area: !isTyping && !prev.area && shop.area ? shop.area : prev.area,
              receiverAddr: !isTyping && !prev.receiverAddr && shop.address ? shop.address : prev.receiverAddr,
            }))
          }
        />

        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={styles.lbl}>Brought By</Text>
            <TextInput
              style={styles.input}
              placeholder="Shop / Person"
              value={form.broughtBy}
              onChangeText={(v) => updateField('broughtBy', v)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.lbl}>Sender Mobile</Text>
            <TextInput
              style={styles.input}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="9876543210"
              value={form.senderPhone}
              onChangeText={(v) => updateField('senderPhone', v)}
            />
          </View>
        </View>
      </View>

      {/* Section 2: Delivery & Charges */}
      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={[styles.sectionIconBadge, { backgroundColor: COLORS.orangeLight }]}>
            <Ionicons name="location-outline" size={16} color={COLORS.onPrimaryContainer} />
          </View>
          <Text style={styles.sectionTitle}>Delivery &amp; Charges</Text>
        </View>

        <Text style={styles.lbl}>Delivery Area *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Ammapet or Omalur"
          value={form.area}
          onChangeText={(v) => updateField('area', v)}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, marginBottom: 10 }}>
          {(areaRates.length > 0 ? areaRates.map((r) => r.name) : AREA_OPTIONS).map((a) => (
            <TouchableOpacity
              key={a}
              style={[styles.areaChip, form.area === a && styles.areaChipActive]}
              onPress={() => updateField('area', a)}
            >
              <Text style={[styles.areaChipTxt, form.area === a && styles.areaChipTxtActive]}>{a}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        {findRate(form.area)?.pricePerBox ? (
          <Text style={{ fontSize: 11.5, color: COLORS.primaryText, fontWeight: '600', marginBottom: 8 }}>
            Configured rate: ₹{Number(findRate(form.area).pricePerBox).toFixed(2)} / box
          </Text>
        ) : null}

        <Text style={styles.lbl}>Receiver Address *</Text>
        <TextInput
          style={[styles.input, { marginBottom: 10 }]}
          placeholder="Door No, Street, Landmark"
          value={form.receiverAddr}
          onChangeText={(v) => updateField('receiverAddr', v)}
        />

        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={styles.lbl}>Box Count *</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={form.boxCount}
              onChangeText={(v) => updateField('boxCount', v)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.lbl}>Freight Amount (₹) *</Text>
            <TextInput
              style={[styles.input, { fontWeight: '800' }]}
              keyboardType="decimal-pad"
              placeholder="150"
              value={form.amount}
              onChangeText={(v) => updateField('amount', v)}
            />
          </View>
        </View>

        <Text style={[styles.lbl, { marginTop: 10 }]}>Payment Type *</Text>
        <View style={styles.payRow}>
          {PAYMENT_OPTIONS.map((opt) => {
            const active = form.paymentType === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[styles.payCard, active && styles.payCardActive]}
                onPress={() => handlePaymentType(opt.id)}
              >
                <Text style={[styles.payTitle, active && styles.payTitleActive]}>{opt.title}</Text>
                <Text style={styles.payDesc}>{opt.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {form.paymentType === 'PAID' ? (
          <View style={{ marginTop: 10 }}>
            <Text style={styles.lbl}>Payment Mode *</Text>
            <View style={styles.row2}>
              {['CASH', 'UPI'].map((mode) => (
                <TouchableOpacity
                  key={mode}
                  style={[styles.modeBtn, form.paymentMode === mode && styles.modeBtnActive]}
                  onPress={() => updateField('paymentMode', mode)}
                >
                  <Text style={[styles.modeTxt, form.paymentMode === mode && styles.modeTxtActive]}>
                    {mode}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        <Text style={[styles.lbl, { marginTop: 12 }]}>Box Photo (optional)</Text>
        <View style={styles.photoRow}>
          <TouchableOpacity style={styles.photoBtn} onPress={() => pickPhoto(true)}>
            <Ionicons name="camera-outline" size={15} color={COLORS.navyPrimary} />
            <Text style={styles.photoBtnTxt}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.photoBtn} onPress={() => pickPhoto(false)}>
            <Ionicons name="images-outline" size={15} color={COLORS.navyPrimary} />
            <Text style={styles.photoBtnTxt}>Gallery</Text>
          </TouchableOpacity>
          {photoAsset ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Image source={{ uri: photoAsset.uri }} style={styles.thumb} />
              <TouchableOpacity onPress={() => setPhotoAsset(null)}>
                <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </View>

      {/* Summary & Submit */}
      <View style={styles.totalBar}>
        <Text style={styles.totalLbl}>Total Freight</Text>
        <Text style={styles.totalVal}>₹{parsedAmount > 0 ? parsedAmount.toFixed(2) : '0.00'}</Text>
      </View>

      <View style={styles.submitRow}>
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={() => {
            setForm(INITIAL_FORM);
            setPhotoAsset(null);
            setError('');
          }}
        >
          <Ionicons name="refresh" size={15} color={COLORS.navyPrimary} />
          <Text style={styles.clearTxt}>Clear</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bookBtn}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={COLORS.navyPrimary} />
          ) : (
            <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.navyPrimary} />
          )}
          <Text style={styles.bookTxt}>{submitting ? 'Booking...' : 'Confirm & Book Parcel'}</Text>
        </TouchableOpacity>
      </View>

      <PhonePromptModal
        parcel={phonePromptParcel}
        onClose={() => setPhonePromptParcel(null)}
        onSaved={(updated) => {
          setCreatedParcel(updated);
          setPhonePromptParcel(null);
          openWhatsAppForParcel(updated, updated.senderPhone);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  errBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADII.md,
    padding: 12,
  },
  errTxt: { flex: 1, color: COLORS.dangerText, fontSize: 12.5, fontWeight: '600' },
  successBox: {
    backgroundColor: COLORS.successBg,
    borderColor: '#86EFAC',
    borderWidth: 1,
    borderRadius: RADII.lg,
    padding: 14,
  },
  successTitle: { fontSize: 14, fontWeight: '700', color: COLORS.successText },
  successSub: { fontSize: 12, color: COLORS.navyPrimary, marginTop: 2, marginBottom: 10 },
  successActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.whatsapp,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: RADII.sm,
  },
  secBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: RADII.sm,
  },
  secBtnTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navyPrimary },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.navyPrimary,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: RADII.sm,
  },
  btnTxtWhite: { fontSize: 12, fontWeight: '700', color: COLORS.white },
  card: {
    ...CARD_BASE,
    padding: 16,
  },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sectionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.navyPrimary },
  row2: { flexDirection: 'row', gap: 10 },
  lbl: { fontSize: 12, fontWeight: '600', color: COLORS.navyPrimary, marginBottom: 5 },
  input: {
    height: 44,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.navyPrimary,
  },
  areaChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    backgroundColor: COLORS.bgMain,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 6,
  },
  areaChipActive: { backgroundColor: COLORS.navyPrimary, borderColor: COLORS.navyPrimary },
  areaChipTxt: { fontSize: 11.5, fontWeight: '600', color: COLORS.textSecondary },
  areaChipTxtActive: { color: COLORS.white },
  payRow: { flexDirection: 'row', gap: 8 },
  payCard: {
    flex: 1,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    padding: 10,
  },
  payCardActive: { backgroundColor: COLORS.orangeLight, borderColor: COLORS.orangePrimary, borderWidth: 1.5 },
  payTitle: { fontSize: 12.5, fontWeight: '700', color: COLORS.navyPrimary },
  payTitleActive: { color: COLORS.onPrimaryContainer },
  payDesc: { fontSize: 10.5, color: COLORS.textSecondary, marginTop: 2 },
  modeBtn: {
    flex: 1,
    height: 38,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeBtnActive: { backgroundColor: COLORS.orangeLight, borderColor: COLORS.orangePrimary, borderWidth: 1.5 },
  modeTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.textSecondary },
  modeTxtActive: { color: COLORS.onPrimaryContainer },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgMain,
  },
  photoBtnTxt: { fontSize: 12.5, fontWeight: '600', color: COLORS.navyPrimary },
  thumb: { width: 44, height: 44, borderRadius: RADII.sm, borderWidth: 1, borderColor: COLORS.border },
  totalBar: {
    backgroundColor: COLORS.navyPrimary,
    borderRadius: RADII.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  totalLbl: { color: COLORS.surfaceVariant, fontSize: 13, fontWeight: '600' },
  totalVal: { color: COLORS.orangePrimary, fontSize: 20, fontWeight: '700' },
  submitRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  clearBtn: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.navyPrimary },
  bookBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.orangePrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.floating,
  },
  bookTxt: { color: COLORS.navyPrimary, fontSize: 14, fontWeight: '700' },
});
