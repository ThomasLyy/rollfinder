import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { OriginKind, originTitles } from '../data';
import { useOrigins, useSheet } from '../hooks/useSheet';
import { skillList } from '../types/character';
import { cn } from '../lib/utils';
import { useColors } from '../constants/theme';
import { Card, CardHeader } from './ui/card';
import { Text } from './ui/text';
import { nameOf, t, useT } from '../lib/i18n';

const skillLabel = (key: string) => t(skillList.find(s => s.key === key)?.label ?? key);

export function OriginsCard() {
  const { ancestry, heritage, background, cls } = useOrigins();
  const sheet = useSheet();
  const colors = useColors();
  useT();

  const rows: { kind: OriginKind; name?: string; detail?: string; disabled?: boolean }[] = [
    { kind: 'ancestry', name: ancestry && nameOf(ancestry), detail: ancestry && t('PV {hp} · vitesse {speed} pieds', { hp: ancestry.hp, speed: ancestry.speed }) },
    { kind: 'heritage', name: heritage && nameOf(heritage), disabled: !ancestry },
    { kind: 'background', name: background && nameOf(background),
      detail: background && [...background.skills.map(skillLabel), ...background.lores].join(', ') },
    { kind: 'class', name: cls && nameOf(cls), detail: cls && t('PV {hp} + CON par niveau · carac. clé {keys}', { hp: cls.hp, keys: cls.keyAbility.map(k => t(k)).join(t(' ou ')) }) },
  ];

  return (
    <Card>
      <CardHeader
        title={t('Origines')}
        right={sheet.maxHp !== undefined ? (
          <Text className="font-serif-bold text-lg text-primary" accessibilityLabel={t('Points de vie maximum {n}', { n: sheet.maxHp })}>
            {t('PV {n}', { n: sheet.maxHp })}
          </Text>
        ) : undefined}
      />
      {rows.map((r, i) => (
        <Pressable
          key={r.kind}
          disabled={r.disabled}
          onPress={() => router.push({ pathname: '/origin/[kind]', params: { kind: r.kind } })}
          accessibilityRole="button"
          accessibilityLabel={`${t(originTitles[r.kind])} : ${r.name ?? t('à choisir')}`}
          className={cn('flex-row items-center py-2.5 active:bg-secondary', i > 0 && 'border-t border-border', r.disabled && 'opacity-50')}
        >
          <Text className="w-28 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t(originTitles[r.kind])}</Text>
          <View className="flex-1">
            <Text className={cn('font-semibold', !r.name && 'text-muted-foreground')} numberOfLines={1}>
              {r.name ?? t(r.disabled ? "Choisis d'abord l'ascendance" : 'Choisir…')}
            </Text>
            {r.detail && <Text className="text-xs text-muted-foreground" numberOfLines={2}>{r.detail}</Text>}
          </View>
          <ChevronRight size={18} color={colors.faint} />
        </Pressable>
      ))}
    </Card>
  );
}
