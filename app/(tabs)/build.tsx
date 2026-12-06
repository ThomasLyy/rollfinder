import React from 'react';
import { Pressable, View } from 'react-native';
import { Href, router } from 'expo-router';
import { Check, ChevronRight, Circle } from 'lucide-react-native';
import { OriginsCard } from '../../components/OriginsCard';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/ui/card';
import { Stepper } from '../../components/ui/stepper';
import { Chip } from '../../components/ui/chip';
import { Input } from '../../components/ui/input';
import { Text } from '../../components/ui/text';
import { gameData, useFeats } from '../../data';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins } from '../../hooks/useSheet';
import { skillList } from '../../types/character';
import {
  boostLevels, boostSlots, choiceKey, chosenBoosts, classChoiceKey, FeatSlot, featSlots, freePicks, freeSkillCount, grantedName, grantedSkills,
  intIncreasedAt, Origins, slotFeat, slotTitle, targetLabel,
} from '../../utils/build';
import { cn } from '../../lib/utils';
import { useColors } from '../../constants/theme';
import { nameOf, useT } from '../../lib/i18n';

const boostTitle: Record<string, string> = { ancestry: "Primes d'ascendance", background: "Primes d'historique", class: 'Prime de classe' };

const variantLabels = [
  ['freeArchetype', 'Archétype gratuit'], ['ancestryParagon', "Parangon d'ascendance"], ['gradualBoosts', 'Primes graduelles'],
] as const;

type Row ={ key: string; title: string; value?: string; done: boolean; href?: Href; disabledHint?: string; indent?: boolean };

export default function BuildScreen() {
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const t = useT();
  const { build, niveau } = char;
  const feats = useFeats() ?? []; // names appear once the feat list has loaded
  const slots = featSlots(o, niveau, build, gameData.effects);

  const boostRow = (source: string): Row => {
    const n = boostSlots(source, o, build).length;
    const chosen = chosenBoosts(build, source, o);
    const missing = source === 'ancestry' ? t("Choisis d'abord l'ascendance") : source === 'background' ? t("Choisis d'abord l'historique") : undefined;
    return {
      key: `boost-${source}`,
      title: t(boostTitle[source] ?? (source === '1' ? '4 primes libres' : n === 1 ? 'Prime de caractéristique' : 'Primes de caractéristique')),
      value: chosen.filter(Boolean).map(k => t(k!)).join(', ') || undefined,
      done: n > 0 && chosen.every(Boolean),
      href: n ? { pathname: '/build/boosts/[source]', params: { source } } : undefined,
      disabledHint: n ? undefined : missing,
    };
  };

  const skillRow = (key: string, title: string): Row => {
    const k = build.skills[key]?.[0];
    return {
      key: `skills-${key}`, title, value: k ? t(skillList.find(s => s.key === k)?.label ?? k) : undefined, done: !!k,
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
        key: 'skills-initial', title: t('Compétences formées'),
        value: [...grantedSkills(build, o), ...free].map(k => t(skillList.find(s => s.key === k)?.label ?? k)).join(', ') || undefined,
        done: choicesDone && free.length >= freeSkillCount(build, o),
        href: { pathname: '/build/skills/[slot]', params: { slot: 'initial' } },
      });
    }
    if (boostLevels(build).includes(level)) {
      rows.push(boostRow(String(level)));
      if (intIncreasedAt(build, o, level)) rows.push(skillRow(`int-${level}`, t('Compétence (Intelligence +1)')));
    }
    if (o.cls?.skillIncreaseLevels.includes(level)) rows.push(skillRow(String(level), t('Amélioration de compétence')));
    // Choices the feat or option in a slot asks for (skill to train, save to improve, Lore name).
    const choiceRows = (slot: FeatSlot, name = t('Don')) =>
      (gameData.effects[slotFeat(build, slot) ?? ''] ?? []).forEach((e, i) => {
        if (e.type !== 'rankChoice' && e.type !== 'lore') return;
        const key = choiceKey(slot.key, i);
        const pick = build.choices[key];
        rows.push({
          key, title: `${name} : ${t(e.type === 'lore' ? 'connaissance' : 'choix')}`, indent: true,
          value: pick ? (e.type === 'lore' ? pick : targetLabel(pick)) : undefined, done: !!pick,
          href: { pathname: '/build/choice', params: { slot: slot.key, effect: String(i) } },
        });
      });
    for (const c of (o.cls?.choices ?? []).filter(c => c.level === level)) {
      const key = classChoiceKey(c);
      const option = c.options.find(op => op.id === build.choices[key]);
      rows.push({ key, title: nameOf(c as { name: string }), value: option && nameOf(option), done: !!option, href: { pathname: '/build/option', params: { key } } });
      const slot = slots.find(s => s.key === key);
      if (slot && option) choiceRows(slot, nameOf(option));
    }
    for (const slot of slots.filter(s => s.at === level)) {
      if (slot.key.startsWith('class-feature-') || slot.key === 'heritage') { choiceRows(slot, grantedName(o, slot.fixed!)); continue; }
      if (slot.fixed && slot.category === 'class') continue; // class option: listed above
      const feat = feats.find(f => f.id === slotFeat(build, slot));
      rows.push({
        key: slot.key,
        title: slot.fixed ? t(slot.key.startsWith('heritage') ? "Don d'héritage" : "Don d'historique") : `${slotTitle(slot)}${slot.parent ? t(' (bonus, niv. {n})', { n: slot.level }) : ''}`,
        value: feat && nameOf(feat), done: !!slotFeat(build, slot), indent: !!slot.parent,
        href: slot.fixed ? undefined : { pathname: '/build/feat/[slot]', params: { slot: slot.key } },
      });
      choiceRows(slot, feat && nameOf(feat));
    }
    return rows;
  };

  return (
    <Screen kicker={char.name.trim() || t('Sans nom')} title={t('Construction')}>
      {!o.cls && (
        <Card>
          <CardHeader title={t('Créer un personnage')} />
          {[
            t('Donne-lui un nom et un niveau, juste en dessous.'),
            t("Choisis ascendance, héritage, historique et classe dans « Origines »."),
            t('Fais les choix de chaque niveau (primes, compétences, dons) qui apparaissent ensuite.'),
          ].map((s, i) => (
            <View key={i} className="flex-row gap-2 py-1">
              <Text className="w-5 font-serif-bold text-primary">{i + 1}.</Text>
              <Text className="flex-1 text-sm">{s}</Text>
            </View>
          ))}
          <Text className="mt-1 text-xs text-muted-foreground">
            {t('La feuille (caractéristiques, PV, compétences, sorts) se remplit seule. Un autre personnage : bouton « Changer » de l\'onglet Personnage.')}
          </Text>
        </Card>
      )}
      <Card>
        <CardHeader title={t('Personnage')} />
        <Text className="mb-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Nom')}</Text>
        <Input value={char.name} onChangeText={s => update(c => ({ ...c, name: s }))} maxLength={40} placeholder={t('Nom du personnage')}
          accessibilityLabel={t('Nom du personnage')} />
        <View className="mt-3 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="font-semibold">{t('Niveau')}</Text>
            <Text className="text-xs text-muted-foreground">{t('Monter de niveau ajoute les choix du nouveau niveau en bas.')}</Text>
          </View>
          <Stepper value={niveau} min={1} max={20} label={t('Niveau')} onChange={n => update(c => ({ ...c, niveau: n }))} />
        </View>
      </Card>
      <OriginsCard />
      <Card>
        <CardHeader title={t('Règles optionnelles')} />
        <View className="flex-row flex-wrap gap-2">
          {variantLabels.map(([k, label]) => (
            <Chip key={k} label={t(label)} selected={!!build.variants?.[k]} onPress={() => update(c => {
              const variants = { ...c.build.variants, [k]: !c.build.variants?.[k] };
              // Level-up boosts change shape with gradual boosts: start them over.
              const boosts = k !== 'gradualBoosts' ? c.build.boosts
                : Object.fromEntries(Object.entries(c.build.boosts).filter(([s]) => !(Number(s) > 1)));
              return { ...c, build: { ...c.build, variants, boosts } };
            })} />
          ))}
        </View>
      </Card>
      {!o.cls ? (
        <Card className="items-center py-6">
          <Text className="font-serif-bold text-lg">{t('Choisis une classe')}</Text>
          <Text className="mt-1 text-center text-sm text-muted-foreground">
            {t('Les choix de chaque niveau (primes, compétences, dons) apparaîtront ici.')}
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
  const colors = useColors();
  const t = useT();
  const features = (o.cls?.features ?? []).filter(f => f.level === level);
  const todo = rows.filter(r => !r.done && r.href).length;
  return (
    <Card>
      <CardHeader
        title={t('Niveau {n}', { n: level })}
        right={<Text className={cn('text-xs font-bold uppercase tracking-widest', todo ? 'text-primary' : 'text-success')}>
          {todo ? t('{n} à choisir', { n: todo }) : t('Complet')}
        </Text>}
      />
      {features.length > 0 && (
        <Text className="mb-1 text-xs text-muted-foreground">{t('Aptitudes : {list}', { list: features.map(f => nameOf(f as { name: string })).join(', ') })}</Text>
      )}
      {rows.map((r, i) => (
        <Pressable
          key={r.key}
          disabled={!r.href}
          onPress={() => r.href && router.push(r.href)}
          accessibilityRole="button"
          accessibilityLabel={`${r.title} : ${r.value ?? t('à choisir')}`}
          className={cn('flex-row items-center py-2.5 active:bg-secondary', i > 0 && 'border-t border-border', !r.href && !r.done && 'opacity-50', r.indent && 'pl-5')}
        >
          <View className="mr-2.5">
            {r.done ? <Check size={16} color={colors.crit} /> : <Circle size={14} color={colors.accent} />}
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{r.title}</Text>
            <Text className={cn('font-semibold', !r.value && 'text-muted-foreground')} numberOfLines={2}>
              {r.value ?? r.disabledHint ?? t('À choisir…')}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.faint} />
        </Pressable>
      ))}
    </Card>
  );
}
