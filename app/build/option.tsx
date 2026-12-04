import React, { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { ModalHeader } from '../../components/ModalHeader';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins } from '../../hooks/useSheet';
import { classChoiceKey } from '../../utils/build';
import { cn } from '../../lib/utils';
import { colors } from '../../constants/theme';

// A class choice: rogue racket, bard muse, cleric doctrine…
export default function OptionScreen() {
  const insets = useSafeAreaInsets();
  const { key } = useLocalSearchParams<{ key: string }>();
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const [open, setOpen] = useState<string | null>(null);
  const choice = o.cls?.choices.find(c => classChoiceKey(c) === key);
  if (!choice) return <View className="flex-1 bg-background p-6"><Text className="text-muted-foreground">Ce choix n'existe plus.</Text></View>;
  const selected = char.build.choices[key];

  const choose = (id: string) => {
    update(c => {
      // Choices made for the previous option (and bonus feats it granted) no longer apply.
      const gone = (k: string) => k.startsWith(`${key}#`) || k.endsWith(`-${key}`) || k.includes(`-${key}#`);
      const choices = Object.fromEntries(Object.entries(c.build.choices).filter(([k]) => !gone(k)));
      const feats = Object.fromEntries(Object.entries(c.build.feats).filter(([k]) => !gone(k)));
      return { ...c, build: { ...c.build, feats, choices: { ...choices, [key]: id } } };
    });
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker={`${o.cls?.name} · niveau ${choice.level}`} title={choice.name} />
      </View>
      <FlatList
        data={choice.options}
        keyExtractor={e => e.id}
        contentContainerClassName="w-full max-w-[520px] self-center px-3 pb-10"
        renderItem={({ item: e }) => {
          const isOpen = open === e.id;
          const on = selected === e.id;
          return (
            <View className={cn('mb-2 rounded-lg border bg-card', on ? 'border-accent' : 'border-border')}>
              <Pressable onPress={() => setOpen(isOpen ? null : e.id)} accessibilityRole="button"
                accessibilityState={{ expanded: isOpen, selected: on }} className="flex-row items-center px-4 py-3 active:bg-secondary">
                <View className="flex-1">
                  <Text className={cn('font-serif-bold text-lg', on && 'text-primary')}>{e.name}</Text>
                  {e.nameEn !== e.name && <Text className="text-xs text-muted-foreground">{e.nameEn}</Text>}
                </View>
                {on && <Check size={20} color={colors.accent} />}
              </Pressable>
              {isOpen && (
                <View className="border-t border-border px-4 pb-4 pt-3">
                  <Text className="mb-3 text-sm leading-5">{e.description || 'Pas de description.'}</Text>
                  <Button disabled={on} onPress={() => choose(e.id)}><Text>{on ? 'Déjà choisi' : `Choisir ${e.name}`}</Text></Button>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
