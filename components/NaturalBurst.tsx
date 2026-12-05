import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useColors } from '../constants/theme';
import { playScreenEffect } from './ScreenEffect';

const SPARKS = 10;

// Wraps a roll total. When `play` turns true: on a natural 20 a gold ring, glow and sparks burst out while the
// total pops; on a natural 1 the total shakes and sinks over a red flash. Plays once; `size` is the burst diameter.
export function NaturalBurst({ kind, play, size, children }: {
    kind: 'crit' | 'fumble' | null; play: boolean; size: number; children: React.ReactNode;
}) {
    const colors = useColors();
    const t = useRef(new Animated.Value(1)).current; // 0 → 1 over the effect; 1 = at rest
    const active = play && !!kind;

    useEffect(() => {
        if (!active || !kind) return;
        playScreenEffect(kind);
        t.setValue(0);
        const run = Animated.timing(t, {
            toValue: 1, duration: kind === 'crit' ? 900 : 650, useNativeDriver: true,
            easing: kind === 'crit' ? Easing.out(Easing.cubic) : Easing.linear,
        });
        run.start();
        return () => { run.stop(); t.setValue(1); };
    }, [active, kind, t]);

    const circle = { position: 'absolute' as const, width: size, height: size, borderRadius: size / 2 };
    const fade = (peak: number) => t.interpolate({ inputRange: [0, 0.15, 1], outputRange: [peak, peak, 0] });

    const content = kind === 'crit'
        ? { transform: [{ scale: t.interpolate({ inputRange: [0, 0.25, 1], outputRange: [1, 1.3, 1] }) }] }
        : kind === 'fumble'
            ? {
                transform: [
                    { translateX: t.interpolate({ inputRange: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 1], outputRange: [0, -10, 10, -8, 8, -4, 4, 0] }) },
                    { scale: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0.85, 1] }) },
                ],
            }
            : undefined;

    return (
        <View className="items-center justify-center">
            {active && kind === 'crit' && (
                <>
                    <Animated.View pointerEvents="none" style={[circle, {
                        backgroundColor: colors.gold, opacity: fade(0.35),
                        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.6] }) }],
                    }]} />
                    <Animated.View pointerEvents="none" style={[circle, {
                        borderWidth: 3, borderColor: colors.gold, opacity: fade(0.9),
                        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.2] }) }],
                    }]} />
                    {Array.from({ length: SPARKS }, (_, i) => {
                        const a = (i / SPARKS) * 2 * Math.PI;
                        const d = size * (i % 2 ? 0.9 : 1.2);
                        return (
                            <Animated.View key={i} pointerEvents="none" style={{
                                position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold,
                                opacity: t.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
                                transform: [
                                    { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * d] }) },
                                    { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * d] }) },
                                ],
                            }} />
                        );
                    })}
                </>
            )}
            {active && kind === 'fumble' && (
                <Animated.View pointerEvents="none" style={[circle, {
                    backgroundColor: colors.fumble,
                    opacity: t.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.4, 0] }),
                    transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.4] }) }],
                }]} />
            )}
            <Animated.View style={content}>{children}</Animated.View>
        </View>
    );
}
