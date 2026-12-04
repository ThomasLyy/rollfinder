import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { StatsSection } from '../../components/StatsSection';
import { CheckHeader, CheckRow } from '../../components/CheckRow';
import { RollHistorySection } from '../../components/RollHistorySection';
import { RollToast } from '../../components/RollToast';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { usePersistentState } from '../../hooks/usePersistentState';
import { HISTORY_SIZE } from '../../hooks/useDiceRoller';
import { Attack, Character, newCharacter, Proficiency, savesList, skillList, untrained } from '../../types/character';
import { RollEntry } from '../../types/dice';
import { checkModifier, formatMod, makeRollEntry, mapPenalty, rollDie } from '../../utils/rules';
import { cn } from '../../lib/utils';
import { colors } from '../../constants/theme';

export default function CharacterScreen() {
  const [char, setChar] = usePersistentState<Character>(
    'rollfinder:character', newCharacter, saved => ({ ...newCharacter(), ...saved }),
  );
  const [history, setHistory] = usePersistentState<RollEntry[]>('rollfinder:character-history', () => []);
  const [lastRoll, setLastRoll] = useState<RollEntry | null>(null);
  const [attackNo, setAttackNo] = useState<1 | 2 | 3>(1);
  const [agile, setAgile] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const { niveau, stats } = char;
  const mod = (stat: number, p: Proficiency) => checkModifier(stat, p.mastery, niveau, p.bonusEquip);

  const roll = (label: string, modifier: number) => {
    const entry = makeRollEntry([{ sides: 20, value: rollDie(20) }], modifier, label);
    setLastRoll(entry);
    setHistory(h => [entry, ...h].slice(0, HISTORY_SIZE));
  };

  const update = (patch: Partial<Character>) => setChar(c => ({ ...c, ...patch }));
  const patchIn = (field: 'saves' | 'skills', key: string, change: Partial<Proficiency>) =>
    setChar(c => ({ ...c, [field]: { ...c[field], [key]: { ...untrained, ...c[field][key], ...change } } }));
  const patchAttack = (i: number, change: Partial<Attack>) =>
    setChar(c => ({ ...c, attacks: c.attacks.map((a, j) => (j === i ? { ...a, ...change } : a)) }));

  const handleReset = () => {
    clearTimeout(resetTimer.current);
    if (!confirmReset) {
      setConfirmReset(true);
      resetTimer.current = setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    setChar(newCharacter());
    setHistory([]);
    setLastRoll(null);
  };

  const penalty = mapPenalty(attackNo, agile);

  return (
    <Screen kicker={`Niveau ${niveau}`} title="Personnage" overlay={<RollToast entry={lastRoll} />}>
      <Card>
        <CardHeader title="Caractéristiques" />
        <StatsSection
          niveau={niveau}
          onNiveauChange={n => update({ niveau: n })}
          stats={stats}
          onStatChange={(k, v) => update({ stats: { ...stats, [k]: v } })}
        />
      </Card>

      <Card>
        <CardHeader title="Défenses & sens" />
        <CheckHeader />
        <CheckRow
          first
          title="Perception"
          subtitle={`SAG ${formatMod(stats.SAG)}`}
          value={char.perception}
          modifier={mod(stats.SAG, char.perception)}
          onChange={c => update({ perception: { ...char.perception, ...c } })}
          onRoll={() => roll("Perception", mod(stats.SAG, char.perception))}
          rollLabel="Perception"
        />
        {savesList.map(({ key, label, carac }) => {
          const p = char.saves[key] ?? untrained;
          const m = mod(stats[carac], p);
          return (
            <CheckRow key={key} title={label} subtitle={`${carac} ${formatMod(stats[carac])}`} value={p} modifier={m}
              onChange={c => patchIn('saves', key, c)} onRoll={() => roll(label, m)} rollLabel={label} />
          );
        })}
      </Card>

      <Card>
        <CardHeader title="Attaques" />
        <View className="mb-3 flex-row items-center gap-2">
          <View className="flex-row rounded-md bg-secondary p-0.5" accessibilityRole="radiogroup" accessibilityLabel="Attaque du tour">
            {([1, 2, 3] as const).map(n => (
              <Pressable key={n} onPress={() => setAttackNo(n)} accessibilityRole="radio"
                accessibilityState={{ selected: attackNo === n }}
                className={cn('h-8 justify-center rounded px-3', attackNo === n && 'bg-trait')}>
                <Text className={cn('text-sm font-semibold', attackNo === n ? 'text-primary-foreground' : 'text-muted-foreground')}>
                  {n === 1 ? '1re' : `${n}e`}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => setAgile(a => !a)} accessibilityRole="checkbox" accessibilityState={{ checked: agile }}
            className={cn('h-9 justify-center rounded-md border px-3', agile ? 'border-accent bg-trait' : 'border-transparent bg-secondary')}>
            <Text className={cn('text-xs font-bold uppercase tracking-wider', agile ? 'text-primary-foreground' : 'text-muted-foreground')}>Agile</Text>
          </Pressable>
          <Text className="ml-auto font-serif-bold text-base tabular-nums text-primary">{penalty ? formatMod(penalty) : '—'}</Text>
        </View>
        <CheckHeader />
        {char.attacks.map((atk, i) => {
          const name = atk.name.trim() || `Attaque ${i + 1}`;
          const m = mod(stats[atk.stat], atk) + penalty;
          return (
            <CheckRow
              key={i}
              first={i === 0}
              title={
                <TextInput value={atk.name} onChangeText={t => patchAttack(i, { name: t })} placeholder={`Attaque ${i + 1}`}
                  placeholderTextColor={colors.faint} maxLength={40} accessibilityLabel={`Nom de l'attaque ${i + 1}`}
                  className="py-0.5 text-base font-semibold text-foreground" />
              }
              subtitle={
                <Pressable onPress={() => patchAttack(i, { stat: atk.stat === 'FOR' ? 'DEX' : 'FOR' })} hitSlop={8}
                  accessibilityRole="button" accessibilityLabel={`Caractéristique : ${atk.stat}. Appuyer pour changer.`}>
                  <Text className="text-xs font-semibold text-primary">{atk.stat} {formatMod(stats[atk.stat])} ⇄</Text>
                </Pressable>
              }
              value={atk}
              modifier={m}
              onChange={c => patchAttack(i, c)}
              onRoll={() => roll(attackNo > 1 ? `${name} (${attackNo}e, ${formatMod(penalty)})` : name, m)}
              rollLabel={name}
            />
          );
        })}
      </Card>

      <Card>
        <CardHeader title="Compétences" />
        <CheckHeader />
        {skillList.map(({ key, label, carac }, i) => {
          const p = char.skills[key] ?? untrained;
          const m = mod(stats[carac], p);
          return (
            <CheckRow key={key} first={i === 0} title={label} subtitle={`${carac} ${formatMod(stats[carac])}`} value={p}
              modifier={m} onChange={c => patchIn('skills', key, c)} onRoll={() => roll(label, m)} rollLabel={label} />
          );
        })}
      </Card>

      <RollHistorySection history={history} onClear={() => setHistory([])} />

      <Button variant="destructive" onPress={handleReset} accessibilityHint="Efface la fiche et l'historique. Demande une confirmation.">
        <Text>{confirmReset ? "Appuie encore pour tout effacer" : "Réinitialiser la fiche"}</Text>
      </Button>
    </Screen>
  );
}
