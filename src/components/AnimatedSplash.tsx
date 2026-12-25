import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { brand, fonts } from '@/theme';

import { AuroraBackdrop } from './AuroraBackdrop';
import { BrandLogo } from './BrandLogo';

const MIN_VISIBLE_MS = 1700;
const NAME = 'ProBeauty';

/**
 * Launch screen shown over the app while fonts and the session load. It takes over from the static
 * native splash (same navy and logo), plays a short brand intro and fades out once `ready` is true
 * and the intro has had time to play.
 */
export function AnimatedSplash({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const [intro] = useState(() => new Animated.Value(0));
  const [exit] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));
  const [letters] = useState(() => NAME.split('').map(() => new Animated.Value(0)));
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const out = Easing.out(Easing.cubic);
    const sequence = Animated.sequence([
      Animated.spring(intro, { toValue: 1, friction: 6, tension: 55, useNativeDriver: true }),
      Animated.stagger(
        45,
        letters.map((value) => Animated.timing(value, { toValue: 1, duration: 320, easing: out, useNativeDriver: true })),
      ),
    ]);
    const ring = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }),
    );
    const loader = Animated.loop(
      Animated.stagger(
        160,
        dots.map((value) =>
          Animated.sequence([
            Animated.timing(value, { toValue: 1, duration: 320, easing: out, useNativeDriver: true }),
            Animated.timing(value, { toValue: 0, duration: 320, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
          ]),
        ),
      ),
    );
    sequence.start();
    ring.start();
    loader.start();
    const timer = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    return () => {
      sequence.stop();
      ring.stop();
      loader.stop();
      clearTimeout(timer);
    };
  }, [intro, spin, letters, dots]);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    const animation = Animated.timing(exit, {
      toValue: 1,
      duration: 520,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => finished && onFinish());
    return () => animation.stop();
  }, [ready, minElapsed, exit, onFinish]);

  const logoScale = Animated.multiply(
    intro.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
    exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }),
  );
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const haloScale = intro.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const screenOpacity = exit.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.6, 0] });
  const contentOpacity = exit.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <Animated.View
      accessibilityLabel="ProBeauty yükleniyor"
      // Hide the static native splash as soon as this identical-looking screen is on screen.
      onLayout={() => void SplashScreen.hideAsync().catch(() => undefined)}
      style={[StyleSheet.absoluteFill, styles.screen, { opacity: screenOpacity }]}
    >
      <AuroraBackdrop />
      <View style={styles.center}>
        <Animated.View style={[styles.logoWrap, { opacity: intro, transform: [{ scale: logoScale }] }]}>
          <Animated.View style={[styles.halo, { transform: [{ scale: haloScale }] }]} />
          <Animated.View style={[styles.ring, { opacity: contentOpacity, transform: [{ rotate }] }]} />
          <View style={styles.logoTile}>
            <BrandLogo size={88} />
          </View>
        </Animated.View>

        <Animated.View style={[styles.nameRow, { opacity: contentOpacity }]}>
          {NAME.split('').map((letter, index) => (
            <Animated.Text
              key={`${letter}-${index}`}
              style={[
                styles.letter,
                index >= 3 ? styles.letterAccent : null,
                {
                  opacity: letters[index],
                  transform: [{ translateY: letters[index].interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
                },
              ]}
            >
              {letter}
            </Animated.Text>
          ))}
        </Animated.View>
        <Animated.View style={{ opacity: Animated.multiply(letters[letters.length - 1], contentOpacity) }}>
          <Text style={styles.tagline}>Güzellik merkezi platformu</Text>
        </Animated.View>
      </View>

      <Animated.View style={[styles.loader, { opacity: contentOpacity }]}>
        {dots.map((value, index) => (
          <Animated.View
            key={index}
            style={[
              styles.dot,
              {
                opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
                transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.25] }) }],
              },
            ]}
          />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: brand.navy, zIndex: 10, elevation: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  logoWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(145,122,255,0.16)' },
  ring: {
    position: 'absolute',
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 3,
    borderColor: 'rgba(145,122,255,0.15)',
    borderTopColor: brand.violet,
    borderRightColor: 'rgba(145,122,255,0.6)',
  },
  logoTile: {
    width: 96,
    height: 96,
    borderRadius: 30,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.navy,
    shadowColor: brand.violet,
    shadowOpacity: 0.7,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  nameRow: { flexDirection: 'row', marginTop: 6 },
  letter: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 32, letterSpacing: -0.6 },
  letterAccent: { color: '#B9ABFF' },
  tagline: { color: 'rgba(255,255,255,0.55)', fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 0.4 },
  loader: { position: 'absolute', bottom: 72, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: brand.violet },
});
