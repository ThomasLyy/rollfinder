import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../constants/theme';

export default function TabsLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Dés",
            tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="dice-multiple-outline" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="character"
          options={{
            title: "Personnage",
            tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="card-account-details-outline" color={color} size={size} />,
          }}
        />
      </Tabs>
    </>
  );
}
