import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Description } from '../components/Description';
import { ModalHeader } from '../components/ModalHeader';
import { Button } from '../components/ui/button';
import { Chip } from '../components/ui/chip';
import { Input } from '../components/ui/input';
import { Trait } from '../components/ui/badge';
import { Text } from '../components/ui/text';
import { GameItem, priceText, rarityLabel, traitLabel, useItems } from '../data';
import { useCharacters } from '../hooks/useCharacters';
import { newId } from '../types/character';
import { bulkText } from '../utils/inventory';
import { cn, fold } from '../lib/utils';
import { getLang, nameOf, useT } from '../lib/i18n';

const TYPES = [
  { value: '', label: 'Tous' }, { value: 'equipment', label: 'Équipement' }, { value: 'consumable', label: 'Consommables' },
  { value: 'ammo', label: 'Munitions' }, { value: 'backpack', label: 'Contenants' }, { value: 'treasure', label: 'Trésors' },
];

// Add a game item to the inventory.
export default function ItemPickScreen() {
  const insets = useSafeAreaInsets();
  const { update } = useCharacters();
  const t = useT();
  const lang = getLang();
  const all = useItems();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [rare, setRare] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(() => {
    const q = fold(query.trim());
    return (all ?? []).filter(i => (!type || i.type === type) && (rare || i.rarity === 'common')
      && (!q || fold(i.name).includes(q) || fold(i.nameEn).includes(q)))
      .sort((a, b) => a.level - b.level || nameOf(a).localeCompare(nameOf(b), lang));
  }, [all, query, type, rare, lang]);

  const add = (i: GameItem) => {
    update(c => ({ ...c, inventory: [...c.inventory, { id: newId(), itemId: i.id, name: i.name, nameEn: i.nameEn, qty: 1, bulk: i.bulk }] }));
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker={t('Inventaire')} title={t('Ajouter un objet')} />
        <Input value={query} onChangeText={setQuery} placeholder={t('Rechercher parmi {n}', { n: list.length })} className="mb-2"
          autoCorrect={false} accessibilityLabel={t('Rechercher un objet')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" className="mb-3 flex-grow-0"
          contentContainerClassName="gap-2">
          {TYPES.map(x => <Chip key={x.value} label={t(x.label)} selected={type === x.value} onPress={() => setType(x.value)} />)}
          <Chip label={t('Peu courants et rares')} selected={rare} onPress={() => setRare(!rare)} />
        </ScrollView>
      </View>
      <FlatList
        data={list}
        keyExtractor={i => i.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        ListEmptyComponent={<Text className="mt-6 text-center text-muted-foreground">{t(all ? 'Aucun objet.' : 'Chargement des objets…')}</Text>}
        renderItem={({ item: i }) => {
          const isOpen = open === i.id;
          return (
            <View className={cn('mb-2 rounded-lg border bg-card', isOpen ? 'border-accent' : 'border-border')}>
              <Pressable onPress={() => setOpen(isOpen ? null : i.id)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
                className="flex-row items-center px-4 py-3 active:bg-secondary">
                <View className="flex-1">
                  <Text className="font-serif-bold text-lg">{nameOf(i)}</Text>
                  <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                    {[t('Niveau {n}', { n: i.level }), priceText(i.price), t('Encombrement {n}', { n: bulkText(i.bulk) }), lang === 'fr' && i.nameEn !== i.name && i.nameEn]
                      .filter(Boolean).join(' · ')}
                  </Text>
                </View>
                {rarityLabel[i.rarity] && <Trait label={t(rarityLabel[i.rarity])} />}
              </Pressable>
              {isOpen && (
                <View className="border-t border-border px-4 pb-4 pt-3">
                  {i.traits.length > 0 && <View className="mb-2 flex-row flex-wrap gap-1">{i.traits.map(x => <Trait key={x} label={traitLabel(x)} />)}</View>}
                  <Description item={i} className="mb-3" />
                  <Button onPress={() => add(i)}><Text>{t('Ajouter {name}', { name: nameOf(i) })}</Text></Button>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
