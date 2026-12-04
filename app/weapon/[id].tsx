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
import { useSheet } from '../../hooks/useSheet';
import { DAMAGE_DICE, damageTypes, masteryRanks, Weapon } from '../../types/character';
import { checkModifier, damageText, formatMod, weaponDamage } from '../../utils/rules';

const masteryOptions = masteryRanks.map(r => ({ value: r, label: r[0].toUpperCase() }));
const categoryOptions = [
  { value: 'simple', label: 'Simple' }, { value: 'martial', label: 'Guerre' }, { value: 'advanced', label: 'Évoluée' }, { value: 'unarmed', label: 'Mains nues' },
] as const;
const dieOptions = DAMAGE_DICE.map(d => ({ value: d, label: `d${d}` }));
const typeOptions = damageTypes.map(t => ({ value: t, label: t }));
const statOptions = [{ value: 'FOR', label: 'FOR' }, { value: 'DEX', label: 'DEX' }] as const;
const dmgStatOptions = [
  { value: 'FOR', label: 'FOR' },
  { value: 'demi', label: '½ FOR' },
  { value: 'aucune', label: 'Aucune' },
] as const;

const traitDieOptions = [{ value: 0 as const, label: '—' }, ...dieOptions];

function TraitSwitch({ title, hint, value, onChange, last }: {
  title: string; hint: string; value: boolean; onChange: (v: boolean) => void; last?: boolean;
}) {
  return (
    <View className={last ? 'flex-row items-center justify-between' : 'mb-4 flex-row items-center justify-between'}>
      <View className="flex-1 pr-3">
        <Text className="font-semibold">{title}</Text>
        <Text className="text-xs text-muted-foreground">{hint}</Text>
      </View>
      <Segmented className="w-36" options={[{ value: 0, label: 'Non' }, { value: 1, label: 'Oui' }]}
        value={value ? 1 : 0} onChange={v => onChange(v === 1)} label={title} />
    </View>
  );
}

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
  const { update } = useCharacters();
  const char = useSheet();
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
  const dmg = damageText(weaponDamage(weapon, char.stats.FOR));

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
          <Button variant="outline" onPress={() => router.push({ pathname: '/equipment', params: { kind: 'weapon', id: weapon.id } })}>
            <Text>Choisir dans la liste des armes</Text>
          </Button>
        </Card>

        <Card>
          <CardHeader title="Attaque" right={<Text className="font-serif-bold text-lg text-primary">{formatMod(attack)}</Text>} />
          <Field label="Caractéristique" hint="DEX pour les armes à distance ou de finesse.">
            <Segmented options={statOptions} value={weapon.stat} onChange={v => set({ stat: v })} label="Caractéristique d'attaque" />
          </Field>
          <Field label="Catégorie">
            <Segmented options={categoryOptions} value={weapon.category} onChange={v => set({ category: v })} label="Catégorie d'arme" />
          </Field>
          {char.built ? (
            <Field label="Maîtrise">
              <Text className="text-sm">{weapon.mastery} <Text className="text-xs text-muted-foreground">· définie par la classe et les dons</Text></Text>
            </Field>
          ) : (
            <Field label="Maîtrise" hint={weapon.mastery}>
              <Segmented options={masteryOptions} value={weapon.mastery} onChange={v => set({ mastery: v })} label="Maîtrise" />
            </Field>
          )}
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
            right={<Text className="font-serif-bold text-lg text-primary">{dmg}</Text>}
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
              <Text className="text-xs text-muted-foreground">
                {weapon.specialization ? `Rage, etc. Spécialisation +${weapon.specialization} déjà comptée.` : 'Spécialisation, rage, etc.'}
              </Text>
            </View>
            <Stepper value={weapon.damageBonus} min={-5} max={20} format={formatMod} label="Bonus aux dégâts" onChange={v => set({ damageBonus: v })} />
          </View>
        </Card>

        <Card>
          <CardHeader title="Traits" />
          <Field label="Deux mains" hint="Dé utilisé quand l'arme est tenue à deux mains.">
            <Segmented options={traitDieOptions} value={weapon.twoHand} onChange={v => set({ twoHand: v })} label="Trait deux mains" />
          </Field>
          <Field label="Mortelle (deadly)" hint="Critique : dé en plus après le doublement (2 avec frappe supérieure, 3 avec frappe majeure).">
            <Segmented options={traitDieOptions} value={weapon.deadly} onChange={v => set({ deadly: v })} label="Trait mortelle" />
          </Field>
          <Field label="Fatale (fatal)" hint="Critique : les dés de l'arme passent à ce dé, plus un dé en plus.">
            <Segmented options={traitDieOptions} value={weapon.fatal} onChange={v => set({ fatal: v })} label="Trait fatale" />
          </Field>
          <TraitSwitch title="Énergique (forceful)" hint="+1 par dé à la 2e attaque, +2 par dé à la 3e."
            value={weapon.forceful} onChange={v => set({ forceful: v })} />
          <TraitSwitch title="Traîtresse (backstabber)" hint="+1 contre une cible prise au dépourvu (+2 avec frappe supérieure)."
            value={weapon.backstabber} onChange={v => set({ backstabber: v })} last />
        </Card>

        <Button variant="destructive" onPress={remove} accessibilityHint="Demande une confirmation.">
          <Text>{confirmDelete ? 'Appuie encore pour supprimer' : "Supprimer l'arme"}</Text>
        </Button>
      </ScrollView>
    </View>
  );
}
