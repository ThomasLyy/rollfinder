import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { Button } from '../../components/ui/button';
import { Description } from '../../components/Description';
import { Input } from '../../components/ui/input';
import { Trait } from '../../components/ui/badge';
import { Text } from '../../components/ui/text';
import { useCharacters } from '../../hooks/useCharacters';
import { heritagesFor, OriginEntry, OriginKind, originLists, originTitles, rarityLabel } from '../../data';
import { dropFeats } from '../../utils/build';
import { cn, fold } from '../../lib/utils';
import { useColors } from '../../constants/theme';
import { getLang, nameOf, useT } from '../../lib/i18n';

export default function OriginScreen() {
  const insets = useSafeAreaInsets();
  const { kind } = useLocalSearchParams<{ kind: OriginKind }>();
  const { active: char, update } = useCharacters();
  const colors = useColors();
  const t = useT();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const selected = char.origins[kind];

  const list = useMemo(() => {
    const base = kind === 'heritage' ? heritagesFor(char.origins.ancestry) : originLists[kind] ?? [];
    const q = fold(query.trim());
    return q ? base.filter(e => fold(e.name).includes(q) || fold(e.nameEn).includes(q)) : base;
  }, [kind, query, char.origins.ancestry]);

  if (!originLists[kind]) return null;

  const choose = (e: OriginEntry) => {
    update(c => {
      const origins = { ...c.origins, [kind]: e.id };
      // A new ancestry invalidates a heritage that belongs to another one.
      if (kind === 'ancestry' && !heritagesFor(e.id).some(h => h.id === origins.heritage)) delete origins.heritage;
      const changed = c.origins[kind] && c.origins[kind] !== e.id;
      let build = changed ? dropFeats(c.build, kind) : c.build;
      if (changed && kind === 'ancestry') build = dropFeats(build, 'heritage');
      return { ...c, origins, build };
    });
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <View className="mx-1 mb-3 mt-3 flex-row items-end justify-between">
          <View className="flex-1">
            <Text className="text-xs font-bold uppercase tracking-widest text-primary">{char.name.trim() || t('Sans nom')}</Text>
            <Text accessibilityRole="header" className="font-serif-xbold text-3xl leading-9">{t(originTitles[kind])}</Text>
          </View>
          <Button size="sm" variant="outline" onPress={() => router.back()}><Text>{t('Fermer')}</Text></Button>
        </View>
        <Input value={query} onChangeText={setQuery} placeholder={t('Rechercher')} accessibilityLabel={t('Rechercher {name}', { name: t(originTitles[kind]) })}
          className="mb-3" autoCorrect={false} />
      </View>

      <FlatList
        data={list}
        keyExtractor={e => e.id}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        ListEmptyComponent={<Text className="mt-6 text-center text-muted-foreground">{t('Aucun résultat.')}</Text>}
        renderItem={({ item: e }) => {
          const isOpen = open === e.id;
          const on = selected === e.id;
          return (
            <View className={cn('mb-2 rounded-lg border bg-card', on ? 'border-accent' : 'border-border')}>
              <Pressable onPress={() => setOpen(isOpen ? null : e.id)} accessibilityRole="button"
                accessibilityState={{ expanded: isOpen, selected: on }} className="flex-row items-center px-4 py-3 active:bg-secondary">
                <View className="flex-1">
                  <Text className={cn('font-serif-bold text-lg', on && 'text-primary')}>{nameOf(e)}</Text>
                  <Text className="text-xs text-muted-foreground">
                    {getLang() === 'fr' && e.nameEn !== e.name ? `${e.nameEn} · ` : ''}{e.source}
                  </Text>
                </View>
                {rarityLabel[e.rarity] && <Trait label={t(rarityLabel[e.rarity])} />}
                {on && <View className="ml-2"><Check size={20} color={colors.accent} /></View>}
              </Pressable>
              {isOpen && (
                <View className="border-t border-border px-4 pb-4 pt-3">
                  <Description item={e} className="mb-3" />
                  <Button onPress={() => choose(e)}><Text>{on ? t('Déjà choisi') : t('Choisir {name}', { name: nameOf(e) })}</Text></Button>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
