import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState, type ComponentRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/BrandLogo';
import { Icon, type IconName } from '@/components/Icon';
import { KeyboardScroll, useRevealFocusedInput } from '@/components/KeyboardScroll';
import { Button, IconButton, InlineError, TextField } from '@/components/ui';
import { authErrorMessage, getAuthGateway, type PhoneConfirmation } from '@/core/auth';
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
  const setPendingCenterCode = useSession((state) => state.setPendingCenterCode);

  const [mode, setMode] = useState<Mode>('customer');
  const [phone, setPhone] = useState('+90');
  const [centerCode, setCenterCode] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hidePassword, setHidePassword] = useState(true);
  const [confirmation, setConfirmation] = useState<PhoneConfirmation>();
  const [localError, setLocalError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);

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
    setPendingCenterCode(undefined);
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

  const sendCode = () => {
    const gateway = gatewayOrError();
    if (!gateway) return;
    if (centerCode.trim().length < 5) {
      showError('Güzellik merkezinizin mobil erişim kodunu girin.');
      return;
    }
    const number = phone.trim();
    if (!number.startsWith('+') || number.length < 10) {
      showError('Telefonu ülke koduyla birlikte girin. Örnek: +905xxxxxxxxx');
      return;
    }
    // Android may verify the SMS automatically; the session store links the centre code either way.
    setPendingCenterCode(centerCode);
    void run(async () => {
      setConfirmation(await gateway.startPhoneSignIn(number));
    });
  };

  const verifyCode = () => {
    if (!confirmation || code.trim().length !== 6) {
      showError('6 haneli SMS kodunu girin.');
      return;
    }
    setPendingCenterCode(centerCode);
    void run(() => confirmation.confirm(code.trim()));
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    setLocalError(undefined);
    setSessionError(undefined);
    setConfirmation(undefined);
    setCode('');
  };

  const resetPhone = () => {
    setConfirmation(undefined);
    setLocalError(undefined);
    setCode('');
  };

  const customer = mode === 'customer';
  const submit = customer ? (confirmation ? verifyCode : sendCode) : teamSignIn;
  const submitLabel = !customer ? 'Güvenli giriş yap' : confirmation ? 'Kodu doğrula' : 'SMS kodu gönder';

  return (
    <View style={[styles.screen, { backgroundColor: brand.navy }]}>
      <StatusBar style="light" />
      <Backdrop />
      <KeyboardScroll
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 20 }]}
        bounces={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>
          <View style={styles.brand}>
            <View style={styles.logoHalo}>
              <View style={styles.logoTile}>
                <BrandLogo size={64} />
              </View>
            </View>
            <Text style={styles.brandName}>ProBeauty</Text>
            <View style={styles.brandPill}>
              <View style={styles.brandDot} />
              <Text style={styles.brandTag}>Güzellik merkezi platformu</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center', marginTop: 28 }}>
            <Text style={styles.headline}>
              {customer ? (confirmation ? 'Kodunuzu\ngirin' : 'Tekrar\nhoş geldiniz') : 'Merkezinizi\nyönetin'}
            </Text>
            <Text style={styles.lead}>
              {customer
                ? confirmation
                  ? `${phone} numarasına 6 haneli bir kod gönderdik.`
                  : 'Randevularınız ve bakım geçmişiniz tek dokunuşla elinizde.'
                : 'Randevular, ekip ve müşteriler tek bir güvenli panelde.'}
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.segment} accessibilityRole="tablist">
              <Segment label="Müşteri" icon="spa" active={customer} disabled={busy} onPress={() => changeMode('customer')} />
              <Segment
                label="Ekip / Yönetici"
                icon="badge"
                active={!customer}
                disabled={busy}
                onPress={() => changeMode('team')}
              />
            </View>

            <View style={styles.form}>
              {customer ? (
                confirmation ? (
                  <OtpInput value={code} onChange={setCode} onSubmit={busy ? undefined : submit} />
                ) : (
                  <>
                    <TextField
                      label="Merkez kodu"
                      icon="storefront"
                      placeholder="BY-XXXXXX"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      returnKeyType="next"
                      value={centerCode}
                      onChangeText={setCenterCode}
                      onSubmitEditing={() => phoneRef.current?.focus()}
                    />
                    <TextField
                      ref={phoneRef}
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
                  </>
                )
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

              {error ? <InlineError message={error} /> : null}

              <Button label={submitLabel} icon="arrow-forward" busy={busy} onPress={submit} style={styles.submit} />
              {customer && confirmation ? (
                <Button label="Telefon numarasını değiştir" variant="text" disabled={busy} onPress={resetPhone} />
              ) : null}
            </View>
          </View>

          <View style={styles.trust}>
            <Icon name="verified-user" size={15} color={brand.violet} />
            <Text style={styles.trustText}>Merkez, rol ve müşteri eşleşmesi güvenle doğrulanır.</Text>
          </View>
        </View>
      </KeyboardScroll>
    </View>
  );
}

/**
 * Static light layers behind the form: a navy → indigo wash, stacked translucent circles that read
 * as soft violet glows (React Native has no blur), and a large outlined "O" echoing the logo.
 */
function Backdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#0B1020', '#141A3A', '#241A5C']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={StyleSheet.absoluteFill} />
      {[260, 200, 140].map((size, index) => (
        <View
          key={`top-${size}`}
          style={[
            styles.glow,
            { width: size * 1.6, height: size * 1.6, top: -size * 0.55 + index * 18, left: '50%', marginLeft: -size * 0.8 },
            { backgroundColor: `rgba(145,122,255,${0.07 + index * 0.04})` },
          ]}
        />
      ))}
      {[220, 150].map((size, index) => (
        <View
          key={`bottom-${size}`}
          style={[
            styles.glow,
            { width: size * 1.5, height: size * 1.5, bottom: -size * 0.6, right: -size * 0.5 + index * 20 },
            { backgroundColor: `rgba(110,86,247,${0.1 + index * 0.06})` },
          ]}
        />
      ))}
      <View style={styles.ring} />
    </View>
  );
}

/** Six code boxes over one hidden input, so paste and SMS autofill still work. */
function OtpInput({ value, onChange, onSubmit }: { value: string; onChange: (value: string) => void; onSubmit?: () => void }) {
  const palette = usePalette();
  const reveal = useRevealFocusedInput();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(true);
  const digits = value.padEnd(6, ' ').slice(0, 6).split('');
  return (
    <Pressable accessible={false} onPress={() => inputRef.current?.focus()} style={styles.otpRow}>
      {digits.map((digit, index) => {
        const current = focused && index === Math.min(value.length, 5);
        return (
          <View
            key={index}
            style={[
              styles.otpBox,
              {
                backgroundColor: palette.surfaceSoft,
                borderColor: current ? palette.primary : digit.trim() ? 'rgba(145,122,255,0.45)' : palette.border,
                borderWidth: current ? 2 : 1,
              },
            ]}
          >
            <Text style={[styles.otpDigit, { color: palette.text }]}>{digit.trim()}</Text>
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        accessibilityLabel="SMS doğrulama kodu"
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, 6))}
        onSubmitEditing={onSubmit}
        onFocus={() => {
          setFocused(true);
          reveal();
        }}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={6}
        autoFocus
        caretHidden
        style={styles.otpHidden}
      />
    </Pressable>
  );
}

function Segment({
  label,
  icon,
  active,
  disabled,
  onPress,
}: {
  label: string;
  icon: IconName;
  active: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.segmentItem, active ? styles.segmentActive : null]}
    >
      {active ? (
        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      ) : null}
      <Icon name={icon} size={17} color={active ? '#FFFFFF' : 'rgba(255,255,255,0.55)'} />
      <Text style={{ color: active ? '#FFFFFF' : 'rgba(255,255,255,0.6)', fontFamily: fonts.bold, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, justifyContent: 'center' },
  inner: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  glow: { position: 'absolute', borderRadius: 999 },
  ring: {
    position: 'absolute',
    top: '38%',
    left: -120,
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 46,
    borderColor: 'rgba(145,122,255,0.06)',
  },
  brand: { alignItems: 'center', gap: 10 },
  logoHalo: {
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
  brandDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' },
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
    overflow: 'hidden',
  },
  segmentActive: {
    shadowColor: '#6E56F7',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  form: { gap: 16, marginTop: 20 },
  submit: { marginTop: 4 },
  link: { fontFamily: fonts.bold, fontSize: 13 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  otpBox: { flex: 1, aspectRatio: 0.82, maxWidth: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  otpDigit: { fontFamily: fonts.extrabold, fontSize: 24 },
  otpHidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  trust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 22, paddingHorizontal: 12 },
  trustText: { color: 'rgba(255,255,255,0.5)', fontFamily: fonts.medium, fontSize: 12, flexShrink: 1, textAlign: 'center' },
});
