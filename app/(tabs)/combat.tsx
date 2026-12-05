import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Plus, Settings2, Swords } from 'lucide-react-native';
import { RollToast } from '../../components/RollToast';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Segmented } from '../../components/ui/segmented';
import { Trait } from '../../components/ui/badge';
import { Text } from '../../components/ui/text';
import { useCharacters } from '../../hooks/useCharacters';
import { useSheet } from '../../hooks/useSheet';
import { newWeapon, Weapon } from '../../types/character';
import { checkModifier, conditionPenalty, damageText, formatMod, mapPenalty, rollDice, rollDie, weaponDamage } from '../../utils/rules';
import { useColors } from '../../constants/theme';
import { t, useT } from '../../lib/i18n';

export default function CombatScreen() {
  const { update, roll, lastRoll } = useCharacters();
  const colors = useColors();
  const t = useT();
  const char = useSheet(); // builder-derived ability scores when built
  const attackOptions = [
    { value: 1, label: t('1re attaque') },
    { value: 2, label: t('2e') },
    { value: 3, label: t('3e+') },
  ] as const;
  const [attackNo, setAttackNo] = useState<1 | 2 | 3>(1);

  const addWeapon = () => {
    const w = newWeapon();
    update(c => ({ ...c, weapons: [...c.weapons, w] }));
    router.push({ pathname: '/weapon/[id]', params: { id: w.id } });
  };

  return (
    <Screen kicker={char.name} title={t('Combat')} overlay={<RollToast entry={lastRoll} />}>
      <Card>
        <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Attaque du tour')}</Text>
        <Segmented options={attackOptions} value={attackNo} onChange={setAttackNo} label={t('Attaque du tour')} />
        <Text className="mt-2 text-xs text-muted-foreground">
          {t("Pénalité d'attaques multiples : −5 / −10, ou −4 / −8 avec une arme agile.")}
        </Text>
      </Card>

      {char.weapons.length === 0 && (
        <Card className="items-center py-8">
          <Swords size={28} color={colors.faint} />
          <Text className="mt-2 font-serif-bold text-lg">{t('Aucune arme')}</Text>
          <Text className="mt-1 text-center text-sm text-muted-foreground">
            {t('Ajoute une arme pour lancer ses attaques et ses dégâts.')}
          </Text>
        </Card>
      )}

      {char.weapons.map(w => (
        <WeaponCard key={w.id} weapon={w} attackNo={attackNo} niveau={char.niveau} str={char.stats.FOR}
          atkStat={char.stats[w.stat] + conditionPenalty(char.play.conditions, w.stat, 'attack')} roll={roll} />
      ))}

      <Button variant="outline" onPress={addWeapon}>
        <Plus size={18} color={colors.ink} />
        <Text>{t('Ajouter une arme')}</Text>
      </Button>
    </Screen>
  );
}

type RollFn = ReturnType<typeof useCharacters>['roll'];

const traitLabels = (w: Weapon) => [
  w.agile && t('agile'),
  w.twoHand && t('deux mains d{n}', { n: w.twoHand }),
  w.deadly && t('mortelle d{n}', { n: w.deadly }),
  w.fatal && t('fatale d{n}', { n: w.fatal }),
  w.forceful && t('énergique'),
  w.backstabber && t('traîtresse'),
].filter((s): s is string => !!s);

function WeaponCard({ weapon: w, attackNo, niveau, str, atkStat, roll }: {
  weapon: Weapon; attackNo: 1 | 2 | 3; niveau: number; str: number; atkStat: number; roll: RollFn;
}) {
  const colors = useColors();
  useT();
  const [twoHanded, setTwoHanded] = useState(false);
  const [offGuard, setOffGuard] = useState(false);
  const name = w.name.trim() || t('Arme sans nom');
  const penalty = mapPenalty(attackNo, w.agile);
  const attack = checkModifier(atkStat, w.mastery, niveau, w.bonusEquip) + penalty;
  const ctx = { attackNo, twoHanded, offGuard };
  const dmgFormula = damageText(weaponDamage(w, str, ctx));
  const critDmg = weaponDamage(w, str, { ...ctx, crit: true });
  const critExtra = critDmg.extra.map(e => ` + ${e.count}d${e.die}`).join('');

  const rollDamage = (crit: boolean) => {
    const d = crit ? critDmg : weaponDamage(w, str, ctx);
    const extra = d.extra.flatMap(e => rollDice(e.count, e.die));
    roll(`${name} · ${t(crit ? 'critique' : 'dégâts')} ${t(w.damageType)}`, rollDice(d.count, d.die), d.modifier,
      { kind: 'damage', doubled: crit, extra });
  };

  return (
    <Card>
      <View className="mb-1 flex-row items-start justify-between border-b-2 border-primary pb-1">
        <View className="flex-1 pr-2">
          <Text className="font-serif-bold text-xl" numberOfLines={1}>{name}</Text>
        </View>
        <Pressable
          onPress={() => router.push({ pathname: '/weapon/[id]', params: { id: w.id } })}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('Configurer {name}', { name })}
          className="h-8 w-8 items-center justify-center rounded-md active:bg-secondary"
        >
          <Settings2 size={18} color={colors.muted} />
        </Pressable>
      </View>
      <View className="mb-3 flex-row flex-wrap items-center gap-1.5">
        {traitLabels(w).map(s => <Trait key={s} label={s} />)}
        <Text className="text-sm text-muted-foreground">
          {t(w.stat)} · {t(w.mastery)} · {dmgFormula} {t(w.damageType)}
        </Text>
      </View>

      {w.twoHand > 0 && (
        <Segmented className="mb-2" label={t("Prise de l'arme")} value={twoHanded ? 1 : 0} onChange={v => setTwoHanded(v === 1)}
          options={[{ value: 0, label: t('1 main · d{n}', { n: w.die }) }, { value: 1, label: t('2 mains · d{n}', { n: w.twoHand }) }]} />
      )}
      {w.backstabber && (
        <Segmented className="mb-2" label={t('Cible')} value={offGuard ? 1 : 0} onChange={v => setOffGuard(v === 1)}
          options={[{ value: 0, label: t('Cible normale') }, { value: 1, label: t('Prise au dépourvu') }]} />
      )}

      <View className="flex-row gap-2">
        <Button className="flex-1" onPress={() => roll(`${name} · ${attackNo > 1 ? t('{n}e attaque', { n: attackNo }) : t('attaque')}`, [{ sides: 20, value: rollDie(20) }], attack)}
          accessibilityLabel={t('Attaque {name}, {mod}', { name, mod: formatMod(attack) })}>
          <Text>{t('Attaque {mod}', { mod: formatMod(attack) })}</Text>
        </Button>
      </View>
      <View className="mt-2 flex-row gap-2">
        <Button variant="outline" className="flex-1" onPress={() => rollDamage(false)} accessibilityLabel={t('Dégâts {f}', { f: dmgFormula })}>
          <Text>{t('Dégâts {f}', { f: dmgFormula })}</Text>
        </Button>
        <Button variant="outline" className="flex-1" onPress={() => rollDamage(true)}
          accessibilityLabel={t('Dégâts critiques {f} fois 2{extra}', { f: damageText(critDmg), extra: critExtra })}>
          <Text>{t('Critique ×2{extra}', { extra: critExtra })}</Text>
        </Button>
      </View>
    </Card>
  );
}
