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
import { choiceKey, parseSlot, rankToMastery, skillRanks, stepsAt, targetLabel } from '../../utils/build';

// A choice a feat asks for: which skill or save it improves, or the name of a Lore skill.
export default function ChoiceScreen() {
  const insets = useSafeAreaInsets();
  const { slot, effect } = useLocalSearchParams<{ slot: string; effect: string }>();
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const key = choiceKey(slot, Number(effect));
  const e = gameData.effects[char.build.feats[slot]]?.[Number(effect)];
  const feat = useFeats()?.find(f => f.id === char.build.feats[slot]);
  const current = char.build.choices[key];
  const [lore, setLore] = useState(current ?? '');

  const set = (value?: string) =>
    update(c => {
      const choices = { ...c.build.choices };
      if (value) choices[key] = value; else delete choices[key];
      return { ...c, build: { ...c.build, choices } };
    });

  if (!e || (e.type !== 'rankChoice' && e.type !== 'lore')) {
    return <View className="flex-1 bg-background p-6"><Text className="text-muted-foreground">Ce choix n'existe plus.</Text></View>;
  }
  const rank = stepsAt(e.steps, char.niveau);
  // Skills already at this rank when the feat is gained gain nothing from it (e.g. Skill Training on a trained skill).
  const { [key]: _, ...otherChoices } = char.build.choices;
  const at = parseSlot(slot).at;
  const before = skillRanks({ ...char.build, choices: otherChoices }, o, at, gameData.effects);
  const useless = (t: string) => t.startsWith('skill:') && (before[t.slice(6)] ?? 0) >= stepsAt(e.steps, at);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10" keyboardShouldPersistTaps="handled">
        <ModalHeader kicker={feat?.name ?? 'Don'} title={e.type === 'lore' ? 'Connaissance' : 'Choix'}>
          <Text className="mt-2 text-sm text-muted-foreground">
            {e.type === 'lore' ? 'Nomme le domaine de cette Connaissance.' : 'Choisis ce que ce don améliore.'} Rang actuel : {rankToMastery(rank)}.
          </Text>
        </ModalHeader>
        <Card>
          {e.type === 'lore' ? (
            <Input value={lore} onChangeText={t => { setLore(t); set(t.trim()); }}
              placeholder="ex. Démons" maxLength={40} returnKeyType="done" accessibilityLabel="Nom de la connaissance" />
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {e.options.map(t => (
                <Chip key={t} label={targetLabel(t)} selected={current === t} disabled={current !== t && useless(t)}
                  onPress={() => set(current === t ? undefined : t)} />
              ))}
            </View>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}
