import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { ActionCost } from '../components/ActionCost';
import { SpellIcon } from '../components/SpellIcon';
import { Description } from '../components/Description';
import { Chip } from '../components/ui/chip';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../components/ModalHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Segmented } from '../components/ui/segmented';
import { Stepper } from '../components/ui/stepper';
import { Trait } from '../components/ui/badge';
import { Text } from '../components/ui/text';
import { rarityLabel, Spell, traitLabel, useSpells } from '../data';
import { useCharacters } from '../hooks/useCharacters';
import { useSheet } from '../hooks/useSheet';
import { defenseText, topRank, TRADITIONS } from '../utils/spells';
import { cn, fold } from '../lib/utils';
import { getLang, nameOf, useT } from '../lib/i18n';

type Kind = 'spell' | 'cantrip' | 'focus';
// Traits every spell has or that say how it is cast, not what it is: no use as a filter.
const NOT_FAMILIES = new Set(['concentrate', 'manipulate', 'cantrip', 'focus', 'uncommon', 'rare', 'unique', 'arcane', 'divine', 'occult', 'primal']);

// Add a spell to the repertoire or the prepared list. Spells of the character's tradition, up to the top rank.
export default function SpellPickScreen() {
  const insets = useSafeAreaInsets();
  const { update } = useCharacters();
  const char = useSheet();
  const t = useT();
  const lang = getLang();
  const kinds = [{ value: 'spell', label: t('Sorts') }, { value: 'cantrip', label: t('Tours de magie') }, { value: 'focus', label: t('Focalisés') }] as const;
  const all = useSpells();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('spell');
  const [open, setOpen] = useState<string | null>(null);
  const [rank, setRank] = useState(1);
  const [rare, setRare] = useState(false); // uncommon and rare spells need the GM's say-so: hidden unless asked for
  const [trait, setTrait] = useState<string | null>(null);
  const [tradition, setTradition] = useState(char.spellcasting.tradition); // '' = all traditions
  const top = topRank(char.niveau);

  // Spells the character can take, before the trait filter; the traits to filter by come from them.
  const allowed = useMemo(() => (all ?? []).filter(s =>
    (kind === 'focus' ? s.focus : kind === 'cantrip' ? s.cantrip && !s.focus : !s.cantrip && !s.focus && s.rank <= top)
    && (kind === 'focus' || !tradition || s.traditions.includes(tradition))
    && (rare || s.rarity === 'common')), [all, kind, tradition, top, rare]);
  const traits = useMemo(() => {
    const count = new Map<string, number>();
    for (const s of allowed) for (const x of s.traits) if (!NOT_FAMILIES.has(x)) count.set(x, (count.get(x) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([x]) => x);
  }, [allowed]);
  const list = useMemo(() => {
    const q = fold(query.trim());
    return allowed.filter(s => (!trait || s.traits.includes(trait)) && (!q || fold(s.name).includes(q) || fold(s.nameEn).includes(q)))
      .sort((a, b) => a.rank - b.rank || nameOf(a).localeCompare(nameOf(b), lang));
  }, [allowed, query, trait, lang]);

  const add = (s: Spell) => {
    const r = s.cantrip || s.focus ? s.rank : rank;
    update(c => ({ ...c, spellcasting: { ...c.spellcasting, spells: [...c.spellcasting.spells.filter(x => !(x.id === s.id && x.rank === r)), { id: s.id, rank: r }] } }));
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker={tradition ? traitLabel(tradition) : t('Toutes traditions')} title={t('Ajouter un sort')} />
        <Segmented className="mb-2" options={[...kinds]} value={kind} onChange={setKind} label={t('Type de sort')} />
        {kind !== 'focus' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2 flex-grow-0" contentContainerClassName="gap-2"
            accessibilityRole="radiogroup" accessibilityLabel={t('Tradition')}>
            {[{ value: '', label: 'Toutes' }, ...TRADITIONS].map(x => (
              <Chip key={x.value} label={t(x.label)} selected={tradition === x.value} onPress={() => setTradition(x.value)} />
            ))}
          </ScrollView>
        )}
        <Input value={query} onChangeText={setQuery} placeholder={t('Rechercher parmi {n} sorts', { n: list.length })} className="mb-2"
          autoCorrect={false} accessibilityLabel={t('Rechercher un sort')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" className="mb-3 flex-grow-0"
          contentContainerClassName="gap-2">
          <Chip label={t('Peu courants et rares')} selected={rare} onPress={() => setRare(!rare)} />
          {traits.map(x => <Chip key={x} label={traitLabel(x)} selected={trait === x} onPress={() => setTrait(trait === x ? null : x)} />)}
        </ScrollView>
      </View>
      <FlatList
        data={list}
        keyExtractor={s => s.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        ListEmptyComponent={<Text className="mt-6 text-center text-muted-foreground">{t(all ? 'Aucun sort.' : 'Chargement des sorts…')}</Text>}
        renderItem={({ item: s }) => {
          const isOpen = open === s.id;
          return (
            <View className={cn('mb-2 rounded-lg border bg-card', isOpen ? 'border-accent' : 'border-border')}>
              <Pressable onPress={() => { setOpen(isOpen ? null : s.id); setRank(s.rank); }} accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }} className="flex-row items-center gap-3 px-4 py-3 active:bg-secondary">
                <SpellIcon traits={s.traits} />
                <View className="flex-1">
                  <Text className="font-serif-bold text-lg">{nameOf(s)}</Text>
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-xs text-muted-foreground">{s.cantrip ? t('Tour de magie') : t('Rang {n}', { n: s.rank })}</Text>
                    <ActionCost actions={s.actions} />
                    <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
                      {[s.defense && defenseText(s.defense), lang === 'fr' && s.nameEn !== s.name && s.nameEn].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                </View>
                {rarityLabel[s.rarity] && <Trait label={t(rarityLabel[s.rarity])} />}
              </Pressable>
              {isOpen && (
                <View className="border-t border-border px-4 pb-4 pt-3">
                  <View className="mb-2 flex-row flex-wrap gap-1">{s.traits.map(x => <Trait key={x} label={traitLabel(x)} />)}</View>
                  <Description item={s} className="mb-3" />
                  {!s.cantrip && !s.focus && (
                    <View className="mb-3 flex-row items-center justify-between">
                      <Text className="font-semibold">{t("Rang d'emplacement")}</Text>
                      <Stepper size="sm" value={rank} min={s.rank} max={Math.max(s.rank, top)} label={t("Rang d'emplacement")} onChange={setRank} />
                    </View>
                  )}
                  <Button onPress={() => add(s)}><Text>{t('Ajouter {name}', { name: nameOf(s) })}</Text></Button>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
