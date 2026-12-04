import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../../components/ModalHeader';
import { Card } from '../../components/ui/card';
import { Chip } from '../../components/ui/chip';
import { Input } from '../../components/ui/input';
import { Text } from '../../components/ui/text';
import { gameData, getFeats } from '../../data';
import { useCharacters } from '../../hooks/useCharacters';
import { skillList } from '../../types/character';
import { choiceKey, parseSlot, rankToMastery, stepsAt } from '../../utils/build';

const label = (t: string) =>
  t.startsWith('skill:') ? skillList.find(s => `skill:${s.key}` === t)?.label ?? t
    : ({ perception: 'Perception', fortitude: 'Vigueur', reflex: 'Réflexes', will: 'Volonté' } as Record<string, string>)[t] ?? t;

// A choice a feat asks for: which skill or save it improves, or the name of a Lore skill.
export default function ChoiceScreen() {
  const insets = useSafeAreaInsets();
  const { slot, effect } = useLocalSearchParams<{ slot: string; effect: string }>();
  const { active: char, update } = useCharacters();
  const key = choiceKey(slot, Number(effect));
  const e = gameData.effects[char.build.feats[slot]]?.[Number(effect)];
  const feat = getFeats().find(f => f.id === char.build.feats[slot]);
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
  const rank = rankToMastery(stepsAt(e.steps, Math.max(char.niveau, parseSlot(slot).at)));

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10" keyboardShouldPersistTaps="handled">
        <ModalHeader kicker={feat?.name ?? 'Don'} title={e.type === 'lore' ? 'Connaissance' : 'Choix'}>
          <Text className="mt-2 text-sm text-muted-foreground">
            {e.type === 'lore' ? 'Nomme le domaine de cette Connaissance.' : 'Choisis ce que ce don améliore.'} Rang actuel : {rank}.
          </Text>
        </ModalHeader>
        <Card>
          {e.type === 'lore' ? (
            <Input value={lore} onChangeText={t => { setLore(t); set(t.trim()); }}
              placeholder="ex. Démons" maxLength={40} returnKeyType="done" accessibilityLabel="Nom de la connaissance" />
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {e.options.map(t => (
                <Chip key={t} label={label(t)} selected={current === t} onPress={() => set(current === t ? undefined : t)} />
              ))}
            </View>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}
