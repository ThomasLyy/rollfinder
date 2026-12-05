import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useColors } from '../constants/theme';
import { Text } from './ui/text';

type Kind = 'crit' | 'fumble';
let listener: ((k: Kind) => void) | null = null;

// Called when a natural 20 / 1 lands (see NaturalBurst); plays over the whole app.
export function playScreenEffect(kind: Kind) {
    listener?.(kind);
}

const SPARKS = 28;
const DURATION = { crit: 1400, fumble: 1100 };

// Wraps the app. Natural 20: gold glow and edges, sparks thrown across the screen, "20 naturel" rises.
// Natural 1: the screen shakes, red closes in from the edges, "1 naturel" sinks away.
export function ScreenEffect({ children }: { children: React.ReactNode }) {
    const colors = useColors();
    const { width, height } = useWindowDimensions();
    const t = useRef(new Animated.Value(1)).current; // 0 → 1 over the effect
    const [play, setPlay] = useState<{ kind: Kind; n: number } | null>(null);

    useEffect(() => {
        listener = kind => setPlay(p => ({ kind, n: (p?.n ?? 0) + 1 }));
        return () => { listener = null; };
    }, []);

    useEffect(() => {
        if (!play) return;
        t.setValue(0);
        const run = Animated.timing(t, { toValue: 1, duration: DURATION[play.kind], easing: Easing.linear, useNativeDriver: true });
        run.start(({ finished }) => { if (finished) setPlay(null); });
        return () => run.stop();
    }, [play, t]);

    // New directions and distances on every natural 20.
    const sparks = useMemo(() => Array.from({ length: SPARKS }, (_, i) => {
        const a = (i / SPARKS) * 2 * Math.PI + Math.random() * 0.3;
        const d = Math.max(width, height) * (0.35 + Math.random() * 0.35);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d, size: 5 + Math.random() * 7 };
    }), [play?.n, width, height]); // eslint-disable-line react-hooks/exhaustive-deps

    const kind = play?.kind;
    const tint = kind === 'crit' ? colors.gold : colors.fumble;
    const shake = kind === 'fumble' ? {
        transform: [{
            translateX: t.interpolate({
                inputRange: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.45, 1],
                outputRange: [0, -14, 12, -10, 9, -6, 5, -3, 0, 0],
            }),
        }],
    } : undefined;

    return (
        <View style={{ flex: 1 }}>
            <Animated.View style={[{ flex: 1 }, shake]}>{children}</Animated.View>
            {kind && (
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
                    {/* edges glow (crit) or close in (fumble) */}
                    <Animated.View style={[StyleSheet.absoluteFill, {
                        opacity: t.interpolate({ inputRange: [0, 0.12, kind === 'crit' ? 0.5 : 0.65, 1], outputRange: [0, 1, 0.8, 0] }),
                    }]}>
                        <Svg width="100%" height="100%">
                            <Defs>
                                <RadialGradient id="edge" cx="50%" cy="50%" r="75%">
                                    <Stop offset="0.35" stopColor={tint} stopOpacity={0} />
                                    <Stop offset="1" stopColor={tint} stopOpacity={kind === 'crit' ? 0.55 : 0.7} />
                                </RadialGradient>
                            </Defs>
                            <Rect width="100%" height="100%" fill="url(#edge)" />
                        </Svg>
                    </Animated.View>
                    {/* one flash over everything */}
                    <Animated.View style={[StyleSheet.absoluteFill, {
                        backgroundColor: kind === 'crit' ? tint : '#000',
                        opacity: t.interpolate({ inputRange: [0, 0.06, 0.3], outputRange: [0, kind === 'crit' ? 0.3 : 0.25, 0], extrapolate: 'clamp' }),
                    }]} />
                    {kind === 'crit' && sparks.map((s, i) => (
                        <Animated.View key={i} style={{
                            position: 'absolute', width: s.size, height: s.size, borderRadius: s.size / 2, backgroundColor: tint,
                            opacity: t.interpolate({ inputRange: [0, 0.05, 0.6, 1], outputRange: [0, 1, 1, 0] }),
                            transform: [
                                { translateX: t.interpolate({ inputRange: [0, 0.7], outputRange: [0, s.x], extrapolate: 'clamp', easing: Easing.out(Easing.cubic) }) },
                                // a little gravity at the end
                                { translateY: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, s.y, s.y + 60], easing: Easing.out(Easing.cubic) }) },
                            ],
                        }} />
                    ))}
                    <Animated.View style={{
                        opacity: t.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                        transform: kind === 'crit'
                            ? [
                                { scale: t.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0.4, 1.15, 1, 1.05] }) },
                                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [10, -30] }) },
                            ]
                            : [
                                { scale: t.interpolate({ inputRange: [0, 0.1, 1], outputRange: [1.4, 1, 0.9] }) },
                                { translateY: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0, 40] }) },
                            ],
                    }}>
                        <Text
                            className="font-serif-xbold text-5xl"
                            style={{ color: tint, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } }}
                        >
                            {kind === 'crit' ? '20 naturel !' : '1 naturel…'}
                        </Text>
                    </Animated.View>
                </View>
            )}
        </View>
    );
}
