import React from 'react';
import { Pressable, View } from 'react-native';
import { cn } from '../../lib/utils';
import { Text } from './text';

interface Props<T extends string | number> {
    options: readonly { value: T; label: string }[];
    value: T;
    onChange: (v: T) => void;
    label: string; // for screen readers
    className?: string;
}

// Single-choice row; the selected option uses the PF2e trait look.
export function Segmented<T extends string | number>({ options, value, onChange, label, className }: Props<T>) {
    return (
        <View className={cn('flex-row rounded-md bg-secondary p-0.5', className)} accessibilityRole="radiogroup" accessibilityLabel={label}>
            {options.map(o => {
                const on = o.value === value;
                return (
                    <Pressable
                        key={String(o.value)}
                        onPress={() => onChange(o.value)}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        className={cn('h-9 flex-1 items-center justify-center rounded px-2', on && 'border border-accent bg-trait')}
                    >
                        <Text numberOfLines={1} className={cn('text-sm font-semibold', on ? 'text-primary-foreground' : 'text-muted-foreground')}>
                            {o.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}
