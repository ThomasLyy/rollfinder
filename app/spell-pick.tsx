import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../components/ModalHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Segmented } from '../components/ui/segmented';
import { Stepper } from '../components/ui/stepper';
import { Trait } from '../components/ui/badge';
import { Text } from '../components/ui/text';
import { Spell, traitLabel, useSpells } from '../data';
import { useCharacters } from '../hooks/useCharacters';
import { useSheet } from '../hooks/useSheet';
import { actionText, defenseText, topRank } from '../utils/spells';
import { cn } from '../lib/utils';

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
type Kind = 'spell' | 'cantrip' | 'focus';
const kinds = [{ value: 'spell', label: 'Sorts' }, { value: 'cantrip', label: 'Tours de magie' }, { value: 'focus', label: 'Focalisés' }] as const;
const rarityLabel: Record<string, string> = { uncommon: 'peu courant', rare: 'rare', unique: 'unique' };

// Add a spell to the repertoire or the prepared list. Spells of the character's tradition, up to the top rank.
export default function SpellPickScreen() {
  const insets = useSafeAreaInsets();
  const { update } = useCharacters();
  const char = useSheet();
  const all = useSpells();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('spell');
  const [open, setOpen] = useState<string | null>(null);
  const [rank, setRank] = useState(1);
  const tradition = char.spellcasting.tradition;
  const top = topRank(char.niveau);

  const list = useMemo(() => {
    const q = fold(query.trim());
    return (all ?? []).filter(s =>
      (kind === 'focus' ? s.focus : kind === 'cantrip' ? s.cantrip && !s.focus : !s.cantrip && !s.focus && s.rank <= top)
      && (kind === 'focus' || !tradition || s.traditions.includes(tradition))
      && (!q || fold(s.name).includes(q) || fold(s.nameEn).includes(q)))
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'fr'));
  }, [all, query, kind, tradition, top]);

  const add = (s: Spell) => {
    const r = s.cantrip || s.focus ? s.rank : rank;
    update(c => ({ ...c, spellcasting: { ...c.spellcasting, spells: [...c.spellcasting.spells.filter(x => !(x.id === s.id && x.rank === r)), { id: s.id, rank: r }] } }));
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker={tradition ? traitLabel(tradition) : 'Toutes traditions'} title="Ajouter un sort" />
        <Segmented className="mb-2" options={[...kinds]} value={kind} onChange={setKind} label="Type de sort" />
        <Input value={query} onChangeText={setQuery} placeholder={`Rechercher parmi ${list.length} sorts`} className="mb-3"
          autoCorrect={false} accessibilityLabel="Rechercher un sort" />
      </View>
      <FlatList
        data={list}
        keyExtractor={s => s.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        ListEmptyComponent={<Text className="mt-6 text-center text-muted-foreground">{all ? 'Aucun sort.' : 'Chargement des sorts…'}</Text>}
        renderItem={({ item: s }) => {
          const isOpen = open === s.id;
          return (
            <View className={cn('mb-2 rounded-lg border bg-card', isOpen ? 'border-accent' : 'border-border')}>
              <Pressable onPress={() => { setOpen(isOpen ? null : s.id); setRank(s.rank); }} accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }} className="flex-row items-center px-4 py-3 active:bg-secondary">
                <View className="flex-1">
                  <Text className="font-serif-bold text-lg">{s.name}</Text>
                  <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                    {s.cantrip ? 'Tour de magie' : `Rang ${s.rank}`} · {actionText(s.actions)}{s.defense ? ` · ${defenseText(s.defense)}` : ''}
                    {s.nameEn !== s.name ? ` · ${s.nameEn}` : ''}
                  </Text>
                </View>
                {rarityLabel[s.rarity] && <Trait label={rarityLabel[s.rarity]} />}
              </Pressable>
              {isOpen && (
                <View className="border-t border-border px-4 pb-4 pt-3">
                  <View className="mb-2 flex-row flex-wrap gap-1">{s.traits.map(t => <Trait key={t} label={traitLabel(t)} />)}</View>
                  <Text className="mb-3 text-sm leading-5">{s.description || 'Pas de description.'}</Text>
                  {!s.cantrip && !s.focus && (
                    <View className="mb-3 flex-row items-center justify-between">
                      <Text className="font-semibold">Rang d'emplacement</Text>
                      <Stepper size="sm" value={rank} min={s.rank} max={Math.max(s.rank, top)} label="Rang d'emplacement" onChange={setRank} />
                    </View>
                  )}
                  <Button onPress={() => add(s)}><Text>Ajouter {s.name}</Text></Button>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
