import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, radius } from '../../constants/theme';

interface Props {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'ghost' | 'danger';
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
    accessibilityHint?: string;
}

export function Button({ label, onPress, variant = 'primary', disabled, style, accessibilityHint }: Props) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            accessibilityHint={accessibilityHint}
            style={({ pressed }) => [
                styles.base,
                styles[variant],
                disabled && styles.disabled,
                pressed && styles.pressed,
                style,
            ]}
        >
            <Text style={[styles.text, variant !== 'primary' && { color: variant === 'danger' ? colors.fumble : colors.ink }]}>
                {label}
            </Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        minHeight: 48,
        paddingHorizontal: 18,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primary: { backgroundColor: colors.accent },
    ghost: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.fumble },
    disabled: { opacity: 0.4 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
    text: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
