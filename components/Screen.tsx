import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './ui/text';
import { cn } from '../lib/utils';

interface Props {
    title: string;
    kicker?: string;      // small line above the title
    right?: React.ReactNode;
    children: React.ReactNode;
    footer?: React.ReactNode; // pinned below the scroll area
    overlay?: React.ReactNode;
}

// Page shell: safe-area top, centered column, serif title with a crimson rule.
export function Screen({ title, kicker, right, children, footer, overlay }: Props) {
    const insets = useSafeAreaInsets();
    return (
        <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
            <ScrollView
                contentContainerClassName={cn('w-full max-w-[520px] self-center p-3', footer ? 'pb-6' : 'pb-24')}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View className="mx-1 mb-3 mt-3 flex-row items-end justify-between">
                    <View className="flex-1">
                        {kicker && <Text className="text-xs font-bold uppercase tracking-widest text-primary">{kicker}</Text>}
                        <Text accessibilityRole="header" className="font-serif-xbold text-3xl leading-9" numberOfLines={1}>{title}</Text>
                    </View>
                    {right}
                </View>
                {children}
            </ScrollView>
            {footer}
            {overlay}
        </View>
    );
}
