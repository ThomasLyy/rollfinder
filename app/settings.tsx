import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../components/ModalHeader';
import { Card, CardHeader } from '../components/ui/card';
import { Segmented } from '../components/ui/segmented';
import { Text } from '../components/ui/text';
import { Theme, useSettings } from '../hooks/useSettings';
import { Lang, useT } from '../lib/i18n';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [settings, set] = useSettings();
  const t = useT();
  const themeOptions: { value: Theme; label: string }[] = [
    { value: 'system', label: t('Système') }, { value: 'light', label: t('Clair') }, { value: 'dark', label: t('Sombre') },
  ];
  // Each language named in itself, so it can be found whatever the current one.
  const languageOptions: { value: Lang; label: string }[] = [{ value: 'fr', label: 'Français' }, { value: 'en', label: 'English' }];

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10">
        <ModalHeader title={t('Paramètres')} />
        <Card>
          <CardHeader title={t('Langue')} />
          <Segmented options={languageOptions} value={settings.language} onChange={language => set({ language })} label="Langue / Language" />
          <Text className="mt-2 text-xs text-muted-foreground">
            {t("Les textes de l'application. Les descriptions des règles restent en français.")}
          </Text>
        </Card>
        <Card>
          <CardHeader title={t('Thème')} />
          <Segmented options={themeOptions} value={settings.theme} onChange={theme => set({ theme })} label={t('Thème')} />
          <Text className="mt-2 text-xs text-muted-foreground">{t('« Système » suit le mode clair ou sombre du téléphone.')}</Text>
        </Card>
        <Card>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-semibold">{t('Animation des dés')}</Text>
              <Text className="text-xs text-muted-foreground">
                {t("Les dés roulent un instant avant d'afficher le résultat, avec un effet sur un 20 ou un 1 naturel. Toujours coupée si le téléphone demande de réduire les animations.")}
              </Text>
            </View>
            <Segmented className="w-36" label={t('Animation des dés')} value={settings.diceAnimation ? 1 : 0}
              options={[{ value: 0, label: t('Non') }, { value: 1, label: t('Oui') }]}
              onChange={v => set({ diceAnimation: v === 1 })} />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
