import React from 'react';
import { View } from 'react-native';
import { StatKey, statList } from '../types/character';
import { formatMod } from '../utils/rules';
import { Stepper } from './ui/stepper';
import { Text } from './ui/text';

interface Props {
    niveau: number;
    onNiveauChange: (n: number) => void;
    stats: Record<StatKey, number>;
    onStatChange: (key: StatKey, value: number) => void;
    locked?: boolean; // values come from the builder
}

export function StatsSection({ niveau, onNiveauChange, stats, onStatChange, locked }: Props) {
    return (
        <View>
            <View className="mb-2 flex-row items-center justify-between border-b border-border pb-3">
                <Text className="font-serif-bold text-lg">Niveau</Text>
                <Stepper value={niveau} min={1} max={20} label="Niveau" onChange={onNiveauChange} />
            </View>
            <View className="-mx-1 flex-row flex-wrap">
                {statList.map(({ key, label }) => (
                    <View key={key} className="w-1/3 items-center py-2">
                        <Text className="font-serif-bold text-base tracking-wider">{key}</Text>
                        <Text className="mb-1.5 text-[11px] text-muted-foreground">{label}</Text>
                        {locked
                            ? <Text className="font-serif-bold text-2xl tabular-nums" accessibilityLabel={`${label} ${formatMod(stats[key])}`}>{formatMod(stats[key])}</Text>
                            : <Stepper size="sm" value={stats[key]} min={-5} max={7} format={formatMod} label={label}
                                onChange={v => onStatChange(key, v)} />}
                    </View>
                ))}
            </View>
        </View>
    );
}
