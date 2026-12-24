import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Alert, Animated, Easing, Pressable, StyleSheet, Text, TextInput, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { BrandLogo } from '@/components/BrandLogo';
import { Icon, type IconName } from '@/components/Icon';
import { KeyboardScroll } from '@/components/KeyboardScroll';
import { Button, IconButton, InlineError, TextField } from '@/components/ui';
import { authErrorMessage, getAuthGateway } from '@/core/auth';
import { useSession } from '@/core/session';
import { brand, fonts, gradients, radius, SchemeOverride, usePalette } from '@/theme';

type Mode = 'customer' | 'team';

/** Sign-in is always dark: a navy stage with violet light, matching the ProBeauty logo. */
export default function SignInScreen() {
  return (
    <SchemeOverride value="dark">
      <SignInContent />
    </SchemeOverride>
  );
}

function SignInContent() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const sessionError = useSession((state) => state.error);
  const setSessionError = useSession((state) => state.setError);
  const phoneSignInWithStore = useSession((state) => state.phoneSignIn);
  const cancelCenterChoice = useSession((state) => state.cancelCenterChoice);
  const centerChoices = useSession((state) => state.centerChoices);
  const chooseCenter = useSession((state) => state.chooseCenter);

  const [mode, setMode] = useState<Mode>('customer');
  const [phone, setPhone] = useState('+90');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hidePassword, setHidePassword] = useState(true);
  const [localError, setLocalError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const error = localError ?? sessionError;

  const showError = (message: string) => {
    setLocalError(message);
  };

  const gatewayOrError = () => {
    const gateway = getAuthGateway();
    if (!gateway) showError('Firebase mobil yapılandırması etkin değil.');
    return gateway;
  };

  /** Runs a sign-in step; the session store finishes the MainApi handshake once Firebase reports the user. */
  const run = async (operation: () => Promise<void>) => {
    setBusy(true);
    setLocalError(undefined);
    setSessionError(undefined);
    try {
      await operation();
    } catch (err) {
      showError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const teamSignIn = () => {
    const gateway = gatewayOrError();
    if (!gateway) return;
    if (!email.trim() || !password) {
      showError('E-posta ve şifre alanlarını doldurun.');
      return;
    }
    void run(() => gateway.signInWithEmail(email.trim(), password));
  };

  const resetPassword = () => {
    const gateway = gatewayOrError();
    if (!gateway) return;
    if (!email.trim()) {
      showError('Önce e-posta adresinizi yazın.');
      return;
    }
    void run(async () => {
      await gateway.sendPasswordReset(email.trim());
      Alert.alert('Şifre yenileme', 'Şifre yenileme bağlantısı gönderildi.');
    });
  };

  const phoneSignIn = () => {
    if (!gatewayOrError()) return;
    const number = phone.trim();
    if (number.replace(/\D/g, '').length < 10) {
      showError('Telefon numaranızı eksiksiz girin. Örnek: +905xxxxxxxxx');
      return;
    }
    // MainApi finds the customer card by number and returns a token; the session store signs in.
    void run(() => phoneSignInWithStore(number));
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    setLocalError(undefined);
    setSessionError(undefined);
    cancelCenterChoice();
  };

  const customer = mode === 'customer';
  const choosing = customer && Boolean(centerChoices?.length);

  const pickCenter = (tenantId: string) => {
    setLocalError(undefined);
    void chooseCenter(tenantId).catch(() => undefined);
  };

  const cancelChoice = () => {
    setLocalError(undefined);
    cancelCenterChoice();
  };

  const step = !customer ? 'team' : choosing ? 'choose' : 'phone';
  const headline = {
    phone: 'Tekrar\nhoş geldiniz',
    choose: 'Merkezinizi\nseçin',
    team: 'Merkezinizi\nyönetin',
  }[step];
  const lead = {
    phone: 'Telefon numaranızla saniyeler içinde giriş yapın.',
    choose: 'Numaranız birden fazla güzellik merkezinde kayıtlı.',
    team: 'Randevular, ekip ve müşteriler tek bir güvenli panelde.',
  }[step];
  const submit = customer ? phoneSignIn : teamSignIn;
  const submitLabel = customer ? 'Giriş yap' : 'Güvenli giriş yap';

  return (
    <View style={[styles.screen, { backgroundColor: brand.navy }]}>
      <StatusBar style="light" />
      <AuroraBackdrop />
      <KeyboardScroll
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 20 }]}
        bounces={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>
          <Entrance order={0}>
            <View style={styles.brand}>
              <FloatingLogo />
              <Text style={styles.brandName}>ProBeauty</Text>
              <View style={styles.brandPill}>
                <PulseDot />
                <Text style={styles.brandTag}>Güzellik merkezi platformu</Text>
              </View>
            </View>
          </Entrance>

          <Entrance order={1}>
            <FadeSwap swapKey={step} style={{ alignItems: 'center', marginTop: 28 }}>
              <Text style={styles.headline}>{headline}</Text>
              <Text style={styles.lead}>{lead}</Text>
            </FadeSwap>
          </Entrance>

          <Entrance order={2}>
            <View style={styles.card}>
              <SegmentedSwitch
                value={mode}
                disabled={busy}
                onChange={changeMode}
                options={[
                  { value: 'customer', label: 'Müşteri', icon: 'spa' },
                  { value: 'team', label: 'Ekip / Yönetici', icon: 'badge' },
                ]}
              />

              <FadeSwap swapKey={step} style={styles.form}>
                {step === 'choose' ? (
                  <View style={{ gap: 10 }} accessibilityRole="list">
                    {centerChoices?.map((center) => (
                      <Pressable
                        key={center.tenantId}
                        accessibilityRole="button"
                        accessibilityLabel={`${center.name} ile devam et`}
                        onPress={() => pickCenter(center.tenantId)}
                        style={({ pressed }) => [
                          styles.centerRow,
                          {
                            borderColor: palette.border,
                            backgroundColor: pressed ? palette.primarySoft : palette.surfaceSoft,
                            transform: [{ scale: pressed ? 0.98 : 1 }],
                          },
                        ]}
                      >
                        <View style={[styles.centerIcon, { backgroundColor: palette.primarySoft }]}>
                          <Icon name="storefront" size={18} color={palette.primary} />
                        </View>
                        <Text style={[styles.centerName, { color: palette.text }]} numberOfLines={2}>
                          {center.name}
                        </Text>
                        <Icon name="arrow-forward" size={18} color={palette.muted} />
                      </Pressable>
                    ))}
                  </View>
                ) : step === 'phone' ? (
                  <TextField
                    label="Telefon numarası"
                    icon="phone-iphone"
                    placeholder="+905xxxxxxxxx"
                    keyboardType="phone-pad"
                    textContentType="telephoneNumber"
                    autoComplete="tel"
                    returnKeyType="done"
                    value={phone}
                    onChangeText={setPhone}
                    onSubmitEditing={busy ? undefined : submit}
                  />
                ) : (
                  <>
                    <TextField
                      label="E-posta adresi"
                      icon="alternate-email"
                      placeholder="ornek@merkez.com"
                      keyboardType="email-address"
                      textContentType="username"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="next"
                      value={email}
                      onChangeText={setEmail}
                      onSubmitEditing={() => passwordRef.current?.focus()}
                    />
                    <TextField
                      ref={passwordRef}
                      label="Şifre"
                      icon="lock-outline"
                      placeholder="••••••••"
                      secureTextEntry={hidePassword}
                      textContentType="password"
                      autoComplete="password"
                      autoCapitalize="none"
                      returnKeyType="done"
                      value={password}
                      onChangeText={setPassword}
                      onSubmitEditing={busy ? undefined : submit}
                      trailing={
                        <IconButton
                          icon={hidePassword ? 'visibility' : 'visibility-off'}
                          label={hidePassword ? 'Şifreyi göster' : 'Şifreyi gizle'}
                          color={palette.muted}
                          onPress={() => setHidePassword((value) => !value)}
                        />
                      }
                    />
                    <Pressable
                      accessibilityRole="button"
                      disabled={busy}
                      onPress={resetPassword}
                      hitSlop={10}
                      style={{ alignSelf: 'flex-end', marginTop: -4 }}
                    >
                      <Text style={[styles.link, { color: palette.primary }]}>Şifremi unuttum</Text>
                    </Pressable>
                  </>
                )}

                {error ? (
                  <Shake trigger={error}>
                    <InlineError message={error} />
                  </Shake>
                ) : null}

                {step === 'choose' ? (
                  <Button label="Farklı numarayla giriş yap" variant="text" onPress={cancelChoice} />
                ) : (
                  <Button label={submitLabel} icon="arrow-forward" busy={busy} onPress={submit} style={styles.submit} />
                )}
              </FadeSwap>
            </View>
          </Entrance>

          <Entrance order={3}>
            <View style={styles.trust}>
              <Icon name="verified-user" size={15} color={brand.violet} />
              <Text style={styles.trustText}>Merkez, rol ve müşteri eşleşmesi güvenle doğrulanır.</Text>
            </View>
          </Entrance>
        </View>
      </KeyboardScroll>
    </View>
  );
}

const ease = Easing.out(Easing.cubic);

/** Staggered fade + rise when the screen opens. */
function Entrance({ order, children }: { order: number; children: ReactNode }) {
  const progress = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 700,
      delay: 120 + order * 110,
      easing: ease,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, order]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [28, 0] });
  return <Animated.View style={{ opacity: progress, transform: [{ translateY }] }}>{children}</Animated.View>;
}

/** Fades and slides its content in again whenever `swapKey` changes (form steps, headline). */
function FadeSwap({ swapKey, style, children }: { swapKey: string; style?: object; children: ReactNode }) {
  const progress = useState(() => new Animated.Value(1))[0];
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: 380, easing: ease, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [swapKey, progress]);
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateX }] }]}>{children}</Animated.View>;
}

/** Short horizontal shake each time a new error appears. */
function Shake({ trigger, children }: { trigger: string; children: ReactNode }) {
  const offset = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    offset.setValue(0);
    const animation = Animated.sequence(
      [10, -9, 7, -5, 3, 0].map((toValue) => Animated.timing(offset, { toValue, duration: 55, useNativeDriver: true })),
    );
    animation.start();
    return () => animation.stop();
  }, [trigger, offset]);
  return <Animated.View style={{ transform: [{ translateX: offset }] }}>{children}</Animated.View>;
}

/** The logo floats gently while a violet halo breathes behind it. */
function FloatingLogo() {
  const float = useState(() => new Animated.Value(0))[0];
  const pop = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const sine = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2400, easing: sine, useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2400, easing: sine, useNativeDriver: true }),
      ]),
    );
    const intro = Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true });
    intro.start();
    loop.start();
    return () => {
      intro.stop();
      loop.stop();
    };
  }, [float, pop]);
  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const haloScale = float.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const haloOpacity = float.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.15] });
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  return (
    <Animated.View style={[styles.logoWrap, { transform: [{ translateY }, { scale }] }]}>
      <Animated.View style={[styles.halo, { opacity: haloOpacity, transform: [{ scale: haloScale }] }]} />
      <View style={styles.logoFrame}>
        <View style={styles.logoTile}>
          <BrandLogo size={64} />
        </View>
      </View>
    </Animated.View>
  );
}

/** Green "online" dot with an expanding ring. */
function PulseDot() {
  const pulse = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });
  return (
    <View style={styles.dotWrap}>
      <Animated.View style={[styles.dotRing, { opacity, transform: [{ scale }] }]} />
      <View style={styles.dot} />
    </View>
  );
}

/** Two-way switch whose gradient pill slides under the active option. */
function SegmentedSwitch<T extends string>({
  value,
  options,
  disabled,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; icon: IconName }[];
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const position = useState(() => new Animated.Value(index))[0];
  useEffect(() => {
    const animation = Animated.spring(position, { toValue: index, friction: 8, tension: 70, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [index, position]);
  const itemWidth = width / options.length;
  const translateX = position.interpolate({ inputRange: [0, 1], outputRange: [0, itemWidth || 0] });
  return (
    <View
      style={styles.segment}
      accessibilityRole="tablist"
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width - 10)}
    >
      {width > 0 ? (
        <Animated.View style={[styles.segmentPill, { width: itemWidth, transform: [{ translateX }] }]}>
          <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={styles.segmentItem}
          >
            <Icon name={option.icon} size={17} color={active ? '#FFFFFF' : 'rgba(255,255,255,0.55)'} />
            <Text style={{ color: active ? '#FFFFFF' : 'rgba(255,255,255,0.6)', fontFamily: fonts.bold, fontSize: 13 }}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}


const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, justifyContent: 'center' },
  inner: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  brand: { alignItems: 'center', gap: 10 },
  logoWrap: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(145,122,255,0.45)' },
  logoFrame: {
    padding: 8,
    borderRadius: 34,
    backgroundColor: 'rgba(145,122,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(145,122,255,0.22)',
  },
  logoTile: {
    width: 72,
    height: 72,
    borderRadius: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.navy,
    shadowColor: brand.violet,
    shadowOpacity: 0.6,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  brandName: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: -0.4, marginTop: 6 },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  dotWrap: { width: 8, height: 8, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' },
  dotRing: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' },
  brandTag: { color: 'rgba(255,255,255,0.72)', fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.3 },
  headline: {
    color: '#FFFFFF',
    fontSize: 36,
    fontFamily: fonts.extrabold,
    lineHeight: 41,
    letterSpacing: -1.4,
    textAlign: 'center',
  },
  lead: {
    color: 'rgba(255,255,255,0.62)',
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    maxWidth: 320,
    textAlign: 'center',
  },
  card: {
    marginTop: 28,
    padding: 18,
    borderRadius: 30,
    backgroundColor: 'rgba(20,27,45,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 18 },
    elevation: 8,
  },
  segment: {
    flexDirection: 'row',
    padding: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.pill,
  },
  segmentPill: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 5,
    borderRadius: radius.pill,
    overflow: 'hidden',
    shadowColor: '#6E56F7',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  form: { gap: 16, marginTop: 20 },
  submit: { marginTop: 4 },
  link: { fontFamily: fonts.bold, fontSize: 13 },
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  centerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  centerName: { flex: 1, fontFamily: fonts.bold, fontSize: 15 },
  trust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 22, paddingHorizontal: 12 },
  trustText: { color: 'rgba(255,255,255,0.5)', fontFamily: fonts.medium, fontSize: 12, flexShrink: 1, textAlign: 'center' },
});
