import { Tabs } from 'expo-router/js-tabs';

import { Icon } from '@/components/Icon';
import { TabBar } from '@/components/TabBar';
import { ALL_TAB_ROUTES, tabsByRole } from '@/core/navigation';
import { useSession } from '@/core/session';
import { usePalette } from '@/theme';

export default function TabsLayout() {
  const role = useSession((state) => state.role) ?? 'customer';
  const palette = usePalette();
  const visible = tabsByRole[role];
  const hidden = ALL_TAB_ROUTES.filter((name) => !visible.some((tab) => tab.name === name));

  return (
    <Tabs
      key={role}
      tabBar={(props) => <TabBar {...props} items={visible} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.background },
      }}
    >
      {visible.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => <Icon name={tab.icon} color={color as string} size={size} />,
          }}
        />
      ))}
      {hidden.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
