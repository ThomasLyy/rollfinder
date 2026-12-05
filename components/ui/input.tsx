import * as React from 'react';
import { TextInput } from 'react-native';
import { cn } from '../../lib/utils';
import { useColors } from '../../constants/theme';

export function Input({ className, ...props }: React.ComponentProps<typeof TextInput>) {
    return (
        <TextInput
            placeholderTextColor={useColors().faint}
            className={cn('h-11 rounded-md border border-input bg-card px-3 text-base text-foreground', className)}
            {...props}
        />
    );
}
