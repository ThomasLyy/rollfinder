import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { DetailedRoll, RollEntry } from '../types/dice';
import { rollDie } from '../utils/rules';
import { useSettings } from './useSettings';

export const ROLL_DURATION = 950; // ms
const FLICKER = 70;               // ms between two random faces

// Dice are thrown when a new roll arrives: `progress` runs 0 → 1 while the dice tumble in (see RollingDice) and
// `face` shows random faces until they land. Off in Paramètres, or when the phone asks for less motion.
// A roll already there when the screen opens is shown as is.
export function useRollAnimation(entry: RollEntry | null) {
    const [{ diceAnimation }] = useSettings();
    const reduced = useReducedMotion();
    const [rolling, setRolling] = useState(false);
    const [animated, setAnimated] = useState<string>(); // id of the last roll that was thrown
    const [, setTick] = useState(0);
    const progress = useRef(new Animated.Value(1)).current;
    const seen = useRef(entry?.id);

    useEffect(() => {
        if (!entry || entry.id === seen.current) return;
        seen.current = entry.id;
        if (!diceAnimation || reduced) return;
        setRolling(true);
        setAnimated(entry.id);
        progress.setValue(0);
        Animated.timing(progress, { toValue: 1, duration: ROLL_DURATION, easing: Easing.linear, useNativeDriver: true }).start();
        const flicker = setInterval(() => setTick(t => t + 1), FLICKER);
        const stop = setTimeout(() => { clearInterval(flicker); setRolling(false); }, ROLL_DURATION);
        return () => { clearInterval(flicker); clearTimeout(stop); progress.setValue(1); setRolling(false); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entry?.id]);

    const face = (r: DetailedRoll) => (rolling ? rollDie(r.sides) : r.value);
    // The total shows up once the dice have landed.
    const totalStyle = { opacity: progress.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] }) };
    // True once this roll's dice have landed: time for the natural 20 / 1 effect.
    const settled = !!entry && entry.id === animated && !rolling;
    return { rolling, settled, face, progress, totalStyle };
}
