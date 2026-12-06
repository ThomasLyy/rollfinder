import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useColorScheme } from 'nativewind';
import { useEffect } from 'react';
import { useFonts, Spectral_600SemiBold, Spectral_700Bold, Spectral_800ExtraBold } from '@expo-google-fonts/spectral';
import { View } from 'react-native';
import { useColors, usePaletteStyle } from '../constants/theme';
import { CharactersProvider } from '../hooks/useCharacters';
import { SettingsProvider } from '../hooks/useSettings';
import { ScreenEffect } from '../components/ScreenEffect';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ Spectral_600SemiBold, Spectral_700Bold, Spectral_800ExtraBold });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  // Font failure falls back to system serif rather than blocking the app.
  if (!loaded && !error) return null;

  return (
    <SettingsProvider>
      <CharactersProvider>
        <AppStack />
      </CharactersProvider>
    </SettingsProvider>
  );
}

function AppStack() {
  const colors = useColors();
  const palette = usePaletteStyle();
  const dark = useColorScheme().colorScheme === 'dark';
  // Root view behind the screens (seen during transitions and keyboard moves).
  useEffect(() => { SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {}); }, [colors.bg]);

  return (
    <View style={[{ flex: 1 }, palette]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScreenEffect>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="characters" options={{ presentation: 'modal' }} />
        <Stack.Screen name="weapon/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="origin/[kind]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="build/boosts/[source]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="build/skills/[slot]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="build/feat/[slot]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="build/choice" options={{ presentation: 'modal' }} />
        <Stack.Screen name="build/option" options={{ presentation: 'modal' }} />
        <Stack.Screen name="armor" options={{ presentation: 'modal' }} />
        <Stack.Screen name="equipment" options={{ presentation: 'modal' }} />
        <Stack.Screen name="spell-pick" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="inventory" options={{ presentation: 'modal' }} />
        <Stack.Screen name="item-pick" options={{ presentation: 'modal' }} />
      </Stack>
      </ScreenEffect>
    </View>
  );
}
