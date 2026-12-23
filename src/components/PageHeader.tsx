import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSession } from '@/core/session';
import { cardShadow, type, usePalette } from '@/theme';

import { BrandLogo } from './BrandLogo';
import { Icon } from './Icon';

/** Large-title screen header: brand mark, small context line, big title and one round action. */
export function PageHeader({ title, subtitle, trailing }: { title: string; subtitle: string; trailing?: ReactNode }) {
  const palette = usePalette();
  const signOut = useSession((state) => state.signOut);
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <BrandLogo size={28} />
          </View>
          {subtitle ? (
            <Text style={[type.caption, { color: palette.muted, flex: 1 }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {trailing ?? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Çıkış yap"
            hitSlop={6}
            onPress={() => void signOut()}
            style={({ pressed }) => [
              styles.round,
              { backgroundColor: palette.surface, borderColor: palette.border, opacity: pressed ? 0.7 : 1 },
              cardShadow(palette),
            ]}
          >
            <Icon name="logout" size={20} color={palette.text} />
          </Pressable>
        )}
      </View>
      <Text accessibilityRole="header" style={[type.display, { color: palette.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 32, height: 32, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
