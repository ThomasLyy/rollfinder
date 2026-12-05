import React from 'react';
import { Animated, View } from 'react-native';
import { RollEntry } from '../types/dice';
import { describeEntry, formatMod, naturalResult } from '../utils/rules';
import { useRollAnimation } from '../hooks/useRollAnimation';
import { cn } from '../lib/utils';
import { Text } from './ui/text';
import { Trait } from './ui/badge';
import { NaturalBurst } from './NaturalBurst';
import { RollingDice } from './RollingDice';

export function RollResultDisplay({ result }: { result: RollEntry | null }) {
    const anim = useRollAnimation(result);
    if (!result) {
        return (
            <View className="min-h-[104px] items-center justify-center">
                <Text className="font-serif text-lg text-muted-foreground">Choisis tes dés, puis lance.</Text>
            </View>
        );
    }
    const nat = anim.rolling ? null : naturalResult(result.rolls, result.kind);
    const dice = [...result.rolls, ...(result.extraRolls ?? [])];

    return (
        <View className="items-center py-1" accessible accessibilityLiveRegion="polite"
            accessibilityLabel={`${result.label ? result.label + ', ' : ''}total ${result.total}`}>
            {result.label && <Text className="text-sm font-semibold text-muted-foreground">{result.label}</Text>}
            <View className="mt-2 flex-row items-center justify-center">
                <RollingDice dice={dice} face={anim.face} progress={anim.progress} throwId={result.id}
                    size={dice.length === 1 ? 64 : dice.length <= 4 ? 50 : 40} />
                {result.modifier !== 0 && (
                    <View className="ml-2 rounded-sm bg-primary/10 px-2 py-1">
                        <Text className="text-sm font-semibold text-primary">{formatMod(result.modifier)}</Text>
                    </View>
                )}
            </View>
            <Animated.View style={anim.totalStyle}>
                <NaturalBurst kind={nat} play={anim.settled} size={110}>
                    <Text className={cn(
                        'font-serif-xbold text-6xl leading-[72px] tabular-nums',
                        nat === 'crit' && 'text-success', nat === 'fumble' && 'text-destructive',
                    )}>
                        {result.total}
                    </Text>
                </NaturalBurst>
            </Animated.View>
            {nat && <Trait label={nat === 'crit' ? '20 naturel' : '1 naturel'} />}
            <Text className="mt-1 text-muted-foreground">{describeEntry(result)}</Text>
        </View>
    );
}
