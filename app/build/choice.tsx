import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../../components/ModalHeader';
import { Card } from '../../components/ui/card';
import { Chip } from '../../components/ui/chip';
import { Input } from '../../components/ui/input';
import { Text } from '../../components/ui/text';
import { gameData, useFeats } from '../../data';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins } from '../../hooks/useSheet';
import { nameOf, useT } from '../../lib/i18n';
import { choiceKey, findSlot, grantedName, rankToMastery, skillRanks, slotFeat, stepsAt, targetLabel } from '../../utils/build';

// A choice a feat asks for: which skill or save it improves, or the name of a Lore skill.
export default function ChoiceScreen() {
  const insets = useSafeAreaInsets();
  const { slot, effect } = useLocalSearchParams<{ slot: string; effect: string }>();
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const t = useT();
  const key = choiceKey(slot, Number(effect));
  const s = findSlot(o, char.niveau, char.build, gameData.effects, slot);
  const id = s && slotFeat(char.build, s);
  const e = gameData.effects[id ?? '']?.[Number(effect)];
  const feat = useFeats()?.find(f => f.id === id);
  const featName = feat ? nameOf(feat) : id && grantedName(o, id);
  const current = char.build.choices[key];
  const [lore, setLore] = useState(current ?? '');

  const set = (value?: string) =>
    update(c => {
      const choices = { ...c.build.choices };
      if (value) choices[key] = value; else delete choices[key];
      return { ...c, build: { ...c.build, choices } };
    });

  if (!s || !e || (e.type !== 'rankChoice' && e.type !== 'lore')) {
    return <View className="flex-1 bg-background p-6"><Text className="text-muted-foreground">{t("Ce choix n'existe plus.")}</Text></View>;
  }
  const rank = stepsAt(e.steps, char.niveau);
  // Skills already at this rank when the feat is gained gain nothing from it (e.g. Skill Training on a trained skill).
  const { [key]: _, ...otherChoices } = char.build.choices;
  const at = s.at;
  const before = skillRanks({ ...char.build, choices: otherChoices }, o, at, gameData.effects);
  const useless = (k: string) => k.startsWith('skill:') && (before[k.slice(6)] ?? 0) >= stepsAt(e.steps, at);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10" keyboardShouldPersistTaps="handled">
        <ModalHeader kicker={featName || t('Don')} title={t(e.type === 'lore' ? 'Connaissance' : 'Choix')}>
          <Text className="mt-2 text-sm text-muted-foreground">
            {t(e.type === 'lore' ? 'Nomme le domaine de cette Connaissance.' : 'Choisis ce que ce don améliore.')} {t('Rang actuel : {rank}.', { rank: t(rankToMastery(rank)) })}
          </Text>
        </ModalHeader>
        <Card>
          {e.type === 'lore' ? (
            <Input value={lore} onChangeText={s => { setLore(s); set(s.trim()); }}
              placeholder={t('ex. Démons')} maxLength={40} returnKeyType="done" accessibilityLabel={t('Nom de la connaissance')} />
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {e.options.map(k => (
                <Chip key={k} label={targetLabel(k)} selected={current === k} disabled={current !== k && useless(k)}
                  onPress={() => set(current === k ? undefined : k)} />
              ))}
            </View>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}
