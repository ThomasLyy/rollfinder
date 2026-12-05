import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { DetailedRoll, RollEntry } from '../types/dice';
import { rollDie } from '../utils/rules';
import { useSettings } from './useSettings';

const DURATION = 650; // ms
const FLICKER = 55;   // ms between two random faces

// Dice tumble when a new roll arrives: for a moment the screen shows random faces (`face`, `total`) while
// `style` spins and pops the result into place. Off in Paramètres, or when the phone asks for less motion.
// A roll already there when the screen opens is shown as is.
export function useRollAnimation(entry: RollEntry | null) {
    const [{ diceAnimation }] = useSettings();
    const reduced = useReducedMotion();
    const [rolling, setRolling] = useState(false);
    const [animated, setAnimated] = useState<string>(); // id of the last roll that tumbled
    const [, setTick] = useState(0);
    const spin = useRef(new Animated.Value(1)).current;
    const seen = useRef(entry?.id);

    useEffect(() => {
        if (!entry || entry.id === seen.current) return;
        seen.current = entry.id;
        if (!diceAnimation || reduced) return;
        setRolling(true);
        setAnimated(entry.id);
        spin.setValue(0);
        Animated.timing(spin, { toValue: 1, duration: DURATION, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
        const flicker = setInterval(() => setTick(t => t + 1), FLICKER);
        const stop = setTimeout(() => { clearInterval(flicker); setRolling(false); }, DURATION);
        return () => { clearInterval(flicker); clearTimeout(stop); spin.setValue(1); setRolling(false); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entry?.id]);

    const face = (r: DetailedRoll) => (rolling ? rollDie(r.sides) : r.value);
    const total = (e: RollEntry) => (rolling ? e.rolls.reduce((s, r) => s + rollDie(r.sides), e.modifier) : e.total);
    const style = {
        transform: [
            { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['-140deg', '0deg'] }) },
            { scale: spin.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) },
        ],
    };
    // True once this roll's tumble is over: time for the natural 20 / 1 effect.
    const settled = !!entry && entry.id === animated && !rolling;
    return { rolling, settled, face, total, style };
}
