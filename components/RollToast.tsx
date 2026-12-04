import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { RollEntry } from '../types/dice';
import { formatFormula, naturalResult } from '../utils/rules';
import { colors, radius } from '../constants/theme';

// Slides up with the latest roll, hides after a few seconds. A new roll restarts the timer.
export function RollToast({ entry }: { entry: RollEntry | null }) {
    const anim = useRef(new Animated.Value(0)).current;
    const [shown, setShown] = useState<RollEntry | null>(null);

    useEffect(() => {
        if (!entry) return;
        setShown(entry);
        anim.stopAnimation();
        Animated.sequence([
            Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: true }),
            Animated.delay(3500),
            Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }),
        ]).start(({ finished }) => { if (finished) setShown(null); });
    }, [entry, anim]);

    if (!shown) return null;
    const nat = naturalResult(shown.rolls);
    const accent = nat === 'crit' ? colors.crit : nat === 'fumble' ? colors.fumble : colors.ink;

    return (
        <Animated.View
            style={[styles.wrap, {
                opacity: anim,
                transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
            }]}
            accessibilityLiveRegion="polite"
        >
            <Pressable onPress={() => setShown(null)} style={[styles.toast, { borderLeftColor: accent }]}
                accessibilityLabel={`${shown.label}, total ${shown.total}`} accessibilityHint="Appuyer pour fermer">
                <View style={{ flex: 1 }}>
                    <Text style={styles.label} numberOfLines={1}>{shown.label}</Text>
                    <Text style={styles.detail}>
                        {formatFormula(shown.rolls, shown.modifier)}  ·  d20 = {shown.rolls[0]?.value}
                        {nat === 'crit' ? '  ·  20 naturel' : nat === 'fumble' ? '  ·  1 naturel' : ''}
                    </Text>
                </View>
                <Text style={[styles.total, { color: accent }]}>{shown.total}</Text>
            </Pressable>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrap: { position: 'absolute', left: 12, right: 12, bottom: 12, alignItems: 'center' },
    toast: {
        width: '100%', maxWidth: 496,
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4,
        paddingVertical: 12, paddingHorizontal: 16,
        shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
        elevation: 6,
    },
    label: { fontSize: 15, fontWeight: '700', color: colors.ink },
    detail: { fontSize: 13, color: colors.muted, marginTop: 2, fontVariant: ['tabular-nums'] },
    total: { fontSize: 34, fontWeight: '800', marginLeft: 12, fontVariant: ['tabular-nums'] },
});
