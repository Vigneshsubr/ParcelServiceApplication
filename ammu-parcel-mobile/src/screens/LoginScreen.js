import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  forgotPassword,
  getApiBase,
  login,
  resetPassword,
  setApiBase,
  signupCustomer,
} from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';

const HERO_THUMB = require('../../assets/splash-courier-hero.jpg');

const ROLES = [
  { id: 'ADMIN', label: 'Admin' },
  { id: 'STAFF', label: 'Staff' },
  { id: 'CUSTOMER', label: 'Customer' },
];

export default function LoginScreen({
  initialMessage = '',
  initialMode = 'login',
  onBack,
  onLoginSuccess,
}) {
  const [mode, setMode] = useState(initialMode || 'login'); // 'login' | 'signup' | 'forgot'
  const [selectedRole, setSelectedRole] = useState('CUSTOMER');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Signup fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Forgot/reset fields
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [codePreview, setCodePreview] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Server URL config modal
  const [serverModal, setServerModal] = useState(false);
  const [serverInput, setServerInput] = useState(getApiBase());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialMessage);
  const [info, setInfo] = useState('');

  function handleSelectRole(roleId) {
    setSelectedRole(roleId);
    setError('');
  }

  async function handleLogin() {
    if (!identifier.trim()) {
      setError('Enter your phone number, email, or username.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const auth = await login(identifier.trim(), password, selectedRole);
      onLoginSuccess(auth);
    } catch (err) {
      setError(err.message || `Cannot reach server at ${getApiBase()}.`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignup() {
    if (!fullName.trim() || !phone.trim() || !password) {
      setError('Name, 10-digit phone number, and password are required.');
      return;
    }
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const auth = await signupCustomer({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        address: address.trim() || null,
        password,
      });
      onLoginSuccess(auth);
    } catch (err) {
      setError(err.message || 'Signup failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotOrReset() {
    setError('');
    setSubmitting(true);
    try {
      if (!codePreview) {
        const res = await forgotPassword(resetIdentifier.trim());
        setCodePreview(res.resetToken || '');
        setInfo(`${res.message} Code: ${res.resetToken}`);
      } else {
        await resetPassword({
          identifier: resetIdentifier.trim(),
          resetToken: resetCode.trim(),
          newPassword,
        });
        setCodePreview('');
        setResetCode('');
        setNewPassword('');
        setMode('login');
        setIdentifier(resetIdentifier.trim());
        setPassword('');
        setInfo('Password updated! Please sign in.');
      }
    } catch (err) {
      setError(err.message || 'Password reset error.');
    } finally {
      setSubmitting(false);
    }
  }

  const roleTitle = selectedRole.charAt(0) + selectedRole.slice(1).toLowerCase();

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Stitch Navy Rounded-Bottom Header */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.brandLeft}>
                {onBack ? (
                  <TouchableOpacity style={styles.serverBtn} onPress={onBack}>
                    <MaterialCommunityIcons name="arrow-left" size={18} color={COLORS.onSecondary} />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.brandIconBox}>
                    <MaterialCommunityIcons name="truck-delivery" size={20} color={COLORS.onPrimary} />
                  </View>
                )}
                <Text style={styles.brandName}>Ammu Parcel Service</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  style={styles.serverBtn}
                  onPress={() => {
                    setServerInput(getApiBase());
                    setServerModal(true);
                  }}
                >
                  <MaterialCommunityIcons name="server-network" size={18} color={COLORS.secondaryContainer} />
                </TouchableOpacity>
                <Image
                  source={HERO_THUMB}
                  style={{ width: 42, height: 42, borderRadius: RADII.md, borderWidth: 1, borderColor: 'rgba(249,115,22,0.4)' }}
                />
              </View>
            </View>

            <Text style={styles.heroTitle}>
              {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Reset Password'}
            </Text>
            <Text style={styles.heroSubtitle}>
              {mode === 'login'
                ? 'Select your role to access your Ammu Parcel workspace.'
                : mode === 'signup'
                ? 'Register as a customer to book and trace parcels.'
                : 'Enter your phone/email to receive a reset code.'}
            </Text>
          </View>

          {/* Overlapping Stitch White Surface Card */}
          <View style={styles.cardWrap}>
            <View style={styles.card}>
              {mode === 'login' && (
                <>
                  {/* 3-Role Selector Tablist */}
                  <View style={styles.roleTabs}>
                    {ROLES.map((r) => {
                      const active = selectedRole === r.id;
                      return (
                        <TouchableOpacity
                          key={r.id}
                          style={[styles.roleTab, active && styles.roleTabActive]}
                          onPress={() => handleSelectRole(r.id)}
                        >
                          <Text style={[styles.roleTabText, active && styles.roleTabTextActive]}>
                            {r.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {error ? <Text style={styles.errorBox}>{error}</Text> : null}
                  {info ? <Text style={styles.infoBox}>{info}</Text> : null}

                  <Text style={styles.label}>Phone Number, Email or Username</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="email-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      style={styles.input}
                      placeholder={selectedRole === 'CUSTOMER' ? '9876543210' : 'Username, phone or email'}
                      placeholderTextColor={COLORS.outline}
                      value={identifier}
                      onChangeText={setIdentifier}
                      autoCapitalize="none"
                    />
                  </View>

                  <Text style={styles.label}>Password</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="lock-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter password"
                      placeholderTextColor={COLORS.outline}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPass}
                    />
                    <TouchableOpacity onPress={() => setShowPass((v) => !v)}>
                      <MaterialCommunityIcons
                        name={showPass ? 'eye-off-outline' : 'eye-outline'}
                        size={19}
                        color={COLORS.onSurfaceVariant}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.optionsRow}>
                    <Text style={styles.serverHint} numberOfLines={1}>
                      API: {getApiBase().replace(/^https?:\/\//, '')}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setError('');
                        setInfo('');
                        setResetIdentifier(identifier);
                        setMode('forgot');
                      }}
                    >
                      <Text style={styles.linkText}>Forgot password?</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={handleLogin}
                    disabled={submitting}
                    activeOpacity={0.85}
                  >
                    {submitting ? (
                      <ActivityIndicator color={COLORS.onPrimary} />
                    ) : (
                      <>
                        <Text style={styles.primaryBtnText}>Sign In as {roleTitle}</Text>
                        <MaterialCommunityIcons name="login" size={18} color={COLORS.onPrimary} />
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.switchBtn}
                    onPress={() => {
                      setError('');
                      setInfo('');
                      setMode('signup');
                    }}
                  >
                    <Text style={styles.linkText}>New Customer? Create Account</Text>
                  </TouchableOpacity>
                </>
              )}

              {mode === 'signup' && (
                <>
                  {error ? <Text style={styles.errorBox}>{error}</Text> : null}

                  <Text style={styles.label}>Full Name *</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="account-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput style={styles.input} placeholder="Arun Kumar" value={fullName} onChangeText={setFullName} />
                  </View>

                  <Text style={styles.label}>10-Digit Phone *</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="phone-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput style={styles.input} placeholder="9876543210" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
                  </View>

                  <Text style={styles.label}>Email</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="email-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput style={styles.input} placeholder="Optional email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
                  </View>

                  <Text style={styles.label}>Address</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="map-marker-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput style={styles.input} placeholder="Delivery/pickup address" value={address} onChangeText={setAddress} />
                  </View>

                  <Text style={styles.label}>Password *</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="lock-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput style={styles.input} placeholder="Minimum 6 characters" secureTextEntry={!showPass} value={password} onChangeText={setPassword} />
                  </View>

                  <TouchableOpacity style={styles.primaryBtn} onPress={handleSignup} disabled={submitting}>
                    {submitting ? <ActivityIndicator color={COLORS.onPrimary} /> : <Text style={styles.primaryBtnText}>Create Customer Account</Text>}
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.switchBtn} onPress={() => setMode('login')}>
                    <Text style={styles.linkText}>Back to Sign In</Text>
                  </TouchableOpacity>
                </>
              )}

              {mode === 'forgot' && (
                <>
                  {error ? <Text style={styles.errorBox}>{error}</Text> : null}
                  {info ? <Text style={styles.infoBox}>{info}</Text> : null}

                  <Text style={styles.label}>Phone, Email, or Username *</Text>
                  <View style={styles.inputRow}>
                    <MaterialCommunityIcons name="account-search-outline" size={19} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      style={styles.input}
                      placeholder="9876543210 or email"
                      autoCapitalize="none"
                      value={resetIdentifier}
                      onChangeText={setResetIdentifier}
                    />
                  </View>

                  {Boolean(codePreview) && (
                    <>
                      <Text style={styles.label}>6-Digit Reset Code *</Text>
                      <View style={styles.inputRow}>
                        <MaterialCommunityIcons name="shield-key-outline" size={19} color={COLORS.onSurfaceVariant} />
                        <TextInput style={styles.input} placeholder="Enter 6-digit code" keyboardType="number-pad" value={resetCode} onChangeText={setResetCode} />
                      </View>
                      <Text style={styles.label}>New Password *</Text>
                      <View style={styles.inputRow}>
                        <MaterialCommunityIcons name="lock-reset" size={19} color={COLORS.onSurfaceVariant} />
                        <TextInput style={styles.input} placeholder="New password" secureTextEntry value={newPassword} onChangeText={setNewPassword} />
                      </View>
                    </>
                  )}

                  <TouchableOpacity style={styles.primaryBtn} onPress={handleForgotOrReset} disabled={submitting}>
                    {submitting ? (
                      <ActivityIndicator color={COLORS.onPrimary} />
                    ) : (
                      <Text style={styles.primaryBtnText}>{codePreview ? 'Update Password' : 'Send Reset Code'}</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.switchBtn}
                    onPress={() => {
                      setCodePreview('');
                      setMode('login');
                    }}
                  >
                    <Text style={styles.linkText}>Back to Sign In</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={serverModal} transparent animationType="fade" onRequestClose={() => setServerModal(false)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Backend Server URL</Text>
            <Text style={styles.modalSub}>Enter LAN IP of your Spring Boot server (port 8080)</Text>
            <TextInput
              style={styles.modalInput}
              value={serverInput}
              onChangeText={setServerInput}
              autoCapitalize="none"
              placeholder="http://192.168.8.18:8080"
            />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setServerModal(false)}>
                <Text style={{ color: COLORS.onSurface, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={async () => {
                  await setApiBase(serverInput);
                  setServerModal(false);
                }}
              >
                <Text style={{ color: COLORS.onPrimary, fontWeight: '700' }}>Save URL</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { flexGrow: 1, paddingBottom: 24 },
  header: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 44,
    borderBottomLeftRadius: RADII.xl,
    borderBottomRightRadius: RADII.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  brandLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIconBox: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 16, fontWeight: '600', color: COLORS.onSecondary },
  serverBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontSize: 28, fontWeight: '700', color: COLORS.onSecondary },
  heroSubtitle: { fontSize: 14, color: COLORS.surfaceVariant, marginTop: 4 },
  cardWrap: { paddingHorizontal: 16, marginTop: -24 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 16,
    gap: 10,
    elevation: 2,
  },
  roleTabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: RADII.md,
    padding: 4,
    gap: 4,
    marginBottom: 4,
  },
  roleTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  roleTabActive: {
    backgroundColor: COLORS.secondary,
  },
  roleTabText: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  roleTabTextActive: { color: COLORS.onSecondary },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.onSurface, marginTop: 2 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    height: 46,
    backgroundColor: COLORS.surface,
  },
  input: { flex: 1, fontSize: 14, color: COLORS.onSurface },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  serverHint: { fontSize: 11, color: COLORS.outline, maxWidth: '56%' },
  linkText: { fontSize: 12.5, fontWeight: '600', color: COLORS.primaryText },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 2,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.onPrimary },
  switchBtn: { alignItems: 'center', paddingVertical: 8 },
  errorBox: {
    backgroundColor: COLORS.errorContainer,
    color: COLORS.onErrorContainer,
    padding: 10,
    borderRadius: RADII.sm,
    fontSize: 12.5,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: COLORS.successContainer,
    color: COLORS.onSuccessContainer,
    padding: 10,
    borderRadius: RADII.sm,
    fontSize: 12.5,
    fontWeight: '600',
  },
  modalWrap: {
    flex: 1,
    backgroundColor: 'rgba(23,37,84,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  modalSub: { fontSize: 12.5, color: COLORS.onSurfaceVariant },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.md,
    padding: 11,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  outlineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
  },
});
