import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatsSection } from '../../components/StatsSection';
import { CheckHeader, CheckRow } from '../../components/CheckRow';
import { RollHistorySection } from '../../components/RollHistorySection';
import { RollToast } from '../../components/RollToast';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { usePersistentState } from '../../hooks/usePersistentState';
import { HISTORY_SIZE } from '../../hooks/useDiceRoller';
import { Attack, Character, newCharacter, Proficiency, savesList, skillList, untrained } from '../../types/character';
import { RollEntry } from '../../types/dice';
import { checkModifier, formatMod, makeRollEntry, mapPenalty, rollDie } from '../../utils/rules';
import { colors, CONTENT_MAX, radius } from '../../constants/theme';

export default function CharacterScreen() {
  const insets = useSafeAreaInsets();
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
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.title} accessibilityRole="header">Personnage</Text>

        <Card title="Caractéristiques">
          <StatsSection
            niveau={niveau}
            onNiveauChange={n => update({ niveau: n })}
            stats={stats}
            onStatChange={(k, v) => update({ stats: { ...stats, [k]: v } })}
          />
        </Card>

        <Card title="Perception & sauvegardes">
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
              <CheckRow
                key={key}
                title={label}
                subtitle={`${carac} ${formatMod(stats[carac])}`}
                value={p}
                modifier={m}
                onChange={c => patchIn('saves', key, c)}
                onRoll={() => roll(label, m)}
                rollLabel={label}
              />
            );
          })}
        </Card>

        <Card title="Attaques">
          <View style={styles.mapRow}>
            <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel="Attaque du tour">
              {([1, 2, 3] as const).map(n => (
                <Pressable
                  key={n}
                  onPress={() => setAttackNo(n)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: attackNo === n }}
                  style={[styles.segItem, attackNo === n && styles.segActive]}
                >
                  <Text style={[styles.segText, attackNo === n && styles.segTextActive]}>{n === 1 ? '1re' : `${n}e`}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => setAgile(a => !a)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agile }}
              style={[styles.toggle, agile && styles.segActive]}
            >
              <Text style={[styles.segText, agile && styles.segTextActive]}>Agile</Text>
            </Pressable>
            <Text style={styles.penalty}>{penalty ? formatMod(penalty) : '—'}</Text>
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
                  <TextInput
                    value={atk.name}
                    onChangeText={t => patchAttack(i, { name: t })}
                    placeholder={`Attaque ${i + 1}`}
                    placeholderTextColor={colors.faint}
                    style={styles.nameInput}
                    maxLength={40}
                    accessibilityLabel={`Nom de l'attaque ${i + 1}`}
                  />
                }
                subtitle={
                  <Pressable
                    onPress={() => patchAttack(i, { stat: atk.stat === 'FOR' ? 'DEX' : 'FOR' })}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Caractéristique : ${atk.stat}. Appuyer pour changer.`}
                  >
                    <Text style={styles.statToggle}>{atk.stat} {formatMod(stats[atk.stat])} ⇄</Text>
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

        <Card title="Compétences">
          <CheckHeader />
          {skillList.map(({ key, label, carac }, i) => {
            const p = char.skills[key] ?? untrained;
            const m = mod(stats[carac], p);
            return (
              <CheckRow
                key={key}
                first={i === 0}
                title={label}
                subtitle={`${carac} ${formatMod(stats[carac])}`}
                value={p}
                modifier={m}
                onChange={c => patchIn('skills', key, c)}
                onRoll={() => roll(label, m)}
                rollLabel={label}
              />
            );
          })}
        </Card>

        <RollHistorySection history={history} onClear={() => setHistory([])} />

        <Button
          label={confirmReset ? "Appuie encore pour tout effacer" : "Réinitialiser la fiche"}
          variant="danger"
          onPress={handleReset}
          accessibilityHint="Efface la fiche et l'historique. Demande une confirmation."
          style={styles.reset}
        />
      </ScrollView>
      <RollToast entry={lastRoll} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 12, paddingBottom: 96, width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, marginVertical: 12, marginLeft: 4 },
  mapRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  segment: { flexDirection: 'row', backgroundColor: colors.sunken, borderRadius: radius.sm, padding: 2 },
  segItem: { paddingHorizontal: 12, height: 32, justifyContent: 'center', borderRadius: 6 },
  segActive: { backgroundColor: colors.ink },
  segText: { fontSize: 14, fontWeight: '600', color: colors.muted },
  segTextActive: { color: '#fff' },
  toggle: { paddingHorizontal: 12, height: 36, justifyContent: 'center', borderRadius: radius.sm, backgroundColor: colors.sunken },
  penalty: { marginLeft: 'auto', fontSize: 15, fontWeight: '700', color: colors.accent, fontVariant: ['tabular-nums'] },
  nameInput: { fontSize: 15, fontWeight: '600', color: colors.ink, paddingVertical: 2, paddingHorizontal: 0 },
  statToggle: { fontSize: 12, color: colors.accent, fontWeight: '600', marginTop: 1 },
  reset: { marginTop: 4 },
});
