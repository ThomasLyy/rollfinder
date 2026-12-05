import React from 'react';
import { View } from 'react-native';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { DiceSelector } from '../../components/DiceSelector';
import { RollResultDisplay } from '../../components/RollResultDisplay';
import { RollHistorySection } from '../../components/RollHistorySection';
import { Screen } from '../../components/Screen';
import { SettingsButton } from '../../components/SettingsButton';
import { Card, CardHeader } from '../../components/ui/card';
import { Stepper } from '../../components/ui/stepper';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { DICE } from '../../types/dice';
import { formatMod } from '../../utils/rules';
import { useT } from '../../lib/i18n';

export default function DiceScreen() {
  const {
    diceQuantities, setDiceQuantity, modifier, setModifier,
    hasDice, rollDice, lastRoll, history, clearHistory, resetDice,
  } = useDiceRoller();
  const t = useT();

  const selection = DICE.filter(s => (diceQuantities[s] ?? 0) > 0).map(s => `${diceQuantities[s]}d${s}`).join(' + ');
  const rollLabel = hasDice ? t('Lancer {name}', { name: `${selection}${modifier ? ` ${formatMod(modifier)}` : ''}` }) : t('Choisis des dés');

  return (
    <Screen
      kicker="Pathfinder 2e"
      right={<SettingsButton />}
      title={t("Lancer de dés")}
      footer={
        <View className="border-t border-border bg-background px-3 py-2.5">
          <View className="w-full max-w-[496px] flex-row gap-2 self-center">
            {(hasDice || modifier !== 0) && (
              <Button variant="outline" onPress={resetDice}><Text>{t("Effacer")}</Text></Button>
            )}
            <Button className="flex-1" onPress={rollDice} disabled={!hasDice}>
              <Text numberOfLines={1}>{rollLabel}</Text>
            </Button>
          </View>
        </View>
      }
    >
      <Card className="py-5">
        <RollResultDisplay result={lastRoll} />
      </Card>

      <Card>
        <CardHeader title={t("Dés")} right={<Text className="text-xs text-muted-foreground">{t("Appui long pour vider")}</Text>} />
        <DiceSelector quantities={diceQuantities} onChange={setDiceQuantity} />
        <View className="mt-3.5 flex-row items-center justify-between border-t border-border pt-3.5">
          <Text className="font-semibold">{t("Modificateur")}</Text>
          <Stepper value={modifier} min={-99} max={99} format={formatMod} label={t("Modificateur")} onChange={setModifier} />
        </View>
      </Card>

      <RollHistorySection history={history} onClear={clearHistory} />
    </Screen>
  );
}
