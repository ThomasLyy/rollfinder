import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../../constants/theme';

interface Props {
    value: number;
    onChange: (v: number) => void;
    min?: number;
    max?: number;
    label: string; // for screen readers
    format?: (v: number) => string;
    size?: 'sm' | 'md';
}

export function Stepper({ value, onChange, min = -Infinity, max = Infinity, label, format = String, size = 'md' }: Props) {
    const sm = size === 'sm';
    const btn = [styles.btn, sm && styles.btnSm];
    return (
        <View
            style={styles.row}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={label}
            accessibilityValue={{ text: format(value) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={e => {
                if (e.nativeEvent.actionName === 'increment' && value < max) onChange(value + 1);
                if (e.nativeEvent.actionName === 'decrement' && value > min) onChange(value - 1);
            }}
        >
            <Pressable
                onPress={() => onChange(value - 1)}
                disabled={value <= min}
                hitSlop={6}
                style={({ pressed }) => [btn, pressed && styles.pressed, value <= min && styles.disabled]}
            >
                <Text style={[styles.sign, sm && styles.signSm]}>−</Text>
            </Pressable>
            <Text style={[styles.value, sm && styles.valueSm]}>{format(value)}</Text>
            <Pressable
                onPress={() => onChange(value + 1)}
                disabled={value >= max}
                hitSlop={6}
                style={({ pressed }) => [btn, pressed && styles.pressed, value >= max && styles.disabled]}
            >
                <Text style={[styles.sign, sm && styles.signSm]}>+</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center' },
    btn: {
        width: 36, height: 36, borderRadius: radius.sm,
        backgroundColor: colors.sunken, alignItems: 'center', justifyContent: 'center',
    },
    btnSm: { width: 26, height: 26, borderRadius: 6 },
    pressed: { backgroundColor: colors.border },
    disabled: { opacity: 0.35 },
    sign: { fontSize: 20, color: colors.ink, lineHeight: 22 },
    signSm: { fontSize: 15, lineHeight: 17 },
    value: { minWidth: 40, textAlign: 'center', fontSize: 17, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
    valueSm: { minWidth: 26, fontSize: 14 },
});
