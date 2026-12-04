import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatKey, statList } from '../types/character';
import { formatMod } from '../utils/rules';
import { Stepper } from './ui/Stepper';
import { colors } from '../constants/theme';

interface Props {
    niveau: number;
    onNiveauChange: (n: number) => void;
    stats: Record<StatKey, number>;
    onStatChange: (key: StatKey, value: number) => void;
}

export function StatsSection({ niveau, onNiveauChange, stats, onStatChange }: Props) {
    return (
        <View>
            <View style={styles.levelRow}>
                <Text style={styles.levelLabel}>Niveau</Text>
                <Stepper value={niveau} min={1} max={20} label="Niveau" onChange={onNiveauChange} />
            </View>
            <View style={styles.grid}>
                {statList.map(({ key, label }) => (
                    <View key={key} style={styles.cell}>
                        <Text style={styles.key}>{key}</Text>
                        <Text style={styles.name}>{label}</Text>
                        <Stepper
                            size="sm"
                            value={stats[key]}
                            min={-5}
                            max={7}
                            format={formatMod}
                            label={label}
                            onChange={v => onStatChange(key, v)}
                        />
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    levelRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingBottom: 12, marginBottom: 8,
        borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
    },
    levelLabel: { fontSize: 17, fontWeight: '700', color: colors.ink },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
    cell: { width: '33.33%', alignItems: 'center', paddingVertical: 8 },
    key: { fontSize: 15, fontWeight: '800', color: colors.ink, letterSpacing: 0.5 },
    name: { fontSize: 11, color: colors.muted, marginBottom: 6 },
});
