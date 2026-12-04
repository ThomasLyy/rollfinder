import React from 'react';
import { Pressable, View } from 'react-native';
import { Href, router } from 'expo-router';
import { Check, ChevronRight, Circle } from 'lucide-react-native';
import { OriginsCard } from '../../components/OriginsCard';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/ui/card';
import { Stepper } from '../../components/ui/stepper';
import { Text } from '../../components/ui/text';
import { feats } from '../../data';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins } from '../../hooks/useSheet';
import { skillList } from '../../types/character';
import {
  boostSlots, chosenBoosts, featSlots, freePicks, freeSkillCount, grantedSkills, LEVEL_BOOSTS, Origins,
} from '../../utils/build';
import { cn } from '../../lib/utils';
import { colors } from '../../constants/theme';

const featTitle = { ancestry: "Don d'ascendance", class: 'Don de classe', skill: 'Don de compétence', general: 'Don général' };
const boostTitle: Record<string, string> = { ancestry: "Primes d'ascendance", background: "Primes d'historique", class: 'Prime de classe' };
const skillLabel = (k: string) => skillList.find(s => s.key === k)?.label ?? k;

type Row = { key: string; title: string; value?: string; done: boolean; href?: Href; disabledHint?: string };

export default function BuildScreen() {
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const { build, niveau } = char;

  const boostRow = (source: string): Row => {
    const slots = boostSlots(source, o);
    const chosen = chosenBoosts(build, source, o);
    const missing = source === 'ancestry' ? "Choisis d'abord l'ascendance" : source === 'background' ? "Choisis d'abord l'historique" : undefined;
    return {
      key: `boost-${source}`,
      title: boostTitle[source] ?? (source === '1' ? '4 primes libres' : 'Primes de caractéristique'),
      value: chosen.filter(Boolean).join(', ') || undefined,
      done: slots.length > 0 && chosen.every(Boolean),
      href: slots.length ? { pathname: '/build/boosts/[source]', params: { source } } : undefined,
      disabledHint: slots.length ? undefined : missing,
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
        value: [...grantedSkills(build, o), ...free].map(skillLabel).join(', ') || undefined,
        done: choicesDone && free.length >= freeSkillCount(build, o),
        href: { pathname: '/build/skills/[slot]', params: { slot: 'initial' } },
      });
    }
    if (LEVEL_BOOSTS.includes(level)) rows.push(boostRow(String(level)));
    if (o.cls?.skillIncreaseLevels.includes(level)) {
      const k = build.skills[String(level)]?.[0];
      rows.push({
        key: `skills-${level}`, title: 'Amélioration de compétence', value: k ? skillLabel(k) : undefined, done: !!k,
        href: { pathname: '/build/skills/[slot]', params: { slot: String(level) } },
      });
    }
    for (const slot of featSlots(o.cls, niveau).filter(s => s.level === level)) {
      const feat = feats.find(f => f.id === build.feats[slot.key]);
      rows.push({
        key: slot.key, title: featTitle[slot.category], value: feat?.name, done: !!feat,
        href: { pathname: '/build/feat/[slot]', params: { slot: slot.key } },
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
  const todo = rows.filter(r => !r.done).length;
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
          className={cn('flex-row items-center py-2.5 active:bg-secondary', i > 0 && 'border-t border-border', !r.href && 'opacity-50')}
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
