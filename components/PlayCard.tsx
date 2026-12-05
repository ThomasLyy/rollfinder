import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, CardHeader } from './ui/card';
import { Button } from './ui/button';
import { Chip } from './ui/chip';
import { Input } from './ui/input';
import { Stepper } from './ui/stepper';
import { Text } from './ui/text';
import { useCharacters } from '../hooks/useCharacters';
import { useSheet } from '../hooks/useSheet';
import { PlayState, Shield } from '../types/character';
import { applyHp, CONDITIONS } from '../utils/rules';
import { cn } from '../lib/utils';
import { useT } from '../lib/i18n';

// Hit points, conditions and shield: what changes during a fight.
export function PlayCard() {
  const { update } = useCharacters();
  const char = useSheet();
  const t = useT();
  const { play, shield } = char;
  const [amount, setAmount] = useState('');
  const maxHp = char.maxHp ?? play.maxHp - char.niveau * (play.conditions.drained ?? 0);
  const hp = Math.max(0, maxHp - play.damage);

  const setPlay = (fn: (p: PlayState) => PlayState) => update(c => ({ ...c, play: fn(c.play) }));
  const setShield = (s: Shield | null) => update(c => ({ ...c, shield: s }));
  const n = Math.abs(parseInt(amount, 10)) || 0;
  const hit = (sign: 1 | -1) => { if (n) setPlay(p => applyHp(p, maxHp, sign * n)); setAmount(''); };
  const setCondition = (key: string, v: number) =>
    setPlay(p => {
      const conditions = { ...p.conditions };
      if (v > 0) conditions[key] = v; else delete conditions[key];
      return { ...p, conditions };
    });

  return (
    <Card>
      <CardHeader
        title={t('Points de vie')}
        right={<Text className={cn('font-serif-xbold text-2xl tabular-nums', hp <= maxHp / 4 ? 'text-destructive' : 'text-primary')}>
          {hp} / {maxHp}{play.temp ? ` +${play.temp}` : ''}
        </Text>}
      />
      <View className="flex-row items-center gap-2">
        <Input className="flex-1" value={amount} onChangeText={setAmount} keyboardType="number-pad" placeholder={t('Montant')}
          maxLength={4} accessibilityLabel={t('Montant de dégâts ou de soins')} />
        <Button variant="outline" onPress={() => hit(1)} disabled={!n}><Text>{t('Dégâts')}</Text></Button>
        <Button variant="outline" onPress={() => hit(-1)} disabled={!n}><Text>{t('Soins')}</Text></Button>
      </View>
      <View className="mt-3 flex-row items-center justify-between">
        <Text className="font-semibold">{t('PV temporaires')}</Text>
        <Stepper size="sm" value={play.temp} min={0} label={t('PV temporaires')} onChange={v => setPlay(p => ({ ...p, temp: v }))} />
      </View>
      {!char.built && (
        <View className="mt-2 flex-row items-center justify-between">
          <Text className="font-semibold">{t('PV maximum')}</Text>
          <Stepper size="sm" value={play.maxHp} min={1} label={t('PV maximum')} onChange={v => setPlay(p => ({ ...p, maxHp: v }))} />
        </View>
      )}

      <Text className="mb-2 mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('États')}</Text>
      <View className="flex-row flex-wrap gap-2">
        {CONDITIONS.map(({ key, label: fr }) => { const label = t(fr); return (
          <Chip key={key} label={play.conditions[key] ? `${label}${CONDITIONS.find(c => c.key === key)!.valued ? ` ${play.conditions[key]}` : ''}` : label}
            selected={!!play.conditions[key]} onPress={() => setCondition(key, play.conditions[key] ? 0 : 1)} />
        ); })}
      </View>
      {CONDITIONS.filter(c => c.valued && play.conditions[c.key]).map(c => (
        <View key={c.key} className="mt-2 flex-row items-center justify-between">
          <Text className="text-sm">{t(c.label)}</Text>
          <Stepper size="sm" value={play.conditions[c.key]} min={0} max={c.key === 'dying' ? 4 : 9} label={t('Valeur de {name}', { name: t(c.label) })}
            onChange={v => setCondition(c.key, v)} />
        </View>
      ))}

      <Text className="mb-2 mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Bouclier')}</Text>
      {!shield ? (
        <Button variant="outline" onPress={() => router.push({ pathname: '/equipment', params: { kind: 'shield' } })}><Text>{t('Ajouter un bouclier')}</Text></Button>
      ) : (
        <View className="gap-2">
          {shield.name && <Text className="font-semibold">{shield.name}</Text>}
          {([['bonus', 'Bonus à la CA'], ['hardness', 'Solidité'], ['maxHp', 'PV maximum']] as const).map(([k, label]) => (
            <View key={k} className="flex-row items-center justify-between">
              <Text className="text-sm">{t(label)}</Text>
              <Stepper size="sm" value={shield[k]} min={k === 'maxHp' ? 1 : 0} label={t(label)} onChange={v => setShield({ ...shield, [k]: v })} />
            </View>
          ))}
          <View className="flex-row items-center justify-between">
            <Text className="text-sm">
              {t('PV {n}', { n: shield.maxHp - shield.damage })}
              {shield.maxHp - shield.damage <= Math.floor(shield.maxHp / 2) ? t(' · brisé') : ''}
            </Text>
            <Stepper size="sm" value={shield.maxHp - shield.damage} min={0} max={shield.maxHp} label={t('PV du bouclier')}
              onChange={v => setShield({ ...shield, damage: shield.maxHp - v })} />
          </View>
          <Button variant="ghost" size="sm" onPress={() => setShield(null)}><Text>{t('Retirer le bouclier')}</Text></Button>
        </View>
      )}
    </Card>
  );
}
