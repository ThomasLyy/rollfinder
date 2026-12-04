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

const categoryOptions: { value: ArmorCategory; label: string }[] = [
  { value: 'unarmored', label: 'Sans' }, { value: 'light', label: 'Légère' }, { value: 'medium', label: 'Interm.' }, { value: 'heavy', label: 'Lourde' },
];
const capOptions = [{ value: -1, label: '—' }, ...[0, 1, 2, 3, 4, 5].map(n => ({ value: n, label: `+${n}` }))];
const masteryOptions = masteryRanks.map(r => ({ value: r, label: r[0].toUpperCase() }));

export default function ArmorScreen() {
  const insets = useSafeAreaInsets();
  const { update } = useCharacters();
  const sheet = useSheet();
  const a = sheet.armor;
  const set = (change: Partial<Armor>) => update(c => ({ ...c, armor: { ...c.armor, ...change } }));

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10">
        <ModalHeader kicker={sheet.name.trim() || 'Sans nom'} title="Armure" />
        <Card>
          <CardHeader title="Classe d'armure" right={<Text className="font-serif-bold text-2xl text-primary">{armorClass(sheet.stats.DEX, a, sheet.niveau)}</Text>} />
          <Text className="text-xs text-muted-foreground">
            10 + DEX {formatMod(Math.min(sheet.stats.DEX, a.dexCap ?? Infinity))} + maîtrise ({a.mastery}) + objet {formatMod(a.itemBonus)}
          </Text>
        </Card>
        <Card>
          {a.name && <Text className="mb-2 font-serif-bold text-lg">{a.name}</Text>}
          <Button variant="outline" className="mb-4" onPress={() => router.push({ pathname: '/equipment', params: { kind: 'armor' } })}>
            <Text>Choisir dans la liste des armures</Text>
          </Button>
          <Text className="mb-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">Catégorie</Text>
          <Segmented options={categoryOptions} value={a.category} onChange={v => set({ category: v })} label="Catégorie d'armure" />
          <Text className="mb-1.5 mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Maîtrise</Text>
          {sheet.built
            ? <Text className="text-sm">{a.mastery} <Text className="text-xs text-muted-foreground">· définie par la classe et les dons</Text></Text>
            : <Segmented options={masteryOptions} value={a.mastery} onChange={v => set({ mastery: v })} label="Maîtrise de l'armure" />}
          <Text className="mb-1.5 mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Limite de DEX</Text>
          <Segmented options={capOptions} value={a.dexCap ?? -1} onChange={v => set({ dexCap: v < 0 ? null : v })} label="Limite de Dextérité" />
          <View className="mt-4 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-semibold">Bonus d'objet</Text>
              <Text className="text-xs text-muted-foreground">Bonus de l'armure + rune de puissance</Text>
            </View>
            <Stepper value={a.itemBonus} min={0} max={12} format={formatMod} label="Bonus d'objet de l'armure" onChange={v => set({ itemBonus: v })} />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
