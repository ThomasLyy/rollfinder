import * as React from 'react';
import { Pressable } from 'react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { TextClassContext } from './text';

const buttonVariants = cva('flex-row items-center justify-center gap-2 rounded-md active:opacity-85', {
    variants: {
        variant: {
            default: 'bg-primary border-b-2 border-trait',
            secondary: 'bg-secondary',
            outline: 'border border-input bg-card active:bg-secondary',
            destructive: 'border border-destructive bg-transparent active:bg-destructive/10',
            ghost: 'active:bg-secondary',
        },
        size: {
            default: 'h-12 px-5',
            sm: 'h-9 px-3',
            icon: 'h-10 w-10',
        },
    },
    defaultVariants: { variant: 'default', size: 'default' },
});

const buttonTextVariants = cva('font-semibold', {
    variants: {
        variant: {
            default: 'text-primary-foreground',
            secondary: 'text-secondary-foreground',
            outline: 'text-foreground',
            destructive: 'text-destructive',
            ghost: 'text-foreground',
        },
        size: { default: 'text-base', sm: 'text-sm', icon: 'text-base' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
});

type ButtonProps = React.ComponentProps<typeof Pressable> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, disabled, ...props }: ButtonProps) {
    return (
        <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !!disabled }}
                disabled={disabled}
                className={cn(buttonVariants({ variant, size }), disabled && 'opacity-40', className)}
                {...props}
            />
        </TextClassContext.Provider>
    );
}
