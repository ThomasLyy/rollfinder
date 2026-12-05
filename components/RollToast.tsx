import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { RollEntry } from '../types/dice';
import { describeEntry, naturalResult } from '../utils/rules';
import { useRollAnimation } from '../hooks/useRollAnimation';
import { NaturalBurst } from './NaturalBurst';
import { Dice3D } from './Dice3D';
import { useT } from '../lib/i18n';
import { cn } from '../lib/utils';
import { Text } from './ui/text';

// Slides up with the latest roll, hides after a few seconds. A new roll restarts the timer.
export function RollToast({ entry }: { entry: RollEntry | null }) {
    const anim = useRef(new Animated.Value(0)).current;
    const [shown, setShown] = useState<RollEntry | null>(null);
    const roll = useRollAnimation(entry);
    const t = useT();

    useEffect(() => {
        if (!entry) return;
        setShown(entry);
        anim.stopAnimation();
        Animated.sequence([
            Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: true }),
            Animated.delay(3500),
            Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }),
        ]).start(({ finished }) => { if (finished) setShown(null); });
    }, [entry, anim]);

    if (!shown) return null;
    const nat = roll.rolling ? null : naturalResult(shown.rolls, shown.kind);
    const dice = [...shown.rolls, ...(shown.extraRolls ?? [])];

    return (
        <Animated.View
            style={{
                position: 'absolute', left: 12, right: 12, bottom: 12, alignItems: 'center',
                opacity: anim,
                transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
            }}
            accessibilityLiveRegion="polite"
        >
            <Pressable
                onPress={() => setShown(null)}
                accessibilityLabel={`${shown.label}, total ${shown.total}`}
                accessibilityHint={t('Appuyer pour fermer')}
                className={cn(
                    'w-full max-w-[496px] flex-row items-center rounded-lg border border-border border-l-4 bg-card px-4 py-3 shadow-lg',
                    nat === 'crit' ? 'border-l-success' : nat === 'fumble' ? 'border-l-destructive' : 'border-l-primary',
                )}
            >
                <View className="flex-1">
                    <Text className="font-bold" numberOfLines={1}>{shown.label}</Text>
                    <Text className="mt-0.5 text-sm tabular-nums text-muted-foreground">
                        {describeEntry(shown)}
                        {dice.length > 4 && `  ·  [${dice.map(d => d.value).join(' · ')}]` /* too many to draw */}
                        {nat ? `  ·  ${t(nat === 'crit' ? '20 naturel' : '1 naturel')}` : ''}
                    </Text>
                </View>
                {dice.length <= 4 && (
                    <View style={{ width: Math.max(2, dice.length) * 46 }}>
                        <Dice3D dice={dice} animate={roll.throwing} throwId={shown.id} size={36} />
                    </View>
                )}
                <Animated.View style={[roll.totalStyle, { marginLeft: 12 }]}>
                    <NaturalBurst kind={nat} play={roll.settled} size={64}>
                        <Text className={cn(
                            'font-serif-xbold text-4xl tabular-nums',
                            nat === 'crit' && 'text-success', nat === 'fumble' && 'text-destructive',
                        )}>
                            {shown.total}
                        </Text>
                    </NaturalBurst>
                </Animated.View>
            </Pressable>
        </Animated.View>
    );
}
