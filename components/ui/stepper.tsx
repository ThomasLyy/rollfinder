import React from 'react';
import { Pressable, View } from 'react-native';
import { cn } from '../../lib/utils';
import { Text } from './text';

interface Props {
    value: number;
    onChange: (v: number) => void;
    min?: number;
    max?: number;
    label: string; // for screen readers
    format?: (v: number) => string;
    size?: 'sm' | 'md';
}

export function Stepper({ value, onChange, min = -Infinity, max = Infinity, label, format = String, size = 'md' }: Props) {
    const sm = size === 'sm';
    const btn = cn('items-center justify-center rounded-md bg-secondary active:bg-border', sm ? 'h-7 w-7' : 'h-9 w-9');
    return (
        <View
            className="flex-row items-center"
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={label}
            accessibilityValue={{ text: format(value) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={e => {
                if (e.nativeEvent.actionName === 'increment' && value < max) onChange(value + 1);
                if (e.nativeEvent.actionName === 'decrement' && value > min) onChange(value - 1);
            }}
        >
            <Pressable onPress={() => onChange(value - 1)} disabled={value <= min} hitSlop={6}
                className={cn(btn, value <= min && 'opacity-35')}>
                <Text className={sm ? 'text-base leading-5' : 'text-xl leading-6'}>−</Text>
            </Pressable>
            <Text className={cn('text-center font-semibold tabular-nums', sm ? 'min-w-[28px] text-sm' : 'min-w-[44px] text-lg')}>
                {format(value)}
            </Text>
            <Pressable onPress={() => onChange(value + 1)} disabled={value >= max} hitSlop={6}
                className={cn(btn, value >= max && 'opacity-35')}>
                <Text className={sm ? 'text-base leading-5' : 'text-xl leading-6'}>+</Text>
            </Pressable>
        </View>
    );
}
