import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { ModalHeader } from '../../../components/ModalHeader';
import { Description } from '../../../components/Description';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Trait } from '../../../components/ui/badge';
import { Text } from '../../../components/ui/text';
import { Feat, featFrName, gameData, rarityLabel, traitLabel, useFeats } from '../../../data';
import { useCharacters } from '../../../hooks/useCharacters';
import { useOrigins } from '../../../hooks/useSheet';
import { checkPrereqs, dropSlot, featsForSlot, featSlots, findSlot, parseSlot, slotFeat, slotTitle, prereqContext, PrereqCheck, prereqStatus } from '../../../utils/build';
import { cn, fold } from '../../../lib/utils';
import { useColors } from '../../../constants/theme';
import { getLang, nameOf, useT } from '../../../lib/i18n';

export default function FeatScreen() {
  const insets = useSafeAreaInsets();
  const { slot: key } = useLocalSearchParams<{ slot: string }>();
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const t = useT();
  const lang = getLang();
  const slot = findSlot(o, char.niveau, char.build, gameData.effects, key) ?? parseSlot(key);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const selected = char.build.feats[key];

  const loaded = useFeats();
  const feats = useMemo(() => loaded ?? [], [loaded]);
  const ctx = useMemo(() => prereqContext(char, o, feats, gameData.effects, slot), [char, o, key, feats]); // eslint-disable-line react-hooks/exhaustive-deps
  const options = useMemo(() => {
    // A feat can be taken again only up to its own limit (Skill Training, Additional Lore…).
    const counts = new Map<string, number>();
    featSlots(o, char.niveau, char.build, gameData.effects).filter(s => s.key !== key).map(s => slotFeat(char.build, s))
      .forEach(id => id && counts.set(id, (counts.get(id) ?? 0) + 1));
    const order = { met: 0, unknown: 1, unmet: 2 };
    // Feats you qualify for first, then the newest (highest level) ones.
    return featsForSlot(slot, o, feats)
      .filter(f => (counts.get(f.id) ?? 0) < f.maxTakable)
      .map(feat => ({ feat, checks: checkPrereqs(feat, ctx, featFrName) }))
      .sort((a, b) => order[prereqStatus(a.checks)] - order[prereqStatus(b.checks)] || b.feat.level - a.feat.level);
  }, [char.build.feats, key, o, ctx, feats, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => {
    const q = fold(query.trim());
    return q ? options.filter(({ feat: f }) => fold(f.name).includes(q) || fold(f.nameEn).includes(q)) : options;
  }, [options, query]);

  const setFeat = (id?: string) => {
    update(c => {
      const build = dropSlot(c.build, key);
      const feats = { ...build.feats };
      if (id) feats[key] = id; else delete feats[key];
      const { [`feat:${key}`]: _, ...skills } = c.skills; // item bonus of the Lore that feat gave
      return { ...c, skills, build: { ...build, feats } };
    });
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker={slot.parent ? t('Niveau {n} · don bonus de niveau {l}', { n: slot.at, l: slot.level }) : t('Niveau {n}', { n: slot.at })} title={slotTitle(slot)} />
        <Input value={query} onChangeText={setQuery} placeholder={t('Rechercher parmi {n} dons', { n: options.length })}
          accessibilityLabel={t("Rechercher un don")} className="mb-3" autoCorrect={false} />
      </View>
      <FlatList
        data={list}
        keyExtractor={({ feat }) => feat.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        ListEmptyComponent={<Text className="mt-6 text-center text-muted-foreground">{t(loaded ? 'Aucun don disponible.' : 'Chargement des dons…')}</Text>}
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
  const colors = useColors();
  const t = useT();
  const status = prereqStatus(checks);
  return (
    <View className={cn('mb-2 rounded-lg border bg-card', selected ? 'border-accent' : 'border-border', status === 'unmet' && !selected && 'opacity-60')}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open, selected }}
        className="flex-row items-center px-4 py-3 active:bg-secondary">
        <View className="flex-1">
          <Text className={cn('font-serif-bold text-lg', selected && 'text-primary')}>{nameOf(f)}</Text>
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {t('Niv. {n}', { n: f.level })}{getLang() === 'fr' && f.nameEn !== f.name ? ` · ${f.nameEn}` : ''}
          </Text>
          {checks.length > 0 && (
            <Text className={cn('mt-0.5 text-xs', status === 'unmet' ? 'text-destructive' : status === 'met' ? 'text-success' : 'text-muted-foreground')}
              numberOfLines={open ? undefined : 2}>
              {t('Prérequis : {list}', { list: checks.map(c => c.text).join(' ; ') })}
            </Text>
          )}
        </View>
        {rarityLabel[f.rarity] && <Trait label={t(rarityLabel[f.rarity])} />}
        {selected && <View className="ml-2"><Check size={20} color={colors.accent} /></View>}
      </Pressable>
      {open && (
        <View className="border-t border-border px-4 pb-4 pt-3">
          {f.traits.length > 0 && (
            <View className="mb-2 flex-row flex-wrap gap-1">{f.traits.map(x => <Trait key={x} label={traitLabel(x)} />)}</View>
          )}
          {checks.map((c, i) => (
            <Text key={i} className={cn('text-xs', c.status === 'unmet' ? 'text-destructive' : c.status === 'met' ? 'text-success' : 'text-muted-foreground')}>
              {c.status === 'met' ? '✓' : c.status === 'unmet' ? '✗' : '?'} {c.text}
            </Text>
          ))}
          <Description item={f} className="my-3" />
          {selected
            ? <Button variant="outline" onPress={onRemove}><Text>{t("Retirer ce don")}</Text></Button>
            : <Button variant={status === 'unmet' ? 'outline' : 'default'} onPress={onChoose}>
                <Text>{status === 'unmet' ? t('Choisir quand même') : t('Choisir {name}', { name: nameOf(f) })}</Text>
              </Button>}
        </View>
      )}
    </View>
  );
}
