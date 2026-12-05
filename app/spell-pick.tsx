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
import { rarityLabel, Spell, traitLabel, useSpells } from '../data';
import { useCharacters } from '../hooks/useCharacters';
import { useSheet } from '../hooks/useSheet';
import { actionText, defenseText, topRank } from '../utils/spells';
import { cn, fold } from '../lib/utils';
import { getLang, nameOf, useT } from '../lib/i18n';

type Kind = 'spell' | 'cantrip' | 'focus';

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
  const tradition = char.spellcasting.tradition;
  const top = topRank(char.niveau);

  const list = useMemo(() => {
    const q = fold(query.trim());
    return (all ?? []).filter(s =>
      (kind === 'focus' ? s.focus : kind === 'cantrip' ? s.cantrip && !s.focus : !s.cantrip && !s.focus && s.rank <= top)
      && (kind === 'focus' || !tradition || s.traditions.includes(tradition))
      && (!q || fold(s.name).includes(q) || fold(s.nameEn).includes(q)))
      .sort((a, b) => a.rank - b.rank || nameOf(a).localeCompare(nameOf(b), lang));
  }, [all, query, kind, tradition, top, lang]);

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
        <Input value={query} onChangeText={setQuery} placeholder={t('Rechercher parmi {n} sorts', { n: list.length })} className="mb-3"
          autoCorrect={false} accessibilityLabel={t('Rechercher un sort')} />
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
                accessibilityState={{ expanded: isOpen }} className="flex-row items-center px-4 py-3 active:bg-secondary">
                <View className="flex-1">
                  <Text className="font-serif-bold text-lg">{nameOf(s)}</Text>
                  <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                    {s.cantrip ? t('Tour de magie') : t('Rang {n}', { n: s.rank })} · {actionText(s.actions)}{s.defense ? ` · ${defenseText(s.defense)}` : ''}
                    {lang === 'fr' && s.nameEn !== s.name ? ` · ${s.nameEn}` : ''}
                  </Text>
                </View>
                {rarityLabel[s.rarity] && <Trait label={t(rarityLabel[s.rarity])} />}
              </Pressable>
              {isOpen && (
                <View className="border-t border-border px-4 pb-4 pt-3">
                  <View className="mb-2 flex-row flex-wrap gap-1">{s.traits.map(x => <Trait key={x} label={traitLabel(x)} />)}</View>
                  <Text className="mb-3 text-sm leading-5">{s.description || t('Pas de description.')}</Text>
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
