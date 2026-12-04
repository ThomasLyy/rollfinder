import * as React from 'react';
import { View } from 'react-native';
import { cn } from '../../lib/utils';
import { Text } from './text';

// PF2e trait tag: dark red, gold border, uppercase.
export function Trait({ label, className }: { label: string; className?: string }) {
    return (
        <View className={cn('rounded-sm border border-accent bg-trait px-1.5 py-0.5', className)}>
            <Text className="text-[10px] font-bold uppercase tracking-wider text-primary-foreground">{label}</Text>
        </View>
    );
}
