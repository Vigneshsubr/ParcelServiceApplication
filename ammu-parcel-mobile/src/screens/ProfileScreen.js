import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { changePassword, updateProfile } from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';

export default function ProfileScreen({ user, onUserUpdated, onLogout }) {
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: user?.address || '',
    vehicleNo: user?.vehicleNo || '',
  });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function handleSaveProfile() {
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const updated = await updateProfile(form);
      onUserUpdated?.(updated);
      setMsg('Profile updated successfully.');
    } catch (e) {
      setErr(e.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordUpdate() {
    setMsg('');
    setErr('');
    if (!pwd.currentPassword || !pwd.newPassword) {
      setErr('Current and new passwords are required.');
      return;
    }
    if (pwd.newPassword !== pwd.confirm) {
      setErr('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await changePassword({
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      });
      setPwd({ currentPassword: '', newPassword: '', confirm: '' });
      setMsg(res.message || 'Password updated.');
    } catch (e) {
      setErr(e.message || 'Password change failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.profileBanner}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user?.fullName || 'U').slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user?.fullName || user?.username}</Text>
          <Text style={styles.role}>{user?.role} • @{user?.username}</Text>
        </View>
      </View>

      {msg ? <Text style={styles.okBox}>{msg}</Text> : null}
      {err ? <Text style={styles.errBox}>{err}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Account Details</Text>
        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={form.fullName} onChangeText={(v) => setForm({ ...form, fullName: v })} />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput style={styles.input} keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />

        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />

        <Text style={styles.label}>Address</Text>
        <TextInput style={styles.input} value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />

        {user?.role === 'STAFF' && (
          <>
            <Text style={styles.label}>Vehicle No</Text>
            <TextInput style={styles.input} value={form.vehicleNo} onChangeText={(v) => setForm({ ...form, vehicleNo: v })} />
          </>
        )}

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveProfile} disabled={saving}>
          {saving ? <ActivityIndicator color={COLORS.onPrimary} /> : <Text style={styles.primaryText}>Save Profile</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Change Password</Text>
        <Text style={styles.label}>Current Password</Text>
        <TextInput style={styles.input} secureTextEntry value={pwd.currentPassword} onChangeText={(v) => setPwd({ ...pwd, currentPassword: v })} />
        <Text style={styles.label}>New Password</Text>
        <TextInput style={styles.input} secureTextEntry value={pwd.newPassword} onChangeText={(v) => setPwd({ ...pwd, newPassword: v })} />
        <Text style={styles.label}>Confirm New Password</Text>
        <TextInput style={styles.input} secureTextEntry value={pwd.confirm} onChangeText={(v) => setPwd({ ...pwd, confirm: v })} />
        <TouchableOpacity style={styles.secondaryBtn} onPress={handlePasswordUpdate} disabled={saving}>
          <Text style={styles.secondaryText}>Update Password</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
        <MaterialCommunityIcons name="logout" size={18} color={COLORS.onErrorContainer} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 14, paddingBottom: 30 },
  profileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 16,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: COLORS.onPrimaryContainer },
  name: { fontSize: 17, fontWeight: '700', color: COLORS.onSurface },
  role: { fontSize: 12.5, color: COLORS.onSurfaceVariant, marginTop: 2 },
  okBox: { backgroundColor: COLORS.successContainer, color: COLORS.onSuccessContainer, padding: 10, borderRadius: RADII.md, fontSize: 13 },
  errBox: { backgroundColor: COLORS.errorContainer, color: COLORS.onErrorContainer, padding: 10, borderRadius: RADII.md, fontSize: 13 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 16,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface, marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  input: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.onSurface,
    backgroundColor: COLORS.surface,
  },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryText: { fontSize: 14, fontWeight: '700', color: COLORS.onPrimary },
  secondaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryText: { fontSize: 14, fontWeight: '700', color: COLORS.onSecondary },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.errorContainer,
    borderRadius: RADII.md,
    paddingVertical: 13,
  },
  logoutText: { fontSize: 14, fontWeight: '700', color: COLORS.onErrorContainer },
});
