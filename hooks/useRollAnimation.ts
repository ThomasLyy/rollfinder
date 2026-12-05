import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { DetailedRoll, RollEntry } from '../types/dice';
import { rollDie } from '../utils/rules';
import { useSettings } from './useSettings';

export const ROLL_DURATION = 950; // ms, the dice in the air
const PAUSE = 250;                // ms, dice at rest before the total shows
const REVEAL = 250;               // ms, total fading in
const FLICKER = 70;               // ms between two random faces

// Dice are thrown when a new roll arrives (`throwing`, see Dice3D); `face` shows random faces until they land. Then, after a short pause, the total fades in (`totalStyle`).
// Off in Paramètres, or when the phone asks for less motion. A roll already there when the screen opens is shown as is.
export function useRollAnimation(entry: RollEntry | null) {
    const [{ diceAnimation }] = useSettings();
    const reduced = useReducedMotion();
    const [rolling, setRolling] = useState(false);
    const [revealed, setRevealed] = useState<string>(); // id of the last thrown roll whose total is shown
    const [, setTick] = useState(0);
    const reveal = useRef(new Animated.Value(1)).current;
    const seen = useRef(entry?.id);

    useEffect(() => {
        if (!entry || entry.id === seen.current) return;
        seen.current = entry.id;
        if (!diceAnimation || reduced) return;
        setRolling(true);
        reveal.setValue(0);
        const flicker = setInterval(() => setTick(t => t + 1), FLICKER);
        const land = setTimeout(() => { clearInterval(flicker); setRolling(false); }, ROLL_DURATION);
        const show = setTimeout(() => {
            setRevealed(entry.id);
            Animated.timing(reveal, { toValue: 1, duration: REVEAL, useNativeDriver: true }).start();
        }, ROLL_DURATION + PAUSE);
        return () => {
            clearInterval(flicker); clearTimeout(land); clearTimeout(show);
            reveal.setValue(1); setRolling(false);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entry?.id]);

    // True from the very first render of a new roll (before the effect above starts it) until the dice land.
    const throwing = rolling || (!!entry && entry.id !== seen.current && diceAnimation && !reduced);
    const face = (r: DetailedRoll) => (rolling ? rollDie(r.sides) : r.value);
    const totalStyle = { opacity: reveal };
    // True once this roll's total is shown: time for the natural 20 / 1 effect.
    const settled = !!entry && entry.id === revealed;
    return { rolling, throwing, settled, face, totalStyle };
}
