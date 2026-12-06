import React, { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { ModalHeader } from '../../components/ModalHeader';
import { Description } from '../../components/Description';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins } from '../../hooks/useSheet';
import { classChoiceKey, dropSlot } from '../../utils/build';
import { cn } from '../../lib/utils';
import { useColors } from '../../constants/theme';
import { getLang, nameOf, useT } from '../../lib/i18n';

// A class choice: rogue racket, bard muse, cleric doctrine…
export default function OptionScreen() {
  const insets = useSafeAreaInsets();
  const { key } = useLocalSearchParams<{ key: string }>();
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const colors = useColors();
  const t = useT();
  const [open, setOpen] = useState<string | null>(null);
  const choice = o.cls?.choices.find(c => classChoiceKey(c) === key);
  if (!choice) return <View className="flex-1 bg-background p-6"><Text className="text-muted-foreground">{t("Ce choix n'existe plus.")}</Text></View>;
  const selected = char.build.choices[key];

  const choose = (id: string) => {
    update(c => {
      const build = dropSlot(c.build, key);
      return { ...c, build: { ...build, choices: { ...build.choices, [key]: id } } };
    });
    router.back();
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[520px] self-center px-3 pt-3">
        <ModalHeader kicker={t('{cls} · niveau {n}', { cls: o.cls ? nameOf(o.cls) : '', n: choice.level })} title={nameOf(choice as { name: string })} />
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
                  <Text className={cn('font-serif-bold text-lg', on && 'text-primary')}>{nameOf(e)}</Text>
                  {getLang() === 'fr' && e.nameEn !== e.name && <Text className="text-xs text-muted-foreground">{e.nameEn}</Text>}
                </View>
                {on && <Check size={20} color={colors.accent} />}
              </Pressable>
              {isOpen && (
                <View className="border-t border-border px-4 pb-4 pt-3">
                  <Description item={e} className="mb-3" />
                  <Button disabled={on} onPress={() => choose(e.id)}><Text>{on ? t('Déjà choisi') : t('Choisir {name}', { name: nameOf(e) })}</Text></Button>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
