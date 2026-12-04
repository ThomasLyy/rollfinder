import React from 'react';
import { Pressable } from 'react-native';
import { cn } from '../../lib/utils';
import { Text } from './text';

// Toggleable option; selected uses the PF2e trait look like Segmented.
export function Chip({ label, selected, disabled, onPress, className, accessibilityLabel }: {
  label: string; selected?: boolean; disabled?: boolean; onPress: () => void; className?: string; accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!selected, disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      className={cn(
        'h-10 min-w-[52px] items-center justify-center rounded-md border px-3',
        selected ? 'border-accent bg-trait' : 'border-border bg-secondary active:bg-card',
        disabled && !selected && 'opacity-35',
      )}
    >
      <Text className={cn('text-sm font-semibold', selected ? 'text-primary-foreground' : 'text-foreground')}>{label}</Text>
    </Pressable>
  );
}
