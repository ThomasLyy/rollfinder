import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { ModalHeader } from '../../../components/ModalHeader';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Trait } from '../../../components/ui/badge';
import { Text } from '../../../components/ui/text';
import { Feat, featFrName, feats } from '../../../data';
import { useCharacters } from '../../../hooks/useCharacters';
import { useOrigins } from '../../../hooks/useSheet';
import { checkPrereqs, featsForSlot, parseSlot, prereqContext, PrereqCheck, prereqStatus } from '../../../utils/build';
import { cn } from '../../../lib/utils';
import { colors } from '../../../constants/theme';

const titles = { ancestry: "Don d'ascendance", class: 'Don de classe', skill: 'Don de compétence', general: 'Don général' };
const rarityLabel: Record<string, string> = { uncommon: 'peu courant', rare: 'rare', unique: 'unique' };
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function FeatScreen() {
  const insets = useSafeAreaInsets();
  const { slot: key } = useLocalSearchParams<{ slot: string }>();
  const slot = parseSlot(key);
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const selected = char.build.feats[key];

  const ctx = useMemo(() => prereqContext(char, o, feats, slot.level), [char, o, slot.level]);
  const options = useMemo(() => {
    const takenElsewhere = new Set(Object.entries(char.build.feats).filter(([k]) => k !== key).map(([, id]) => id));
    const order = { met: 0, unknown: 1, unmet: 2 };
    // Feats you qualify for first, then the newest (highest level) ones.
    return featsForSlot(slot, o, feats)
      .filter(f => !takenElsewhere.has(f.id))
      .map(feat => ({ feat, checks: checkPrereqs(feat, ctx, featFrName) }))
      .sort((a, b) => order[prereqStatus(a.checks)] - order[prereqStatus(b.checks)] || b.feat.level - a.feat.level);
  }, [char.build.feats, key, o, ctx, slot.category, slot.level]);
  const list = useMemo(() => {
    const q = fold(query.trim());
    return q ? options.filter(({ feat: f }) => fold(f.name).includes(q) || fold(f.nameEn).includes(q)) : options;
  }, [options, query]);

  const setFeat = (id?: string) => {
    update(c => {
      const next = { ...c.build.feats };
      if (id) next[key] = id; else delete next[key];
      return { ...c, build: { ...c.build, feats: next } };
    });
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker={`Niveau ${slot.level}`} title={titles[slot.category]} />
        <Input value={query} onChangeText={setQuery} placeholder={`Rechercher parmi ${options.length} dons`}
          accessibilityLabel="Rechercher un don" className="mb-3" autoCorrect={false} />
      </View>
      <FlatList
        data={list}
        keyExtractor={({ feat }) => feat.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        ListEmptyComponent={<Text className="mt-6 text-center text-muted-foreground">Aucun don disponible.</Text>}
        renderItem={({ item: { feat, checks } }) => (
          <FeatRow feat={feat} checks={checks} open={open === feat.id} selected={selected === feat.id}
            onToggle={() => setOpen(open === feat.id ? null : feat.id)} onChoose={() => setFeat(feat.id)} onRemove={() => setFeat()} />
        )}
      />
    </View>
  );
}

function FeatRow({ feat: f, checks, open, selected, onToggle, onChoose, onRemove }: {
  feat: Feat; checks: PrereqCheck[]; open: boolean; selected: boolean; onToggle: () => void; onChoose: () => void; onRemove: () => void;
}) {
  const status = prereqStatus(checks);
  return (
    <View className={cn('mb-2 rounded-lg border bg-card', selected ? 'border-accent' : 'border-border', status === 'unmet' && !selected && 'opacity-60')}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open, selected }}
        className="flex-row items-center px-4 py-3 active:bg-secondary">
        <View className="flex-1">
          <Text className={cn('font-serif-bold text-lg', selected && 'text-primary')}>{f.name}</Text>
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            Niv. {f.level}{f.nameEn !== f.name ? ` · ${f.nameEn}` : ''}
          </Text>
          {checks.length > 0 && (
            <Text className={cn('mt-0.5 text-xs', status === 'unmet' ? 'text-destructive' : status === 'met' ? 'text-success' : 'text-muted-foreground')}
              numberOfLines={open ? undefined : 2}>
              Prérequis : {checks.map(c => c.text).join(' ; ')}
            </Text>
          )}
        </View>
        {rarityLabel[f.rarity] && <Trait label={rarityLabel[f.rarity]} />}
        {selected && <View className="ml-2"><Check size={20} color={colors.accent} /></View>}
      </Pressable>
      {open && (
        <View className="border-t border-border px-4 pb-4 pt-3">
          {f.traits.length > 0 && (
            <View className="mb-2 flex-row flex-wrap gap-1">{f.traits.map(t => <Trait key={t} label={t} />)}</View>
          )}
          {checks.map((c, i) => (
            <Text key={i} className={cn('text-xs', c.status === 'unmet' ? 'text-destructive' : c.status === 'met' ? 'text-success' : 'text-muted-foreground')}>
              {c.status === 'met' ? '✓' : c.status === 'unmet' ? '✗' : '?'} {c.text}
            </Text>
          ))}
          <Text className="my-3 text-sm leading-5">{f.description || 'Pas de description.'}</Text>
          {selected
            ? <Button variant="outline" onPress={onRemove}><Text>Retirer ce don</Text></Button>
            : <Button variant={status === 'unmet' ? 'outline' : 'default'} onPress={onChoose}>
                <Text>{status === 'unmet' ? 'Choisir quand même' : `Choisir ${f.name}`}</Text>
              </Button>}
        </View>
      )}
    </View>
  );
}
