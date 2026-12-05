import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ModalHeader } from '../components/ModalHeader';
import { Button } from '../components/ui/button';
import { Card, CardHeader } from '../components/ui/card';
import { Segmented } from '../components/ui/segmented';
import { Stepper } from '../components/ui/stepper';
import { Text } from '../components/ui/text';
import { useCharacters } from '../hooks/useCharacters';
import { useSheet } from '../hooks/useSheet';
import { Armor, ArmorCategory, masteryRanks } from '../types/character';
import { armorClass } from '../utils/build';
import { formatMod } from '../utils/rules';
import { useT } from '../lib/i18n';
const capOptions = [{ value: -1, label: '—' }, ...[0, 1, 2, 3, 4, 5].map(n => ({ value: n, label: `+${n}` }))];

export default function ArmorScreen() {
  const insets = useSafeAreaInsets();
  const { update } = useCharacters();
  const sheet = useSheet();
  const t = useT();
  const a = sheet.armor;
  const categoryOptions: { value: ArmorCategory; label: string }[] = [
    { value: 'unarmored', label: t('Sans') }, { value: 'light', label: t('Légère') }, { value: 'medium', label: t('Interm.') }, { value: 'heavy', label: t('Lourde') },
  ];
  const masteryOptions = masteryRanks.map(r => ({ value: r, label: t(r).charAt(0).toUpperCase() }));
  const set = (change: Partial<Armor>) => update(c => ({ ...c, armor: { ...c.armor, ...change } }));

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10">
        <ModalHeader kicker={sheet.name.trim() || t('Sans nom')} title={t('Armure')} />
        <Card>
          <CardHeader title={t("Classe d'armure")} right={<Text className="font-serif-bold text-2xl text-primary">{armorClass(sheet.stats.DEX, a, sheet.niveau)}</Text>} />
          <Text className="text-xs text-muted-foreground">
            {t('10 + DEX {dex} + maîtrise ({rank}) + objet {item}', { dex: formatMod(Math.min(sheet.stats.DEX, a.dexCap ?? Infinity)), rank: t(a.mastery), item: formatMod(a.itemBonus) })}
          </Text>
        </Card>
        <Card>
          {a.name && <Text className="mb-2 font-serif-bold text-lg">{a.name}</Text>}
          <Button variant="outline" className="mb-4" onPress={() => router.push({ pathname: '/equipment', params: { kind: 'armor' } })}>
            <Text>{t('Choisir dans la liste des armures')}</Text>
          </Button>
          <Text className="mb-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Catégorie')}</Text>
          <Segmented options={categoryOptions} value={a.category} onChange={v => set({ category: v })} label={t("Catégorie d'armure")} />
          <Text className="mb-1.5 mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Maîtrise')}</Text>
          {sheet.built
            ? <Text className="text-sm">{t(a.mastery)} <Text className="text-xs text-muted-foreground">{t('· définie par la classe et les dons')}</Text></Text>
            : <Segmented options={masteryOptions} value={a.mastery} onChange={v => set({ mastery: v })} label={t("Maîtrise de l'armure")} />}
          <Text className="mb-1.5 mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Limite de DEX')}</Text>
          <Segmented options={capOptions} value={a.dexCap ?? -1} onChange={v => set({ dexCap: v < 0 ? null : v })} label={t('Limite de Dextérité')} />
          <View className="mt-4 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-semibold">{t("Bonus d'objet")}</Text>
              <Text className="text-xs text-muted-foreground">{t("Bonus de l'armure + rune de puissance")}</Text>
            </View>
            <Stepper value={a.itemBonus} min={0} max={12} format={formatMod} label={t("Bonus d'objet de l'armure")} onChange={v => set({ itemBonus: v })} />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
