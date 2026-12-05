import { Tabs } from 'expo-router';
import { Dices, Hammer, ScrollText, Sparkles, Swords } from 'lucide-react-native';
import { useColors } from '../../constants/theme';
import { useT } from '../../lib/i18n';

export default function TabsLayout() {
  const colors = useColors();
  const t = useT();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: 'Spectral_600SemiBold', fontSize: 12 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t("Dés"), tabBarIcon: ({ color, size }) => <Dices color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="character"
        options={{ title: t("Personnage"), tabBarIcon: ({ color, size }) => <ScrollText color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="combat"
        options={{ title: t("Combat"), tabBarIcon: ({ color, size }) => <Swords color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="spells"
        options={{ title: t("Sorts"), tabBarIcon: ({ color, size }) => <Sparkles color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="build"
        options={{ title: t("Construction"), tabBarIcon: ({ color, size }) => <Hammer color={color} size={size} /> }}
      />
    </Tabs>
  );
}
