import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../components/ModalHeader';
import { Input } from '../components/ui/input';
import { Text } from '../components/ui/text';
import { equipment, traitLabel } from '../data';
import { useCharacters } from '../hooks/useCharacters';
import { Character, DamageDie, DamageType, WeaponCategory } from '../types/character';
import { formatMod } from '../utils/rules';

type Kind = 'weapon' | 'armor' | 'shield';
type Entry = { id: string; name: string; nameEn: string; detail: string; traits: string[]; apply: (c: Character) => Character };
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const categoryFr: Record<string, string> = {
  simple: 'simple', martial: 'de guerre', advanced: 'évoluée', unarmed: 'à mains nues',
  unarmored: 'sans armure', light: 'légère', medium: 'intermédiaire', heavy: 'lourde',
};

// Gear lists. Picking fills the stats; runes (potency, striking) stay on the weapon.
function entries(kind: Kind, weaponId?: string): Entry[] {
  if (kind === 'weapon') return equipment.weapons.map(w => ({
    id: w.id, name: w.name, nameEn: w.nameEn, traits: w.traits,
    detail: `${categoryFr[w.category] ?? w.category} · d${w.die} ${w.damageType}${w.range ? ` · ${w.range * 0.3} m` : ''} · ${w.price}`,
    apply: c => ({
      ...c, weapons: c.weapons.map(x => x.id !== weaponId ? x : {
        ...x, name: w.name, category: w.category as WeaponCategory, die: w.die as DamageDie, damageType: w.damageType as DamageType,
        stat: w.stat, damageStat: w.damageStat, agile: w.agile, forceful: w.forceful, backstabber: w.backstabber,
        twoHand: w.twoHand as 0 | DamageDie, deadly: w.deadly as 0 | DamageDie, fatal: w.fatal as 0 | DamageDie,
      }),
    }),
  }));
  if (kind === 'armor') return equipment.armors.map(a => ({
    id: a.id, name: a.name, nameEn: a.nameEn, traits: a.traits,
    detail: `${categoryFr[a.category] ?? a.category} · CA ${formatMod(a.acBonus)} · DEX max ${a.dexCap ?? '—'}${a.strength ? ` · FOR ${a.strength}` : ''} · ${a.price}`,
    apply: c => ({ ...c, armor: { ...c.armor, name: a.name, category: a.category as Character['armor']['category'], itemBonus: a.acBonus, dexCap: a.dexCap } }),
  }));
  return equipment.shields.map(s => ({
    id: s.id, name: s.name, nameEn: s.nameEn, traits: s.traits,
    detail: `CA +${s.acBonus} · Solidité ${s.hardness} · PV ${s.hp} · ${s.price}`,
    apply: c => ({ ...c, shield: { name: s.name, bonus: s.acBonus, hardness: s.hardness, maxHp: s.hp, damage: 0 } }),
  }));
}

const titles: Record<Kind, string> = { weapon: 'Armes', armor: 'Armures', shield: 'Boucliers' };

export default function EquipmentScreen() {
  const insets = useSafeAreaInsets();
  const { kind, id } = useLocalSearchParams<{ kind: Kind; id?: string }>();
  const { update } = useCharacters();
  const [query, setQuery] = useState('');
  const all = useMemo(() => entries(kind, id), [kind, id]);
  const list = useMemo(() => {
    const q = fold(query.trim());
    return q ? all.filter(e => fold(e.name).includes(q) || fold(e.nameEn).includes(q)) : all;
  }, [all, query]);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker="Équipement" title={titles[kind] ?? 'Équipement'} />
        <Input value={query} onChangeText={setQuery} placeholder={`Rechercher parmi ${all.length}`} className="mb-3"
          autoCorrect={false} accessibilityLabel="Rechercher" />
      </View>
      <FlatList
        data={list}
        keyExtractor={e => e.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        renderItem={({ item: e }) => (
          <Pressable onPress={() => { update(e.apply); router.back(); }} accessibilityRole="button"
            className="mb-2 rounded-lg border border-border bg-card px-4 py-3 active:bg-secondary">
            <Text className="font-serif-bold text-lg">{e.name}</Text>
            <Text className="text-xs text-muted-foreground">{e.detail}</Text>
            {e.traits.length > 0 && <Text className="text-xs text-muted-foreground" numberOfLines={1}>{e.traits.map(traitLabel).join(', ')}</Text>}
          </Pressable>
        )}
      />
    </View>
  );
}
