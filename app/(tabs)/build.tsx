import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Href, router } from 'expo-router';
import { Check, ChevronRight, Circle } from 'lucide-react-native';
import { OriginsCard } from '../../components/OriginsCard';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/ui/card';
import { Stepper } from '../../components/ui/stepper';
import { Text } from '../../components/ui/text';
import { gameData, getFeats } from '../../data';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins } from '../../hooks/useSheet';
import { skillList } from '../../types/character';
import {
  boostSlots, choiceKey, chosenBoosts, featSlots, freePicks, freeSkillCount, grantedSkills, intIncreasedAt, LEVEL_BOOSTS, Origins,
} from '../../utils/build';
import { cn } from '../../lib/utils';
import { colors } from '../../constants/theme';

const featTitle = { ancestry: "Don d'ascendance", class: 'Don de classe', skill: 'Don de compétence', general: 'Don général' };
const boostTitle: Record<string, string> = { ancestry: "Primes d'ascendance", background: "Primes d'historique", class: 'Prime de classe' };
const targetLabel = (t: string) =>
  t.startsWith('skill:') ? skillList.find(s => `skill:${s.key}` === t)?.label ?? t
    : ({ perception: 'Perception', fortitude: 'Vigueur', reflex: 'Réflexes', will: 'Volonté' } as Record<string, string>)[t] ?? t;

type Row = { key: string; title: string; value?: string; done: boolean; href?: Href; disabledHint?: string; indent?: boolean };

export default function BuildScreen() {
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const { build, niveau } = char;
  const feats = useMemo(() => (o.cls ? getFeats() : []), [o.cls]); // loads the feat list on first build
  const slots = featSlots(o.cls, niveau, build, gameData.effects);

  const boostRow = (source: string): Row => {
    const n = boostSlots(source, o, build).length;
    const chosen = chosenBoosts(build, source, o);
    const missing = source === 'ancestry' ? "Choisis d'abord l'ascendance" : source === 'background' ? "Choisis d'abord l'historique" : undefined;
    return {
      key: `boost-${source}`,
      title: boostTitle[source] ?? (source === '1' ? '4 primes libres' : 'Primes de caractéristique'),
      value: chosen.filter(Boolean).join(', ') || undefined,
      done: n > 0 && chosen.every(Boolean),
      href: n ? { pathname: '/build/boosts/[source]', params: { source } } : undefined,
      disabledHint: n ? undefined : missing,
    };
  };

  const skillRow = (key: string, title: string): Row => {
    const k = build.skills[key]?.[0];
    return {
      key: `skills-${key}`, title, value: k ? skillList.find(s => s.key === k)?.label : undefined, done: !!k,
      href: { pathname: '/build/skills/[slot]', params: { slot: key } },
    };
  };

  const rowsFor = (level: number): Row[] => {
    const rows: Row[] = [];
    if (level === 1) {
      rows.push(...['ancestry', 'background', 'class', '1'].map(boostRow));
      const choicesDone = (o.cls?.skillChoices ?? []).every((opts, i) => opts.includes(build.skills.choice?.[i] ?? ''));
      const free = freePicks(build, o);
      rows.push({
        key: 'skills-initial', title: 'Compétences formées',
        value: [...grantedSkills(build, o), ...free].map(k => skillList.find(s => s.key === k)?.label ?? k).join(', ') || undefined,
        done: choicesDone && free.length >= freeSkillCount(build, o),
        href: { pathname: '/build/skills/[slot]', params: { slot: 'initial' } },
      });
    }
    if (LEVEL_BOOSTS.includes(level)) {
      rows.push(boostRow(String(level)));
      if (intIncreasedAt(build, o, level)) rows.push(skillRow(`int-${level}`, 'Compétence (Intelligence +1)'));
    }
    if (o.cls?.skillIncreaseLevels.includes(level)) rows.push(skillRow(String(level), 'Amélioration de compétence'));
    for (const slot of slots.filter(s => s.at === level)) {
      const feat = feats.find(f => f.id === build.feats[slot.key]);
      rows.push({
        key: slot.key, title: `${featTitle[slot.category]}${slot.parent ? ` (bonus, niv. ${slot.level})` : ''}`,
        value: feat?.name, done: !!feat, indent: !!slot.parent,
        href: { pathname: '/build/feat/[slot]', params: { slot: slot.key } },
      });
      // Choices the feat asks for (skill to train, save to improve, Lore name).
      (gameData.effects[build.feats[slot.key]] ?? []).forEach((e, i) => {
        if (e.type !== 'rankChoice' && e.type !== 'lore') return;
        const key = choiceKey(slot.key, i);
        const pick = build.choices[key];
        rows.push({
          key, title: `${feat?.name ?? 'Don'} : ${e.type === 'lore' ? 'connaissance' : 'choix'}`, indent: true,
          value: pick ? (e.type === 'lore' ? pick : targetLabel(pick)) : undefined, done: !!pick,
          href: { pathname: '/build/choice', params: { slot: slot.key, effect: String(i) } },
        });
      });
    }
    return rows;
  };

  return (
    <Screen
      kicker={char.name.trim() || 'Sans nom'}
      title="Construction"
      right={<Stepper value={niveau} min={1} max={20} label="Niveau" onChange={n => update(c => ({ ...c, niveau: n }))} />}
    >
      <OriginsCard />
      {!o.cls ? (
        <Card className="items-center py-6">
          <Text className="font-serif-bold text-lg">Choisis une classe</Text>
          <Text className="mt-1 text-center text-sm text-muted-foreground">
            Les choix de chaque niveau (primes, compétences, dons) apparaîtront ici.
          </Text>
        </Card>
      ) : (
        Array.from({ length: niveau }, (_, i) => i + 1).map(level => (
          <LevelCard key={level} level={level} rows={rowsFor(level)} o={o} />
        ))
      )}
    </Screen>
  );
}

function LevelCard({ level, rows, o }: { level: number; rows: Row[]; o: Origins }) {
  const features = (o.cls?.features ?? []).filter(f => f.level === level);
  const todo = rows.filter(r => !r.done && r.href).length;
  return (
    <Card>
      <CardHeader
        title={`Niveau ${level}`}
        right={<Text className={cn('text-xs font-bold uppercase tracking-widest', todo ? 'text-primary' : 'text-success')}>
          {todo ? `${todo} à choisir` : 'Complet'}
        </Text>}
      />
      {features.length > 0 && (
        <Text className="mb-1 text-xs text-muted-foreground">Aptitudes : {features.map(f => f.name).join(', ')}</Text>
      )}
      {rows.map((r, i) => (
        <Pressable
          key={r.key}
          disabled={!r.href}
          onPress={() => r.href && router.push(r.href)}
          accessibilityRole="button"
          accessibilityLabel={`${r.title} : ${r.value ?? 'à choisir'}`}
          className={cn('flex-row items-center py-2.5 active:bg-secondary', i > 0 && 'border-t border-border', !r.href && 'opacity-50', r.indent && 'pl-5')}
        >
          <View className="mr-2.5">
            {r.done ? <Check size={16} color={colors.crit} /> : <Circle size={14} color={colors.accent} />}
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{r.title}</Text>
            <Text className={cn('font-semibold', !r.value && 'text-muted-foreground')} numberOfLines={2}>
              {r.value ?? r.disabledHint ?? 'À choisir…'}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.faint} />
        </Pressable>
      ))}
    </Card>
  );
}
