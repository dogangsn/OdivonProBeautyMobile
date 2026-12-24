import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

/** One endless back-and-forth driver (0 → 1 → 0) on the native thread. */
function useLoop(duration: number, delay = 0) {
  const value = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(value, { toValue: 1, duration, easing: ease, useNativeDriver: true }),
        Animated.timing(value, { toValue: 0, duration, easing: ease, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [value, duration, delay]);
  return value;
}

/** Endless 0 → 1 ramp, for rotation. */
function useSpin(duration: number) {
  const value = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [value, duration]);
  return value;
}

type Orb = { size: number; color: string; top?: number | `${number}%`; left?: number | `${number}%`; right?: number; bottom?: number; marginLeft?: number };

/** A soft light: stacked translucent discs (React Native has no blur) that drift and breathe. */
function Glow({ orb, drift, phase }: { orb: Orb; drift: Animated.Value; phase: number }) {
  const translateX = drift.interpolate({ inputRange: [0, 1], outputRange: [-24 * phase, 24 * phase] });
  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [18 * phase, -18 * phase] });
  const scale = drift.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] });
  const { size, color, ...position } = orb;
  return (
    <Animated.View style={[styles.orb, { width: size, height: size, ...position, transform: [{ translateX }, { translateY }, { scale }] }]}>
      {/* Many faint discs stack into a smooth falloff, so the light has no visible edge. */}
      {[1, 0.88, 0.76, 0.64, 0.53, 0.43, 0.34, 0.26].map((ratio) => (
        <View
          key={ratio}
          style={[styles.disc, { width: size * ratio, height: size * ratio, backgroundColor: color, opacity: 0.05 }]}
        />
      ))}
    </Animated.View>
  );
}

/**
 * Animated stage behind the sign-in form: navy → indigo wash, drifting violet lights and a slowly
 * turning ring that echoes the logo's "O". Everything runs on the native driver.
 */
export function AuroraBackdrop() {
  const driftA = useLoop(5200);
  const driftB = useLoop(6800, 600);
  const driftC = useLoop(4600, 1200);
  const spin = useSpin(40000);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['#0A0F1F', '#141A3A', '#251A5E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Glow orb={{ size: 420, color: '#917AFF', top: -190, left: '50%', marginLeft: -210 }} drift={driftA} phase={1} />
      <Glow orb={{ size: 320, color: '#6E56F7', bottom: -140, right: -130 }} drift={driftB} phase={-1} />
      <Glow orb={{ size: 220, color: '#C084FC', top: '42%', left: -120 }} drift={driftC} phase={0.8} />
      <Animated.View style={[styles.ringWrap, { transform: [{ rotate }] }]}>
        <View style={styles.ring} />
        <View style={styles.ringDot} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  orb: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  disc: { position: 'absolute', borderRadius: 999 },
  ringWrap: { position: 'absolute', top: '58%', right: -150, width: 300, height: 300 },
  ring: { flex: 1, borderRadius: 150, borderWidth: 54, borderColor: 'rgba(145,122,255,0.07)' },
  ringDot: {
    position: 'absolute',
    top: 18,
    left: 140,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(185,171,255,0.7)',
  },
});
