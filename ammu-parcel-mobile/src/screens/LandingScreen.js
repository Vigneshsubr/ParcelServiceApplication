import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/theme';

const HERO_IMG = require('../../assets/splash-courier-hero.jpg');

const HIGHLIGHTS = [
  {
    icon: 'map-marker-path',
    title: 'Live Parcel Trace',
    desc: 'Every checkpoint from booking to door delivery',
    bg: COLORS.primaryContainer,
    fg: COLORS.onPrimaryContainer,
  },
  {
    icon: 'qrcode-scan',
    title: 'QR Receipts & WhatsApp',
    desc: 'Instant PDF bills and WhatsApp customer alerts',
    bg: COLORS.secondaryContainer,
    fg: COLORS.onSecondaryContainer,
  },
  {
    icon: 'shield-account-outline',
    title: '3 Role Workspaces',
    desc: 'Dedicated portals for Customer, Staff & Admin',
    bg: COLORS.successContainer,
    fg: COLORS.onSuccessContainer,
  },
];

export default function LandingScreen({ onGetStarted, onCreateAccount }) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Deep Navy Stitch Showcase Hero matching Splash Screen */}
        <View style={styles.heroBanner}>
          <View style={styles.brandRow}>
            <View style={styles.brandIcon}>
              <MaterialCommunityIcons name="truck-delivery" size={18} color={COLORS.onPrimary} />
            </View>
            <Text style={styles.brandText}>Ammu Parcel Service</Text>
          </View>

          <View style={styles.heroArtCard}>
            <Image source={HERO_IMG} style={styles.heroImg} resizeMode="cover" />
          </View>

          <Text style={styles.heroTitle}>Fast, Trackable Parcel Delivery</Text>
          <Text style={styles.heroSub}>
            Smart area pricing, real-time parcel tracking, and instant digital receipts across every route.
          </Text>
        </View>

        {/* Overlapping White Stitch Content Cards */}
        <View style={styles.body}>
          <View style={styles.highlightsCard}>
            {HIGHLIGHTS.map((item, index) => (
              <View
                key={item.title}
                style={[styles.highlightRow, index > 0 && styles.highlightDivider]}
              >
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>
                  <MaterialCommunityIcons name={item.icon} size={20} color={item.fg} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemDesc}>{item.desc}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Primary Orange CTA */}
          <TouchableOpacity style={styles.primaryBtn} onPress={onGetStarted} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Sign In to Continue</Text>
            <MaterialCommunityIcons name="arrow-right" size={19} color={COLORS.onPrimary} />
          </TouchableOpacity>

          {/* Customer Signup Secondary CTA */}
          <TouchableOpacity style={styles.secondaryBtn} onPress={onCreateAccount} activeOpacity={0.85}>
            <MaterialCommunityIcons name="account-plus-outline" size={18} color={COLORS.secondary} />
            <Text style={styles.secondaryBtnText}>New Customer? Create Account</Text>
          </TouchableOpacity>

          <Text style={styles.footNote}>Salem • Omalur • Kadayampatti • Tharamangalam & Hub Routes</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  heroBanner: {
    backgroundColor: '#132345',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    borderBottomLeftRadius: RADII.xl,
    borderBottomRightRadius: RADII.xl,
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.onSecondary,
  },
  heroArtCard: {
    width: 196,
    height: 196,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(249, 115, 22, 0.35)',
    marginBottom: 16,
    elevation: 4,
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.onSecondary,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  heroSub: {
    fontSize: 13.5,
    color: COLORS.secondaryContainer,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
    paddingHorizontal: 8,
  },
  body: {
    paddingHorizontal: 16,
    marginTop: -22,
    gap: 12,
  },
  highlightsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 6,
    elevation: 2,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  highlightDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.onSurface,
  },
  itemDesc: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  primaryBtn: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 2,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.onPrimary,
  },
  secondaryBtn: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  footNote: {
    textAlign: 'center',
    fontSize: 11.5,
    color: COLORS.outline,
    marginTop: 4,
  },
});
