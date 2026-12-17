import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/theme';

const HERO_IMG = require('../../assets/splash-courier-hero.jpg');

export default function SplashScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1750,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim, progressAnim]);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['10%', '100%'],
  });

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <Animated.View
        style={[
          styles.centerWrap,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.brandChip}>
          <View style={styles.logoMini}>
            <MaterialCommunityIcons name="truck-delivery" size={16} color={COLORS.onPrimary} />
          </View>
          <Text style={styles.brandChipTxt}>AMMU PARCEL SERVICE</Text>
        </View>

        <View style={styles.heroFrame}>
          <Image source={HERO_IMG} style={styles.heroImage} resizeMode="cover" />
        </View>

        <Text style={styles.brandTitle}>Express Courier & Dispatch</Text>
        <Text style={styles.tagline}>Book, track, and deliver with confidence</Text>
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: barWidth }]} />
        </View>
        <Text style={styles.footerText}>Preparing workspace...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#132345',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: RADII.full,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 4,
  },
  logoMini: {
    width: 24,
    height: 24,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandChipTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: COLORS.onSecondary,
  },
  heroFrame: {
    width: 230,
    height: 230,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(249, 115, 22, 0.35)',
    backgroundColor: '#132345',
    marginVertical: 6,
    elevation: 6,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.onSecondary,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  tagline: {
    fontSize: 13.5,
    color: COLORS.secondaryContainer,
    textAlign: 'center',
  },
  footer: {
    width: '100%',
    maxWidth: 240,
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryContainer,
  },
});
