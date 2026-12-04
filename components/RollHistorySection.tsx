import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RollEntry } from '../types/dice';
import { formatFormula, naturalResult } from '../utils/rules';
import { Card } from './ui/Card';
import { colors } from '../constants/theme';

const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

interface Props {
    history: RollEntry[];
    onClear: () => void;
}

export function RollHistorySection({ history, onClear }: Props) {
    return (
        <Card
            title="Historique"
            right={history.length > 0 && (
                <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button" accessibilityLabel="Vider l'historique">
                    <Text style={styles.clear}>Vider</Text>
                </Pressable>
            )}
        >
            {history.length === 0 ? (
                <Text style={styles.empty}>Aucun lancer pour l'instant.</Text>
            ) : (
                history.map((entry, i) => {
                    const nat = naturalResult(entry.rolls);
                    const values = entry.rolls.map(r => r.value).join(' · ');
                    return (
                        <View key={entry.id} style={[styles.row, i > 0 && styles.divider]}>
                            <View style={styles.main}>
                                <Text style={styles.title} numberOfLines={1}>
                                    {entry.label ?? formatFormula(entry.rolls, entry.modifier)}
                                </Text>
                                <Text style={styles.detail} numberOfLines={1}>
                                    {formatTime(entry.timestamp)}
                                    {entry.label ? `  ·  ${formatFormula(entry.rolls, entry.modifier)}` : ''}
                                    {`  ·  [${values}]`}
                                </Text>
                            </View>
                            <Text style={[
                                styles.total,
                                nat === 'crit' && { color: colors.crit },
                                nat === 'fumble' && { color: colors.fumble },
                            ]}>
                                {entry.total}
                            </Text>
                        </View>
                    );
                })
            )}
        </Card>
    );
}

const styles = StyleSheet.create({
    clear: { color: colors.accent, fontWeight: '600', fontSize: 14 },
    empty: { color: colors.faint, fontSize: 14, paddingVertical: 8 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    main: { flex: 1, marginRight: 12 },
    title: { fontSize: 15, fontWeight: '600', color: colors.ink },
    detail: { fontSize: 12, color: colors.muted, marginTop: 2, fontVariant: ['tabular-nums'] },
    total: { fontSize: 22, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'], minWidth: 36, textAlign: 'right' },
});
