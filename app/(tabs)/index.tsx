import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { DiceSelector } from '../../components/DiceSelector';
import { RollResultDisplay } from '../../components/RollResultDisplay';
import { RollHistorySection } from '../../components/RollHistorySection';
import { Card } from '../../components/ui/Card';
import { Stepper } from '../../components/ui/Stepper';
import { Button } from '../../components/ui/Button';
import { DICE } from '../../types/dice';
import { formatMod } from '../../utils/rules';
import { colors, CONTENT_MAX } from '../../constants/theme';

export default function DiceScreen() {
  const insets = useSafeAreaInsets();
  const {
    diceQuantities, setDiceQuantity, modifier, setModifier,
    hasDice, rollDice, lastRoll, history, clearHistory, resetDice,
  } = useDiceRoller();

  const selection = DICE.filter(s => (diceQuantities[s] ?? 0) > 0).map(s => `${diceQuantities[s]}d${s}`).join(' + ');
  const rollLabel = hasDice ? `Lancer ${selection}${modifier ? ` ${formatMod(modifier)}` : ''}` : 'Choisis des dés';
  const dirty = hasDice || modifier !== 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title} accessibilityRole="header">Lancer de dés</Text>

        <Card>
          <RollResultDisplay result={lastRoll} />
        </Card>

        <Card
          title="Dés"
          right={
            <Text style={styles.hint}>Appui long pour vider</Text>
          }
        >
          <DiceSelector quantities={diceQuantities} onChange={setDiceQuantity} />
          <View style={styles.modRow}>
            <Text style={styles.modLabel}>Modificateur</Text>
            <Stepper value={modifier} min={-99} max={99} format={formatMod} label="Modificateur" onChange={setModifier} />
          </View>
        </Card>

        <RollHistorySection history={history} onClear={clearHistory} />
      </ScrollView>

      <View style={styles.actionBar}>
        <View style={styles.actionInner}>
          {dirty && <Button label="Effacer" variant="ghost" onPress={resetDice} style={styles.reset} />}
          <Button label={rollLabel} onPress={rollDice} disabled={!hasDice} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 12, paddingBottom: 24, width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, marginVertical: 12, marginLeft: 4 },
  hint: { fontSize: 12, color: colors.faint },
  modRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 14, paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border,
  },
  modLabel: { fontSize: 15, fontWeight: '600', color: colors.ink },
  actionBar: {
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  actionInner: { flexDirection: 'row', gap: 8, width: '100%', maxWidth: CONTENT_MAX - 24, alignSelf: 'center' },
  reset: { paddingHorizontal: 16 },
});
