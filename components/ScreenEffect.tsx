import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useColors } from '../constants/theme';
import { Text } from './ui/text';
import { useT } from '../lib/i18n';

type Kind = 'crit' | 'fumble';
let listener: ((k: Kind) => void) | null = null;

// Called when a natural 20 / 1 lands (see NaturalBurst); plays over the whole app.
export function playScreenEffect(kind: Kind) {
    listener?.(kind);
}

const SPARKS = 28;
const DURATION = { crit: 2800, fumble: 2400 };
// The banner sits on a dark plate in every theme, so these stay bright.
const BANNER = { crit: '#F3D58A', fumble: '#FF7B6E' };

// Wraps the app. Natural 20: gold glow and edges, sparks thrown across the screen, "20 naturel" rises.
// Natural 1: the screen shakes, red closes in from the edges, "1 naturel" sinks away.
export function ScreenEffect({ children }: { children: React.ReactNode }) {
    const colors = useColors();
    const tr = useT();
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
                inputRange: [0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.175, 0.22, 1],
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
                        opacity: t.interpolate({ inputRange: [0, 0.06, 0.75, 1], outputRange: [0, 1, 0.7, 0] }),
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
                        opacity: t.interpolate({ inputRange: [0, 0.03, 0.15], outputRange: [0, kind === 'crit' ? 0.3 : 0.25, 0], extrapolate: 'clamp' }),
                    }]} />
                    {kind === 'crit' && sparks.map((s, i) => (
                        <Animated.View key={i} style={{
                            position: 'absolute', width: s.size, height: s.size, borderRadius: s.size / 2, backgroundColor: tint,
                            opacity: t.interpolate({ inputRange: [0, 0.025, 0.3, 0.5], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
                            transform: [
                                { translateX: t.interpolate({ inputRange: [0, 0.35], outputRange: [0, s.x], extrapolate: 'clamp', easing: Easing.out(Easing.cubic) }) },
                                // a little gravity at the end
                                { translateY: t.interpolate({ inputRange: [0, 0.35, 0.5], outputRange: [0, s.y, s.y + 60], extrapolate: 'clamp', easing: Easing.out(Easing.cubic) }) },
                            ],
                        }} />
                    ))}
                    <Animated.View style={{
                        opacity: t.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                        transform: kind === 'crit'
                            ? [
                                { scale: t.interpolate({ inputRange: [0, 0.07, 0.14, 1], outputRange: [0.4, 1.12, 1, 1.04] }) },
                                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [10, -16] }) },
                            ]
                            : [
                                { scale: t.interpolate({ inputRange: [0, 0.05, 1], outputRange: [1.4, 1, 0.94] }) },
                                { translateY: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 24] }) },
                            ],
                    }}>
                        <View style={{
                            backgroundColor: 'rgba(20, 14, 10, 0.88)', borderColor: BANNER[kind], borderWidth: 2, borderRadius: 16,
                            paddingHorizontal: 28, paddingVertical: 14, alignItems: 'center',
                        }}>
                            <Text className="font-serif-xbold text-6xl" style={{ color: BANNER[kind], lineHeight: 68 }}>
                                {tr(kind === 'crit' ? '20 naturel !' : '1 naturel…')}
                            </Text>
                        </View>
                    </Animated.View>
                </View>
            )}
        </View>
    );
}
