import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../../constants/theme';

interface Props {
    title?: string;
    right?: React.ReactNode;
    children: React.ReactNode;
}

export function Card({ title, right, children }: Props) {
    return (
        <View style={styles.card}>
            {(title || right) && (
                <View style={styles.header}>
                    {title && <Text style={styles.title} accessibilityRole="header">{title}</Text>}
                    {right}
                </View>
            )}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 12,
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
    title: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
});
