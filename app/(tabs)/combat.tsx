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
import { newWeapon, Weapon } from '../../types/character';
import { checkModifier, damageStatMod, formatMod, mapPenalty, rollDie } from '../../utils/rules';
import { colors } from '../../constants/theme';

const attackOptions = [
  { value: 1, label: '1re attaque' },
  { value: 2, label: '2e' },
  { value: 3, label: '3e+' },
] as const;

export default function CombatScreen() {
  const { active: char, update, roll, lastRoll } = useCharacters();
  const [attackNo, setAttackNo] = useState<1 | 2 | 3>(1);

  const addWeapon = () => {
    const w = newWeapon();
    update(c => ({ ...c, weapons: [...c.weapons, w] }));
    router.push({ pathname: '/weapon/[id]', params: { id: w.id } });
  };

  return (
    <Screen kicker={char.name} title="Combat" overlay={<RollToast entry={lastRoll} />}>
      <Card>
        <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Attaque du tour</Text>
        <Segmented options={attackOptions} value={attackNo} onChange={setAttackNo} label="Attaque du tour" />
        <Text className="mt-2 text-xs text-muted-foreground">
          Pénalité d'attaques multiples : −5 / −10, ou −4 / −8 avec une arme agile.
        </Text>
      </Card>

      {char.weapons.length === 0 && (
        <Card className="items-center py-8">
          <Swords size={28} color={colors.faint} />
          <Text className="mt-2 font-serif-bold text-lg">Aucune arme</Text>
          <Text className="mt-1 text-center text-sm text-muted-foreground">
            Ajoute une arme pour lancer ses attaques et ses dégâts.
          </Text>
        </Card>
      )}

      {char.weapons.map(w => (
        <WeaponCard key={w.id} weapon={w} attackNo={attackNo} niveau={char.niveau} str={char.stats.FOR}
          atkStat={char.stats[w.stat]} roll={roll} />
      ))}

      <Button variant="outline" onPress={addWeapon}>
        <Plus size={18} color={colors.ink} />
        <Text>Ajouter une arme</Text>
      </Button>
    </Screen>
  );
}

type RollFn = ReturnType<typeof useCharacters>['roll'];

function WeaponCard({ weapon: w, attackNo, niveau, str, atkStat, roll }: {
  weapon: Weapon; attackNo: 1 | 2 | 3; niveau: number; str: number; atkStat: number; roll: RollFn;
}) {
  const name = w.name.trim() || 'Arme sans nom';
  const penalty = mapPenalty(attackNo, w.agile);
  const attack = checkModifier(atkStat, w.mastery, niveau, w.bonusEquip) + penalty;
  const dmgMod = damageStatMod(w.damageStat, str) + w.damageBonus;
  const dmgFormula = `${w.diceCount}d${w.die}${dmgMod ? ` ${formatMod(dmgMod)}` : ''}`;

  const rollDamage = (crit: boolean) => {
    const dice = Array.from({ length: w.diceCount }, () => ({ sides: w.die, value: rollDie(w.die) }));
    roll(`${name} · ${crit ? 'critique' : 'dégâts'} ${w.damageType}`, dice, dmgMod, { kind: 'damage', doubled: crit });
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
          accessibilityLabel={`Configurer ${name}`}
          className="h-8 w-8 items-center justify-center rounded-md active:bg-secondary"
        >
          <Settings2 size={18} color={colors.muted} />
        </Pressable>
      </View>
      <View className="mb-3 flex-row flex-wrap items-center gap-1.5">
        {w.agile && <Trait label="agile" />}
        <Text className="text-sm text-muted-foreground">
          {w.stat} · {w.mastery} · {dmgFormula} {w.damageType}
        </Text>
      </View>

      <View className="flex-row gap-2">
        <Button className="flex-1" onPress={() => roll(attackNo > 1 ? `${name} · ${attackNo}e attaque` : `${name} · attaque`, [{ sides: 20, value: rollDie(20) }], attack)}
          accessibilityLabel={`Attaque ${name}, ${formatMod(attack)}`}>
          <Text>Attaque {formatMod(attack)}</Text>
        </Button>
      </View>
      <View className="mt-2 flex-row gap-2">
        <Button variant="outline" className="flex-1" onPress={() => rollDamage(false)} accessibilityLabel={`Dégâts ${dmgFormula}`}>
          <Text>Dégâts {dmgFormula}</Text>
        </Button>
        <Button variant="outline" className="flex-1" onPress={() => rollDamage(true)} accessibilityLabel={`Dégâts critiques ${dmgFormula} fois 2`}>
          <Text>Critique ×2</Text>
        </Button>
      </View>
    </Card>
  );
}
