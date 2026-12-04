import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { MasteryRank, Proficiency } from '../types/character';
import { clamp, cycleMastery, formatMod } from '../utils/rules';
import { Stepper } from './ui/Stepper';
import { colors, radius } from '../constants/theme';

const masteryStyle: Record<MasteryRank, { letter: string; bg: string; fg: string }> = {
    "inexpérimenté": { letter: "I", bg: colors.sunken, fg: colors.faint },
    "qualifié": { letter: "Q", bg: '#E8DDCB', fg: colors.ink },
    "expert": { letter: "E", bg: '#CFAE7C', fg: colors.ink },
    "maître": { letter: "M", bg: colors.accent, fg: '#fff' },
    "légendaire": { letter: "L", bg: colors.ink, fg: '#E8C77A' },
};

export function CheckHeader() {
    return (
        <View style={styles.headerRow}>
            <Text style={[styles.headerCell, { flex: 1, textAlign: 'left', marginLeft: 0 }]}> </Text>
            <Text style={[styles.headerCell, { width: 32 }]}>Maît.</Text>
            <Text style={[styles.headerCell, { width: 80 }]}>Objet</Text>
            <Text style={[styles.headerCell, { width: 58 }]}>Jet</Text>
        </View>
    );
}

interface Props {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    value: Proficiency;
    modifier: number;
    onChange: (change: Partial<Proficiency>) => void;
    onRoll: () => void;
    rollLabel: string;
    first?: boolean;
}

// One check line: name, mastery rank (tap = up, long-press = down), item bonus, and the total, which rolls.
export function CheckRow({ title, subtitle, value, modifier, onChange, onRoll, rollLabel, first }: Props) {
    const m = masteryStyle[value.mastery] ?? masteryStyle["inexpérimenté"];
    return (
        <View style={[styles.row, !first && styles.divider]}>
            <View style={styles.labelCol}>
                {typeof title === 'string' ? <Text style={styles.title} numberOfLines={2}>{title}</Text> : title}
                {typeof subtitle === 'string' ? <Text style={styles.subtitle}>{subtitle}</Text> : subtitle}
            </View>
            <Pressable
                onPress={() => onChange({ mastery: cycleMastery(value.mastery, 1) })}
                onLongPress={() => onChange({ mastery: cycleMastery(value.mastery, -1) })}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Maîtrise : ${value.mastery}`}
                accessibilityHint="Appuyer pour augmenter, appui long pour diminuer."
                style={({ pressed }) => [styles.mastery, { backgroundColor: m.bg }, pressed && { opacity: 0.7 }]}
            >
                <Text style={[styles.masteryText, { color: m.fg }]}>{m.letter}</Text>
            </Pressable>
            <View style={styles.itemCol}>
                <Stepper
                    size="sm"
                    value={value.bonusEquip}
                    min={-5}
                    max={5}
                    format={formatMod}
                    label="Bonus d'objet"
                    onChange={v => onChange({ bonusEquip: clamp(v, -5, 5) })}
                />
            </View>
            <Pressable
                onPress={onRoll}
                accessibilityRole="button"
                accessibilityLabel={`Lancer ${rollLabel}, modificateur ${formatMod(modifier)}`}
                style={({ pressed }) => [styles.roll, pressed && styles.rollPressed]}
            >
                <MaterialCommunityIcons name="dice-d20-outline" size={14} color={colors.accent} />
                <Text style={styles.rollText}>{formatMod(modifier)}</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    headerRow: { flexDirection: 'row', alignItems: 'center', paddingBottom: 4 },
    headerCell: { fontSize: 11, color: colors.faint, textAlign: 'center', fontWeight: '600', marginLeft: 6 },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingVertical: 6 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    labelCol: { flex: 1, minWidth: 0 },
    title: { fontSize: 15, fontWeight: '600', color: colors.ink },
    subtitle: { fontSize: 12, color: colors.muted, marginTop: 1 },
    mastery: {
        width: 32, height: 32, borderRadius: radius.sm, marginLeft: 6,
        alignItems: 'center', justifyContent: 'center',
    },
    masteryText: { fontSize: 14, fontWeight: '800' },
    itemCol: { width: 80, marginLeft: 6, alignItems: 'center' },
    roll: {
        width: 58, height: 38, marginLeft: 6, borderRadius: radius.sm,
        borderWidth: 1.5, borderColor: colors.accent,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3,
    },
    rollPressed: { backgroundColor: colors.accentSoft },
    rollText: { fontSize: 15, fontWeight: '700', color: colors.accent, fontVariant: ['tabular-nums'] },
});
