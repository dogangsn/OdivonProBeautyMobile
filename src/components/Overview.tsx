import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatCurrency, type BeautyRole } from '@/core/models';
import { useDashboard } from '@/core/queries';
import { sessionRoleLabel, useSession } from '@/core/session';
import { brand, fonts, gradients, radius, type, usePalette, useTones, type Tone } from '@/theme';

import { Icon, type IconName } from './Icon';
import { PageHeader } from './PageHeader';
import { Button, Card, ErrorCard, MetricCard, SectionTitle } from './ui';

export function Overview({ role }: { role: BeautyRole }) {
  const palette = usePalette();
  const session = useSession();
  const dashboard = useDashboard();
  const customer = role === 'customer';
  const data = dashboard.data;
  const subtitle = [session.tenantName, session.branchName, sessionRoleLabel(session)].filter(Boolean).join(' · ');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: palette.background }}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={dashboard.isRefetching} onRefresh={() => void dashboard.refetch()} />
        }
      >
        <PageHeader title={greeting(session.displayName)} subtitle={subtitle} />
        <View style={styles.body}>
          <HeroPanel role={role} centerCode={session.centerCode} />
          <View style={{ gap: 12 }}>
            <SectionTitle>{customer ? 'Hesap özeti' : 'Bugünün nabzı'}</SectionTitle>
            {dashboard.isError ? (
              <ErrorCard error={dashboard.error} onRetry={() => void dashboard.refetch()} />
            ) : (
              <>
                <View style={styles.row}>
                  <MetricCard
                    label="Randevu"
                    value={dashboard.isPending ? '–' : String(data?.appointments ?? 0)}
                    icon="calendar-month"
                    tone="indigo"
                    hint={customer ? 'Planlanan bakımlar' : 'Kayıtlı randevu'}
                  />
                  <MetricCard
                    label={customer ? 'Aktif paket' : 'Müşteri'}
                    value={dashboard.isPending ? '–' : String(customer ? (data?.packages ?? 0) : (data?.customers ?? 0))}
                    icon={customer ? 'card-membership' : 'groups'}
                    tone="sky"
                    hint={customer ? 'Kullanılabilir' : 'Portföy'}
                  />
                </View>
                <View style={styles.row}>
                  <MetricCard
                    label={customer ? 'Seans' : 'Ciro'}
                    value={
                      dashboard.isPending ? '–' : customer ? String(data?.sessions ?? 0) : formatCurrency(data?.revenue ?? 0)
                    }
                    icon={customer ? 'spa' : 'trending-up'}
                    tone="emerald"
                    hint={customer ? 'Tamamlanan' : 'Tahsilat toplamı'}
                  />
                  <MetricCard
                    label={customer ? 'Profil' : 'Kritik stok'}
                    value={dashboard.isPending ? '–' : customer ? 'Aktif' : String(data?.criticalStock ?? 0)}
                    icon={customer ? 'verified-user' : 'inventory-2'}
                    tone={!customer && (data?.criticalStock ?? 0) > 0 ? 'rose' : 'amber'}
                    hint={customer ? 'Doğrulandı' : 'Eşik altı ürün'}
                  />
                </View>
              </>
            )}
          </View>
          <QuickActions customer={customer} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function greeting(name?: string) {
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${hello}, ${first}` : hello;
}

function QuickActions({ customer }: { customer: boolean }) {
  const palette = usePalette();
  const tones = useTones();
  const actions: { icon: IconName; title: string; detail: string; tone: Tone; onPress: () => void }[] = customer
    ? [
        { icon: 'event', title: 'Randevularım', detail: 'Yaklaşan bakımlar', tone: 'indigo', onPress: () => router.navigate('/appointments') },
        { icon: 'card-membership', title: 'Paketlerim', detail: 'Kalan seanslar', tone: 'emerald', onPress: () => router.navigate('/packages') },
      ]
    : [
        { icon: 'today', title: 'Bugünün akışı', detail: 'Check-in ve seans', tone: 'indigo', onPress: () => router.navigate('/appointments') },
        { icon: 'payments', title: 'Finans', detail: 'Kasa ve tahsilat', tone: 'emerald', onPress: () => router.navigate('/finance') },
        { icon: 'apps', title: 'Yönetim', detail: 'Ekip, stok, hizmet', tone: 'amber', onPress: () => router.navigate('/management') },
        { icon: 'add-circle-outline', title: 'Yeni randevu', detail: 'Hızlı kayıt', tone: 'purple', onPress: () => router.push('/booking') },
      ];
  return (
    <View style={{ gap: 12 }}>
      <SectionTitle>Hızlı erişim</SectionTitle>
      <View style={styles.grid}>
        {actions.map((action) => (
          <Pressable
            key={action.title}
            accessibilityRole="button"
            accessibilityLabel={action.title}
            onPress={action.onPress}
            style={styles.gridCell}
          >
            {({ pressed }) => (
              <Card style={[styles.action, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                <View style={[styles.actionIcon, { backgroundColor: tones[action.tone].bg }]}>
                  <Icon name={action.icon} size={22} color={tones[action.tone].fg} />
                </View>
                <View style={{ gap: 2 }}>
                  <Text style={[type.bodyStrong, { color: palette.text }]} numberOfLines={1}>
                    {action.title}
                  </Text>
                  <Text style={[type.caption, { color: palette.muted }]} numberOfLines={1}>
                    {action.detail}
                  </Text>
                </View>
              </Card>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function HeroPanel({ role, centerCode }: { role: BeautyRole; centerCode?: string }) {
  const customer = role === 'customer';
  return (
    <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      {/* Soft violet glow and a large outlined "O" echo the logo without competing with the text. */}
      <View pointerEvents="none" style={styles.glow} />
      <View pointerEvents="none" style={styles.ring} />
      <View style={styles.heroBadge}>
        <Icon name="auto-awesome" size={14} color={brand.violet} />
        <Text style={styles.heroBadgeText}>{customer ? 'Bakım planı' : 'Operasyon merkezi'}</Text>
      </View>
      <Text style={styles.heroTitle}>{customer ? 'Bakım yolculuğunuzu planlayın' : 'Merkeziniz bugüne hazır'}</Text>
      <Text style={styles.heroText}>
        {customer
          ? 'Müsait saatleri görün, paketinizi takip edin ve randevunuzu yönetin.'
          : 'Randevu, kasa, ekip ve stok sinyalleri tek mobil görünümde.'}
      </Text>
      {!customer && centerCode ? (
        <View accessible accessibilityLabel={`Müşteri mobil erişim kodu ${centerCode}`} style={styles.codeBadge}>
          <Icon name="key" size={16} color={brand.violet} />
          <Text style={styles.codeLabel}>Müşteri kodu</Text>
          <Text style={styles.codeText}>{centerCode}</Text>
        </View>
      ) : null}
      <Button
        label={customer ? 'Randevu al' : 'Randevu oluştur'}
        icon="add"
        variant="light"
        onPress={() => router.push('/booking')}
        style={{ alignSelf: 'flex-start', marginTop: 10 }}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 32, gap: 22 },
  row: { flexDirection: 'row', gap: 12 },
  hero: { borderRadius: radius.xxl, padding: 22, gap: 8, overflow: 'hidden' },
  glow: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(145,122,255,0.35)',
  },
  ring: {
    position: 'absolute',
    bottom: -60,
    right: -30,
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 34,
    borderColor: 'rgba(145,122,255,0.16)',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(145,122,255,0.18)',
  },
  heroBadgeText: { color: '#D9D1FF', fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' },
  heroTitle: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 31, letterSpacing: -0.7, marginTop: 8, maxWidth: 300 },
  heroText: { color: 'rgba(255,255,255,0.72)', fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, maxWidth: 300 },
  codeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  codeLabel: { color: 'rgba(255,255,255,0.65)', fontFamily: fonts.semibold, fontSize: 12 },
  codeText: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 13, letterSpacing: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridCell: { width: '47%', flexGrow: 1 },
  action: { padding: 16, gap: 14, minHeight: 118, justifyContent: 'space-between' },
  actionIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
