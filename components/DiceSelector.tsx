import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DICE, DiceType } from '../types/dice';
import { colors, radius } from '../constants/theme';

interface Props {
    quantities: Partial<Record<DiceType, number>>;
    onChange: (sides: DiceType, qty: number) => void;
}

// Tap a die to add one, tap the corner badge to remove one, long-press to clear it.
export function DiceSelector({ quantities, onChange }: Props) {
    return (
        <View style={styles.grid}>
            {DICE.map(sides => {
                const qty = quantities[sides] ?? 0;
                const active = qty > 0;
                return (
                    <View key={sides} style={styles.slot}>
                        <Pressable
                            onPress={() => onChange(sides, qty + 1)}
                            onLongPress={() => onChange(sides, 0)}
                            accessibilityRole="button"
                            accessibilityLabel={`d${sides}, ${qty} sélectionné${qty > 1 ? 's' : ''}`}
                            accessibilityHint="Ajoute un dé. Appui long pour retirer tous ces dés."
                            style={({ pressed }) => [styles.tile, active && styles.tileActive, pressed && styles.pressed]}
                        >
                            <Text style={[styles.die, active && styles.dieActive]}>d{sides}</Text>
                            <Text style={[styles.qty, active && styles.qtyActive]}>{active ? `×${qty}` : ' '}</Text>
                        </Pressable>
                        {active && (
                            <Pressable
                                onPress={() => onChange(sides, qty - 1)}
                                hitSlop={8}
                                accessibilityRole="button"
                                accessibilityLabel={`Retirer un d${sides}`}
                                style={styles.minus}
                            >
                                <Text style={styles.minusText}>−</Text>
                            </Pressable>
                        )}
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
    slot: { width: '25%', padding: 4 },
    tile: {
        height: 68,
        borderRadius: radius.md,
        backgroundColor: colors.sunken,
        borderWidth: 1.5,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },
    tileActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
    pressed: { transform: [{ scale: 0.96 }] },
    die: { fontSize: 18, fontWeight: '700', color: colors.ink },
    dieActive: { color: colors.accent },
    qty: { fontSize: 13, color: colors.muted, marginTop: 2, fontVariant: ['tabular-nums'] },
    qtyActive: { color: colors.accent, fontWeight: '600' },
    minus: {
        position: 'absolute', top: 0, right: 0,
        width: 22, height: 22, borderRadius: 11,
        backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center',
    },
    minusText: { color: '#fff', fontSize: 14, lineHeight: 16, fontWeight: '700' },
});
