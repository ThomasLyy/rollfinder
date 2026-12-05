import React from 'react';
import { Pressable, View } from 'react-native';
import { DICE, DiceType } from '../types/dice';
import { cn } from '../lib/utils';
import { Text } from './ui/text';
import { useT } from '../lib/i18n';

interface Props {
    quantities: Partial<Record<DiceType, number>>;
    onChange: (sides: DiceType, qty: number) => void;
}

// Tap a die to add one, tap the corner badge to remove one, long-press to clear it.
export function DiceSelector({ quantities, onChange }: Props) {
    const t = useT();
    return (
        <View className="-mx-1 flex-row flex-wrap">
            {DICE.map(sides => {
                const qty = quantities[sides] ?? 0;
                const active = qty > 0;
                return (
                    <View key={sides} className="w-1/4 p-1">
                        <Pressable
                            onPress={() => onChange(sides, qty + 1)}
                            onLongPress={() => onChange(sides, 0)}
                            accessibilityRole="button"
                            accessibilityLabel={t(qty > 1 ? 'd{sides}, {n} sélectionnés' : 'd{sides}, {n} sélectionné', { sides, n: qty })}
                            accessibilityHint={t('Ajoute un dé. Appui long pour retirer tous ces dés.')}
                            className={cn(
                                'h-[68px] items-center justify-center rounded-md border-2 active:scale-95',
                                active ? 'border-primary bg-primary/10' : 'border-transparent bg-secondary',
                            )}
                        >
                            <Text className={cn('font-serif-bold text-xl', active && 'text-primary')}>d{sides}</Text>
                            <Text className={cn('text-xs tabular-nums', active ? 'font-bold text-primary' : 'text-muted-foreground')}>
                                {active ? `×${qty}` : ' '}
                            </Text>
                        </Pressable>
                        {active && (
                            <Pressable
                                onPress={() => onChange(sides, qty - 1)}
                                hitSlop={8}
                                accessibilityRole="button"
                                accessibilityLabel={t('Retirer un d{sides}', { sides })}
                                className="absolute right-0 top-0 h-6 w-6 items-center justify-center rounded-full border border-accent bg-trait"
                            >
                                <Text className="text-sm font-bold leading-4 text-trait-foreground">−</Text>
                            </Pressable>
                        )}
                    </View>
                );
            })}
        </View>
    );
}
