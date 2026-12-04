import * as React from 'react';
import { View } from 'react-native';
import { cn } from '../../lib/utils';
import { Text } from './text';

export function Card({ className, ...props }: React.ComponentProps<typeof View>) {
    return <View className={cn('mb-3 rounded-lg border border-border bg-card p-4', className)} {...props} />;
}

// PF2e stat-block header: serif title, optional right-hand slot, crimson rule below.
export function CardHeader({ title, right }: { title: string; right?: React.ReactNode }) {
    return (
        <View className="mb-3 flex-row items-end justify-between border-b-2 border-primary pb-1">
            <Text accessibilityRole="header" className="font-serif-bold text-lg uppercase tracking-wider text-primary">
                {title}
            </Text>
            {right}
        </View>
    );
}
