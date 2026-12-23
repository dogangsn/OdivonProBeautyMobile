import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { IconName } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { Badge, ListGroup, ListRow } from '@/components/ui';
import { usePalette, type Tone } from '@/theme';

const actions: { icon: IconName; title: string; detail: string; tone: Tone; onPress?: () => void }[] = [
  {
    icon: 'play-circle-outline',
    title: 'Sıradaki seansı başlat',
    detail: 'Check-in yapılmış randevudan seans formu açılır',
    tone: 'emerald',
    onPress: () => router.navigate('/appointments'),
  },
  { icon: 'history', title: 'Seans geçmişi', detail: 'Uygulama parametreleri ve reaksiyon notları', tone: 'indigo' },
  { icon: 'photo-camera', title: 'Öncesi / sonrası medya', detail: 'MainApi imzalı yükleme akışı', tone: 'purple' },
];

export default function SessionHubTab() {
  const palette = usePalette();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: palette.background }}>
      <ScrollView>
        <PageHeader title="Seans Merkezi" subtitle="Uygulama, fotoğraf ve klinik notları" />
        <View style={styles.body}>
          <ListGroup>
            {actions.map((action, index) => (
              <ListRow
                key={action.title}
                first={index === 0}
                icon={action.icon}
                title={action.title}
                detail={action.detail}
                tone={action.tone}
                onPress={action.onPress}
                trailing={action.onPress ? undefined : <Badge label="Yakında" tone="slate" />}
              />
            ))}
          </ListGroup>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 30, gap: 12 },
});
