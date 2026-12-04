import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RollEntry } from '../types/dice';
import { formatFormula, formatMod, naturalResult } from '../utils/rules';
import { colors, radius } from '../constants/theme';

export function RollResultDisplay({ result }: { result: RollEntry | null }) {
    if (!result) {
        return (
            <View style={styles.empty}>
                <Text style={styles.emptyText}>Choisis des dés, puis lance.</Text>
            </View>
        );
    }
    const nat = naturalResult(result.rolls);
    const natColor = nat === 'crit' ? colors.crit : nat === 'fumble' ? colors.fumble : colors.ink;

    return (
        <View style={styles.root} accessible accessibilityLiveRegion="polite"
            accessibilityLabel={`${result.label ? result.label + ', ' : ''}total ${result.total}`}>
            {result.label && <Text style={styles.label}>{result.label}</Text>}
            <Text style={[styles.total, { color: natColor }]}>{result.total}</Text>
            {nat && <Text style={[styles.nat, { color: natColor }]}>{nat === 'crit' ? '20 naturel' : '1 naturel'}</Text>}
            <Text style={styles.formula}>{formatFormula(result.rolls, result.modifier)}</Text>
            {result.rolls.length > 1 && (
                <View style={styles.chips}>
                    {result.rolls.map((r, i) => (
                        <View key={i} style={styles.chip}>
                            <Text style={styles.chipText}>
                                {r.value}<Text style={styles.chipSides}> d{r.sides}</Text>
                            </Text>
                        </View>
                    ))}
                    {result.modifier !== 0 && (
                        <View style={[styles.chip, styles.chipMod]}>
                            <Text style={styles.chipText}>{formatMod(result.modifier)}</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    root: { alignItems: 'center', paddingVertical: 4 },
    label: { fontSize: 14, fontWeight: '600', color: colors.muted, marginBottom: 2 },
    total: { fontSize: 56, fontWeight: '800', lineHeight: 62, fontVariant: ['tabular-nums'] },
    nat: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
    formula: { fontSize: 15, color: colors.muted, marginTop: 4 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 12, gap: 6 },
    chip: { backgroundColor: colors.sunken, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
    chipMod: { backgroundColor: colors.accentSoft },
    chipText: { fontSize: 14, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
    chipSides: { fontSize: 11, fontWeight: '400', color: colors.muted },
    empty: { minHeight: 96, alignItems: 'center', justifyContent: 'center' },
    emptyText: { color: colors.faint, fontSize: 15 },
});
