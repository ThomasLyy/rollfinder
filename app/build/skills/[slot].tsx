import React from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../../../components/ModalHeader';
import { Card, CardHeader } from '../../../components/ui/card';
import { Chip } from '../../../components/ui/chip';
import { Text } from '../../../components/ui/text';
import { gameData } from '../../../data';
import { useCharacters } from '../../../hooks/useCharacters';
import { useOrigins } from '../../../hooks/useSheet';
import { Build, skillList } from '../../../types/character';
import { canIncrease, freePicks, freeSkillCount, grantedSkills, rankToMastery, skillRanks } from '../../../utils/build';
import { t, useT } from '../../../lib/i18n';

const label = (k: string) => t(skillList.find(s => s.key === k)?.label ?? k);

export default function SkillsScreen() {
  const insets = useSafeAreaInsets();
  const { slot } = useLocalSearchParams<{ slot: string }>();
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  useT();
  const setSkills = (key: string, picks: (string | null)[]) =>
    update(c => ({ ...c, build: { ...c.build, skills: { ...c.build.skills, [key]: picks } } }));

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10">
        {slot === 'initial'
          ? <Initial build={char.build} o={o} setSkills={setSkills} />
          : slot.startsWith('int-')
            ? <IntTraining build={char.build} o={o} level={Number(slot.slice(4))} setSkills={setSkills} />
            : <Increase build={char.build} o={o} level={Number(slot)} setSkills={setSkills} />}
      </ScrollView>
    </View>
  );
}

type Props = { build: Build; o: ReturnType<typeof useOrigins>; setSkills: (key: string, picks: (string | null)[]) => void };

function Initial({ build, o, setSkills }: Props) {
  const choiceSets = o.cls?.skillChoices ?? [];
  const fromOrigins = [...new Set([...(o.background?.skills ?? []), ...(o.cls?.skills ?? [])])];
  const granted = grantedSkills(build, o);
  const free = freePicks(build, o);
  const count = freeSkillCount(build, o);

  const setChoice = (i: number, k: string) => {
    const picks = [...(build.skills.choice ?? [])];
    picks[i] = k;
    setSkills('choice', picks);
  };
  const toggleFree = (k: string) =>
    setSkills('free', free.includes(k) ? free.filter(x => x !== k) : [...free, k]);

  return (
    <>
      <ModalHeader kicker={t('Niveau {n}', { n: 1 })} title={t("Compétences formées")} />
      <Card>
        <CardHeader title={t("Accordées")} />
        <Text className="text-sm">
          {[...fromOrigins.map(label), ...(o.background?.lores ?? [])].join(', ') || t('Aucune')}
        </Text>
        <Text className="mt-1 text-xs text-muted-foreground">{t("Par l'historique et la classe.")}</Text>
      </Card>

      {choiceSets.map((opts, i) => (
        <Card key={i}>
          <CardHeader title={t("Au choix de la classe")} />
          <View className="flex-row flex-wrap gap-2">
            {opts.map(k => (
              <Chip key={k} label={label(k)} selected={build.skills.choice?.[i] === k} onPress={() => setChoice(i, k)} />
            ))}
          </View>
        </Card>
      ))}

      <Card>
        <CardHeader title={t("Au choix")} right={<Text className="font-serif-bold text-lg text-primary">{free.length} / {count}</Text>} />
        <Text className="mb-3 text-xs text-muted-foreground">
          {t("{n} de la classe + ton modificateur d'Intelligence.", { n: o.cls?.additionalSkills ?? 0 })}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {skillList.filter(s => !granted.includes(s.key)).map(s => (
            <Chip key={s.key} label={t(s.label)} selected={free.includes(s.key)}
              disabled={!free.includes(s.key) && free.length >= count} onPress={() => toggleFree(s.key)} />
          ))}
        </View>
      </Card>
    </>
  );
}

function IntTraining({ build, o, level, setSkills }: Props & { level: number }) {
  const key = `int-${level}`;
  const ranks = skillRanks({ ...build, skills: { ...build.skills, [key]: [] } }, o, level, gameData.effects);
  const current = build.skills[key]?.[0];
  return (
    <>
      <ModalHeader kicker={t('Niveau {n}', { n: level })} title={t("Compétence (Intelligence +1)")}>
        <Text className="mt-2 text-sm text-muted-foreground">
          {t("Ton modificateur d'Intelligence augmente : tu deviens qualifié dans une compétence de plus.")}
        </Text>
      </ModalHeader>
      <Card>
        <View className="flex-row flex-wrap gap-2">
          {skillList.filter(s => !ranks[s.key] || current === s.key).map(s => (
            <Chip key={s.key} label={t(s.label)} selected={current === s.key}
              onPress={() => setSkills(key, current === s.key ? [] : [s.key])} />
          ))}
        </View>
      </Card>
    </>
  );
}

function Increase({ build, o, level, setSkills }: Props & { level: number }) {
  // Ranks just before this increase.
  const ranks = skillRanks({ ...build, skills: { ...build.skills, [level]: [] } }, o, level, gameData.effects);
  const current = build.skills[String(level)]?.[0];
  return (
    <>
      <ModalHeader kicker={t('Niveau {n}', { n: level })} title={t("Amélioration de compétence")}>
        <Text className="mt-2 text-sm text-muted-foreground">
          {t("Augmente une compétence d'un rang : expert dès le niveau 3, maître dès le 7, légendaire dès le 15.")}
        </Text>
      </ModalHeader>
      <Card>
        <View className="flex-row flex-wrap gap-2">
          {skillList.map(s => {
            const r = ranks[s.key] ?? 0;
            const ok = canIncrease(r, level);
            return (
              <Chip key={s.key} label={`${t(s.label)} → ${t(rankToMastery(r + 1)).charAt(0).toUpperCase()}`}
                accessibilityLabel={t('{skill}, {from} vers {to}', { skill: t(s.label), from: t(rankToMastery(r)), to: t(rankToMastery(r + 1)) })}
                selected={current === s.key} disabled={!ok}
                onPress={() => setSkills(String(level), current === s.key ? [] : [s.key])} />
            );
          })}
        </View>
      </Card>
    </>
  );
}
