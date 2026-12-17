import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { updateParcelPhone } from '../api/parcelApi';
import { COLORS } from '../theme/theme';
import { extractTenDigitPhone } from '../utils/parcelReceipt';

export default function PhonePromptModal({ parcel, onClose, onSaved }) {
  const [phoneInput, setPhoneInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const digits = String(parcel?.senderPhone || '').replace(/\D/g, '');
    setPhoneInput(digits.slice(-10));
    setError('');
  }, [parcel]);

  if (!parcel) return null;

  async function handleSave() {
    const valid10 = extractTenDigitPhone(phoneInput);
    if (!valid10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const updated = await updateParcelPhone(parcel.parcelNo, valid10);
      onSaved(updated);
    } catch (err) {
      setError(err.message || 'Failed to save phone number.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={Boolean(parcel)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.head}>
            <View style={styles.titleRow}>
              <Ionicons name="logo-whatsapp" size={18} color={COLORS.whatsapp} />
              <Text style={styles.title}>WhatsApp Number Required</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={18} color={COLORS.navyPrimary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.sub}>
            Enter a 10-digit mobile number for parcel <Text style={styles.bold}>{parcel.parcelNo}</Text>{' '}
            ({parcel.shopName}) to save and open WhatsApp.
          </Text>

          {error ? (
            <View style={styles.errBox}>
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputRow}>
            <View style={styles.prefixPill}>
              <Text style={styles.prefixText}>+91</Text>
            </View>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="9876543210"
              placeholderTextColor={COLORS.textMuted}
              value={phoneInput}
              onChangeText={(txt) => setPhoneInput(txt.replace(/\D/g, '').slice(0, 10))}
            />
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={saving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="logo-whatsapp" size={15} color="#fff" />
              )}
              <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save & Send'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 33, 58, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.bgCard,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyPrimary,
  },
  closeBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: COLORS.bgInput,
  },
  sub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 18,
  },
  bold: {
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
  errBox: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
  errText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  prefixPill: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.bgInput,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  prefixText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgInput,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.navyPrimary,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.navyPrimary,
  },
  saveBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: COLORS.whatsapp,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  saveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
});
