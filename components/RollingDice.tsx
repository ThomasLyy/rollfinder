import React, { useMemo } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Line, Polygon, Rect } from 'react-native-svg';
import { DetailedRoll } from '../types/dice';
import { Text } from './ui/text';

// Same crimson and gold as the app icon, in both themes.
const BODY = '#8B1E13', EDGE = '#D9B45E', INK = '#F6EEDC';

const pts = (p: number[][]) => p.map(([x, y]) => `${x},${y}`).join(' ');
const regular = (n: number, r: number, cy = 50, start = -90) =>
    Array.from({ length: n }, (_, i) => {
        const a = ((start + (360 / n) * i) * Math.PI) / 180;
        return [+(50 + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)];
    });
const HEX = regular(6, 47), FRONT = regular(3, 28, 52); // corners clockwise from the top
// [hexagon corner, front-face corner]: the same 9 edges as the app icon.
const D20_EDGES = [[0, 0], [5, 0], [5, 2], [1, 0], [1, 1], [4, 2], [2, 1], [3, 2], [3, 1]];

// Each die drawn in a 100×100 box, face-on; `textY` puts the number on the die's main face.
function Shape({ sides }: { sides: number }) {
    const s = { fill: BODY, stroke: EDGE, strokeWidth: 4, strokeLinejoin: 'round' as const };
    switch (sides) {
        case 4: return <Polygon points="50,6 95,88 5,88" {...s} />;
        case 6: return <Rect x={8} y={8} width={84} height={84} rx={14} {...s} />;
        case 8: return <Polygon points="50,4 95,50 50,96 5,50" {...s} />;
        case 12: return <Polygon points={pts(regular(5, 47, 53))} {...s} />;
        case 20: return (
            <>
                <Polygon points={pts(HEX)} {...s} />
                {D20_EDGES.map(([h, f], i) => (
                    <Line key={i} x1={HEX[h][0]} y1={HEX[h][1]} x2={FRONT[f][0]} y2={FRONT[f][1]} stroke={EDGE} strokeWidth={2} strokeOpacity={0.6} />
                ))}
                <Polygon points={pts(FRONT)} fill="rgba(0,0,0,0.18)" stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" />
            </>
        );
        default: return <Polygon points="50,4 95,42 50,96 5,42" {...s} />; // d10, d100
    }
}

export function Die({ sides, value, size }: { sides: number; value: number; size: number }) {
    const textY = sides === 4 ? 0.14 : sides === 10 || sides === 100 ? -0.04 : 0.02;
    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
                <Shape sides={sides} />
            </Svg>
            <Text
                className="font-serif-xbold tabular-nums"
                style={{ color: INK, fontSize: size * (value >= 100 ? 0.24 : sides === 4 ? 0.28 : 0.34), lineHeight: size * 0.42, transform: [{ translateY: size * textY }] }}
            >
                {value}
            </Text>
        </View>
    );
}

// The dice of a roll, thrown onto the table: each one comes in from the left, spinning, bounces twice and lands.
// `progress` (0 → 1) and `face` come from useRollAnimation; `throwId` changes per roll to pick a new throw.
export function RollingDice({ dice, face, progress, size, throwId }: {
    dice: DetailedRoll[]; face: (r: DetailedRoll) => number; progress: Animated.Value; size: number; throwId: string;
}) {
    const throws = useMemo(
        () => dice.map((_, i) => ({
            delay: Math.min(0.25, i * 0.06),
            x: -(size * 1.6 + Math.random() * size),
            hop: size * (0.5 + Math.random() * 0.3),
            turns: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 360),
        })),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [throwId, dice.length, size],
    );

    return (
        <View className="flex-row flex-wrap items-center justify-center" style={{ gap: size * 0.18 }}>
            {dice.map((r, i) => {
                const { delay, x, hop, turns } = throws[i];
                const at = (k: number) => delay + (1 - delay) * k; // die-local time → shared progress
                return (
                    <Animated.View key={i} style={{
                        opacity: progress.interpolate({ inputRange: [0, at(0), at(0.08), 1], outputRange: [0, 0, 1, 1] }),
                        transform: [
                            { translateX: progress.interpolate({ inputRange: [0, at(0), at(0.45), at(0.8), 1], outputRange: [x, x, x * 0.2, 0, 0] }) },
                            { translateY: progress.interpolate({ inputRange: [0, at(0), at(0.4), at(0.6), at(0.75), at(0.86), 1], outputRange: [-hop, -hop, 0, -hop * 0.35, 0, -hop * 0.1, 0] }) },
                            { rotate: progress.interpolate({ inputRange: [0, at(0), at(0.45), at(0.85), 1], outputRange: [`${turns}deg`, `${turns}deg`, `${turns * 0.2}deg`, '0deg', '0deg'] }) },
                        ],
                    }}>
                        <Die sides={r.sides} value={face(r)} size={size} />
                    </Animated.View>
                );
            })}
        </View>
    );
}
