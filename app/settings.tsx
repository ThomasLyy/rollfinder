import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../components/ModalHeader';
import { Card, CardHeader } from '../components/ui/card';
import { Segmented } from '../components/ui/segmented';
import { Text } from '../components/ui/text';
import { Theme, useSettings } from '../hooks/useSettings';

const themeOptions: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Système' }, { value: 'light', label: 'Clair' }, { value: 'dark', label: 'Sombre' },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [settings, set] = useSettings();

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10">
        <ModalHeader title="Paramètres" />
        <Card>
          <CardHeader title="Thème" />
          <Segmented options={themeOptions} value={settings.theme} onChange={theme => set({ theme })} label="Thème" />
          <Text className="mt-2 text-xs text-muted-foreground">« Système » suit le mode clair ou sombre du téléphone.</Text>
        </Card>
        <Card>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-semibold">Animation des dés</Text>
              <Text className="text-xs text-muted-foreground">
                Les dés roulent un instant avant d'afficher le résultat, avec un effet sur un 20 ou un 1 naturel. Toujours coupée si le téléphone demande de réduire les animations.
              </Text>
            </View>
            <Segmented className="w-36" label="Animation des dés" value={settings.diceAnimation ? 1 : 0}
              options={[{ value: 0, label: 'Non' }, { value: 1, label: 'Oui' }]}
              onChange={v => set({ diceAnimation: v === 1 })} />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
