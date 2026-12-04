import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, CardHeader } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Segmented } from '../../components/ui/segmented';
import { Stepper } from '../../components/ui/stepper';
import { Text } from '../../components/ui/text';
import { useCharacters } from '../../hooks/useCharacters';
import { DAMAGE_DICE, damageTypes, masteryRanks, Weapon } from '../../types/character';
import { checkModifier, damageStatMod, formatMod } from '../../utils/rules';

const masteryOptions = masteryRanks.map(r => ({ value: r, label: r[0].toUpperCase() }));
const dieOptions = DAMAGE_DICE.map(d => ({ value: d, label: `d${d}` }));
const typeOptions = damageTypes.map(t => ({ value: t, label: t }));
const statOptions = [{ value: 'FOR', label: 'FOR' }, { value: 'DEX', label: 'DEX' }] as const;
const dmgStatOptions = [
  { value: 'FOR', label: 'FOR' },
  { value: 'demi', label: '½ FOR' },
  { value: 'aucune', label: 'Aucune' },
] as const;

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</Text>
      {children}
      {hint && <Text className="mt-1 text-xs text-muted-foreground">{hint}</Text>}
    </View>
  );
}

export default function WeaponScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { active: char, update } = useCharacters();
  const weapon = char.weapons.find(w => w.id === id);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!weapon) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="mb-4 text-muted-foreground">Cette arme n'existe plus.</Text>
        <Button variant="outline" onPress={() => router.back()}><Text>Retour</Text></Button>
      </View>
    );
  }

  const set = (change: Partial<Weapon>) =>
    update(c => ({ ...c, weapons: c.weapons.map(w => (w.id === id ? { ...w, ...change } : w)) }));

  const remove = () => {
    clearTimeout(timer.current);
    if (!confirmDelete) {
      setConfirmDelete(true);
      timer.current = setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    update(c => ({ ...c, weapons: c.weapons.filter(w => w.id !== id) }));
    router.back();
  };

  const attack = checkModifier(char.stats[weapon.stat], weapon.mastery, char.niveau, weapon.bonusEquip);
  const dmgMod = damageStatMod(weapon.damageStat, char.stats.FOR) + weapon.damageBonus;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10" keyboardShouldPersistTaps="handled">
        <View className="mx-1 mb-3 mt-3 flex-row items-end justify-between">
          <View className="flex-1">
            <Text className="text-xs font-bold uppercase tracking-widest text-primary">Configurer l'arme</Text>
            <Text accessibilityRole="header" className="font-serif-xbold text-3xl leading-9" numberOfLines={1}>
              {weapon.name.trim() || 'Nouvelle arme'}
            </Text>
          </View>
          <Button size="sm" onPress={() => router.back()}><Text>OK</Text></Button>
        </View>

        <Card>
          <Field label="Nom">
            <Input value={weapon.name} onChangeText={t => set({ name: t })} placeholder="ex. Épée longue +1" maxLength={40}
              accessibilityLabel="Nom de l'arme" />
          </Field>
        </Card>

        <Card>
          <CardHeader title="Attaque" right={<Text className="font-serif-bold text-lg text-primary">{formatMod(attack)}</Text>} />
          <Field label="Caractéristique" hint="DEX pour les armes à distance ou de finesse.">
            <Segmented options={statOptions} value={weapon.stat} onChange={v => set({ stat: v })} label="Caractéristique d'attaque" />
          </Field>
          <Field label="Maîtrise" hint={weapon.mastery}>
            <Segmented options={masteryOptions} value={weapon.mastery} onChange={v => set({ mastery: v })} label="Maîtrise" />
          </Field>
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-semibold">Bonus d'objet</Text>
              <Text className="text-xs text-muted-foreground">Rune de puissance</Text>
            </View>
            <Stepper value={weapon.bonusEquip} min={0} max={3} format={formatMod} label="Bonus d'objet" onChange={v => set({ bonusEquip: v })} />
          </View>
          <View className="mt-4 flex-row items-center justify-between">
            <View>
              <Text className="font-semibold">Agile</Text>
              <Text className="text-xs text-muted-foreground">Pénalité multiple −4 / −8</Text>
            </View>
            <Segmented className="w-36" options={[{ value: 0, label: 'Non' }, { value: 1, label: 'Oui' }]}
              value={weapon.agile ? 1 : 0} onChange={v => set({ agile: v === 1 })} label="Agile" />
          </View>
        </Card>

        <Card>
          <CardHeader
            title="Dégâts"
            right={<Text className="font-serif-bold text-lg text-primary">{weapon.diceCount}d{weapon.die}{dmgMod ? ` ${formatMod(dmgMod)}` : ''}</Text>}
          />
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text className="font-semibold">Nombre de dés</Text>
              <Text className="text-xs text-muted-foreground">Rune de frappe : 2, 3, 4</Text>
            </View>
            <Stepper value={weapon.diceCount} min={1} max={4} label="Nombre de dés" onChange={v => set({ diceCount: v })} />
          </View>
          <Field label="Dé">
            <Segmented options={dieOptions} value={weapon.die} onChange={v => set({ die: v })} label="Dé de dégâts" />
          </Field>
          <Field label="Caractéristique aux dégâts" hint="½ FOR pour les armes propulsives, aucune pour la plupart des armes à distance.">
            <Segmented options={dmgStatOptions} value={weapon.damageStat} onChange={v => set({ damageStat: v })} label="Caractéristique aux dégâts" />
          </Field>
          <Field label="Type">
            <Segmented options={typeOptions} value={weapon.damageType} onChange={v => set({ damageType: v })} label="Type de dégâts" />
          </Field>
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-semibold">Bonus aux dégâts</Text>
              <Text className="text-xs text-muted-foreground">Spécialisation, rage, etc.</Text>
            </View>
            <Stepper value={weapon.damageBonus} min={-5} max={20} format={formatMod} label="Bonus aux dégâts" onChange={v => set({ damageBonus: v })} />
          </View>
        </Card>

        <Button variant="destructive" onPress={remove} accessibilityHint="Demande une confirmation.">
          <Text>{confirmDelete ? 'Appuie encore pour supprimer' : "Supprimer l'arme"}</Text>
        </Button>
      </ScrollView>
    </View>
  );
}
