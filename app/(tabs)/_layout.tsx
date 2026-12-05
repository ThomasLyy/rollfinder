import { Tabs } from 'expo-router';
import { Dices, Hammer, ScrollText, Sparkles, Swords } from 'lucide-react-native';
import { useColors } from '../../constants/theme';

export default function TabsLayout() {
  const colors = useColors();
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
        options={{ title: "Dés", tabBarIcon: ({ color, size }) => <Dices color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="character"
        options={{ title: "Personnage", tabBarIcon: ({ color, size }) => <ScrollText color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="combat"
        options={{ title: "Combat", tabBarIcon: ({ color, size }) => <Swords color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="spells"
        options={{ title: "Sorts", tabBarIcon: ({ color, size }) => <Sparkles color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="build"
        options={{ title: "Construction", tabBarIcon: ({ color, size }) => <Hammer color={color} size={size} /> }}
      />
    </Tabs>
  );
}
