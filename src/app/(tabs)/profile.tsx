import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { IconName } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { Button, Card, ListGroup, ListRow, SectionTitle } from '@/components/ui';
import { sessionRoleLabel, useSession } from '@/core/session';
import { brand, fonts, type, usePalette, type Tone } from '@/theme';

const tiles: { icon: IconName; title: string; detail: string; tone: Tone }[] = [
  { icon: 'notifications-active', title: 'Bildirim tercihleri', detail: 'Hatırlatma ve kampanyalar', tone: 'indigo' },
  { icon: 'favorite-border', title: 'Favori uzman', detail: 'Randevularda öncelikli', tone: 'rose' },
  { icon: 'privacy-tip', title: 'KVKK ve açık rıza', detail: 'İzinlerinizi yönetin', tone: 'emerald' },
  { icon: 'download', title: 'Verilerimi indir', detail: 'Kişisel veri kopyası', tone: 'sky' },
];

export default function ProfileTab() {
  const palette = usePalette();
  const session = useSession();
  const name = session.displayName ?? 'ProBeauty kullanıcısı';
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: palette.background }}>
      <ScrollView>
        <PageHeader title="Profil" subtitle="Hesap, bildirim ve izinler" />
        <View style={styles.body}>
          <Card style={styles.profile}>
            <View style={[styles.avatar, { backgroundColor: brand.navy, borderColor: palette.primarySoft }]}>
              <Text style={styles.initial}>{(name.trim()[0] ?? 'P').toLocaleUpperCase('tr-TR')}</Text>
            </View>
            <Text style={[type.title, { color: palette.text, textAlign: 'center' }]} numberOfLines={1}>
              {name}
            </Text>
            <Text style={[type.caption, { color: palette.muted }]}>{sessionRoleLabel(session)}</Text>
            {session.tenantName ? (
              <View style={[styles.tenant, { backgroundColor: palette.primarySoft }]}>
                <Text style={{ color: palette.primary, fontFamily: fonts.bold, fontSize: 12 }} numberOfLines={1}>
                  {session.tenantName}
                  {session.branchName ? ` · ${session.branchName}` : ''}
                </Text>
              </View>
            ) : null}
          </Card>
          <SectionTitle>Tercihler</SectionTitle>
          <ListGroup>
            {tiles.map((tile, index) => (
              <ListRow key={tile.title} first={index === 0} icon={tile.icon} title={tile.title} detail={tile.detail} tone={tile.tone} />
            ))}
          </ListGroup>
          <Button label="Güvenli çıkış" icon="logout" variant="outlined" onPress={() => void session.signOut()} style={{ marginTop: 6 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 30, gap: 14 },
  profile: { alignItems: 'center', gap: 4, paddingVertical: 24, paddingHorizontal: 20 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  initial: { color: brand.violet, fontFamily: fonts.extrabold, fontSize: 30 },
  tenant: { marginTop: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
});
