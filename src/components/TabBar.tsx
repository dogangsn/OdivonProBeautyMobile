import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TabRoute } from '@/core/navigation';
import { fonts, radius, usePalette } from '@/theme';

import { Icon, type IconName } from './Icon';

type TabItem = { name: TabRoute; title: string; icon: IconName };

/**
 * Floating pill tab bar: a dark navy capsule (brand ink) where the active tab grows into a
 * violet pill with its label, and inactive tabs show only their icon.
 */
export function TabBar({ state, emitter, navigateToTab, insets, items }: BottomTabBarProps & { items: TabItem[] }) {
  const palette = usePalette();
  const focused = state.routes[state.index]?.name;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: palette.background }]}>
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { backgroundColor: palette.tabBar, borderColor: palette.dark ? palette.border : 'transparent' }]}
      >
        {items.map((item) => {
          const route = state.routes.find((candidate) => candidate.name === item.name);
          if (!route) return null;
          const active = focused === item.name;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!active && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={item.title}
              accessibilityState={{ selected: active }}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={({ pressed }) => [
                styles.item,
                active ? [styles.itemActive, { backgroundColor: palette.primaryStrong }] : null,
                { opacity: pressed && !active ? 0.6 : 1 },
              ]}
            >
              <Icon name={item.icon} size={22} color={active ? '#FFFFFF' : 'rgba(255,255,255,0.55)'} />
              {active ? (
                <Text style={styles.label} numberOfLines={1}>
                  {item.title}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 8 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    shadowColor: '#101828',
    shadowOpacity: 0.22,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  item: {
    flex: 1,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.pill,
  },
  itemActive: { flex: 1.8, paddingHorizontal: 14 },
  label: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 13, flexShrink: 1 },
});
