import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getCompanySettings, updateCompanySettings } from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';
import ProfileScreen from './ProfileScreen';

export default function SettingsScreen({ user, onUserUpdated, onLogout }) {
  const [subTab, setSubTab] = useState('company'); // 'company' | 'profile'
  const [form, setForm] = useState({
    companyName: '',
    tagline: '',
    phone: '',
    email: '',
    address: '',
    gstNo: '',
    receiptHeader: '',
    receiptFooter: '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    getCompanySettings()
      .then((cs) => {
        if (cs) setForm(cs);
      })
      .catch(() => {});
  }, []);

  async function handleSave() {
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const updated = await updateCompanySettings(form);
      setForm(updated);
      setMsg('Company settings updated.');
    } catch (e) {
      setErr(e.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.segBar}>
        <View style={styles.segWrap}>
          <TouchableOpacity
            style={[styles.segBtn, subTab === 'company' && styles.segBtnActive]}
            onPress={() => setSubTab('company')}
          >
            <Text style={[styles.segTxt, subTab === 'company' && styles.segTxtActive]}>Company & Receipt</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, subTab === 'profile' && styles.segBtnActive]}
            onPress={() => setSubTab('profile')}
          >
            <Text style={[styles.segTxt, subTab === 'profile' && styles.segTxtActive]}>Admin Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      {subTab === 'profile' ? (
        <ProfileScreen user={user} onUserUpdated={onUserUpdated} onLogout={onLogout} />
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 10 }}>
          {msg ? <Text style={styles.okBox}>{msg}</Text> : null}
          {err ? <Text style={styles.errBox}>{err}</Text> : null}

          <View style={styles.card}>
            <Text style={styles.label}>Company Name *</Text>
            <TextInput style={styles.input} value={form.companyName} onChangeText={(v) => setForm({ ...form, companyName: v })} />

            <Text style={styles.label}>Tagline</Text>
            <TextInput style={styles.input} value={form.tagline} onChangeText={(v) => setForm({ ...form, tagline: v })} />

            <Text style={styles.label}>Phone</Text>
            <TextInput style={styles.input} value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />

            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />

            <Text style={styles.label}>Address</Text>
            <TextInput style={styles.input} value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />

            <Text style={styles.label}>Receipt Header</Text>
            <TextInput style={styles.input} value={form.receiptHeader} onChangeText={(v) => setForm({ ...form, receiptHeader: v })} />

            <Text style={styles.label}>Receipt Footer</Text>
            <TextInput style={[styles.input, { height: 72, textAlignVertical: 'top', paddingTop: 10 }]} multiline value={form.receiptFooter} onChangeText={(v) => setForm({ ...form, receiptFooter: v })} />

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator color={COLORS.onPrimary} /> : <Text style={styles.saveTxt}>Save Company Settings</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  segBar: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  segWrap: { flexDirection: 'row', backgroundColor: COLORS.surfaceVariant, borderRadius: RADII.md, padding: 4, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: RADII.sm, alignItems: 'center' },
  segBtnActive: { backgroundColor: COLORS.secondary },
  segTxt: { fontSize: 12.5, fontWeight: '600', color: COLORS.onSurfaceVariant },
  segTxtActive: { color: COLORS.onSecondary },
  okBox: { backgroundColor: COLORS.successContainer, color: COLORS.onSuccessContainer, padding: 10, borderRadius: RADII.md },
  errBox: { backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer, padding: 10, borderRadius: RADII.md },
  card: { backgroundColor: COLORS.surface, borderRadius: RADII.lg, borderWidth: 1, borderColor: COLORS.outlineVariant, padding: 16, gap: 8 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  input: { borderWidth: 1, borderColor: COLORS.outlineVariant, borderRadius: RADII.md, paddingHorizontal: 12, height: 44, color: COLORS.onSurface },
  saveBtn: { marginTop: 8, backgroundColor: COLORS.primary, borderRadius: RADII.md, paddingVertical: 13, alignItems: 'center' },
  saveTxt: { fontSize: 14, fontWeight: '700', color: COLORS.onPrimary },
});
