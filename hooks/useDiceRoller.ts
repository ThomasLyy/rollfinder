import { useState } from 'react';
import { DICE, DetailedRoll, DiceType, RollEntry } from '../types/dice';
import { makeRollEntry, rollDie } from '../utils/rules';
import { usePersistentState } from './usePersistentState';

export const HISTORY_SIZE = 20;

export function useDiceRoller() {
    const [modifier, setModifier] = useState(0);
    const [diceQuantities, setDiceQuantities] = useState<Partial<Record<DiceType, number>>>({});
    const [history, setHistory] = usePersistentState<RollEntry[]>('rollfinder:dice-history', () => []);

    const setDiceQuantity = (sides: DiceType, qty: number) =>
        setDiceQuantities(prev => ({ ...prev, [sides]: Math.max(0, Math.min(99, qty)) }));

    const hasDice = DICE.some(s => (diceQuantities[s] ?? 0) > 0);

    function rollDice() {
        if (!hasDice) return;
        const rolls: DetailedRoll[] = [];
        DICE.forEach(sides => {
            for (let i = 0; i < (diceQuantities[sides] ?? 0); i++) rolls.push({ sides, value: rollDie(sides) });
        });
        const entry = makeRollEntry(rolls, modifier);
        setHistory(prev => [entry, ...prev].slice(0, HISTORY_SIZE));
    }

    function resetDice() {
        setDiceQuantities({});
        setModifier(0);
    }

    return {
        diceQuantities,
        setDiceQuantity,
        modifier,
        setModifier,
        hasDice,
        rollDice,
        lastRoll: history[0] ?? null,
        history,
        clearHistory: () => setHistory([]),
        resetDice,
    };
}
