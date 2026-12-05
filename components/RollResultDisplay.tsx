import React from 'react';
import { Animated, View } from 'react-native';
import { RollEntry } from '../types/dice';
import { describeEntry, formatMod, naturalResult } from '../utils/rules';
import { useRollAnimation } from '../hooks/useRollAnimation';
import { cn } from '../lib/utils';
import { Text } from './ui/text';
import { Trait } from './ui/badge';
import { NaturalBurst } from './NaturalBurst';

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
            <Animated.View style={anim.style}>
                <NaturalBurst kind={nat} play={anim.settled} size={110}>
                    <Text className={cn(
                        'font-serif-xbold text-6xl leading-[72px] tabular-nums',
                        anim.rolling && 'text-muted-foreground', nat === 'crit' && 'text-success', nat === 'fumble' && 'text-destructive',
                    )}>
                        {anim.total(result)}
                    </Text>
                </NaturalBurst>
            </Animated.View>
            {nat && <Trait label={nat === 'crit' ? '20 naturel' : '1 naturel'} />}
            <Text className="mt-1 text-muted-foreground">{describeEntry(result)}</Text>
            {dice.length > 1 && (
                <View className="mt-3 flex-row flex-wrap justify-center gap-1.5">
                    {dice.map((r, i) => (
                        <View key={i} className="rounded-sm bg-secondary px-2 py-1">
                            <Text className="text-sm font-semibold tabular-nums">
                                {anim.face(r)}<Text className="text-[11px] font-normal text-muted-foreground"> d{r.sides}</Text>
                            </Text>
                        </View>
                    ))}
                    {result.modifier !== 0 && (
                        <View className="rounded-sm bg-primary/10 px-2 py-1">
                            <Text className="text-sm font-semibold text-primary">{formatMod(result.modifier)}</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
}
