import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Undo2 } from 'lucide-react-native';
import { useColors } from '../constants/theme';
import { actionText, actionRange } from '../utils/spells';
import { Text } from './ui/text';

// One PF2e action glyph: a filled diamond with a notch; hollow for a free action.
function Glyph({ size, color, hollow }: { size: number; color: string; hollow?: boolean }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 12 12">
            <Path d="M6 0.5 L11.5 6 L6 11.5 L0.5 6 Z M6 3.5 L3.5 6 L6 8.5 L8.5 6 Z" fillRule="evenodd"
                fill={hollow ? 'none' : color} stroke={color} strokeWidth={hollow ? 1.2 : 0} />
        </Svg>
    );
}

const Diamonds = ({ n, size, color }: { n: number; size: number; color: string }) => (
    <View className="flex-row">{Array.from({ length: n }, (_, i) => <Glyph key={i} size={size} color={color} />)}</View>
);

// The cost of an activity as action icons ("1", "2", "reaction", "free", "1 to 3"); longer casting times stay text.
export function ActionCost({ actions, size = 12, color }: { actions: string; size?: number; color?: string }) {
    const colors = useColors();
    const c = color ?? colors.muted;
    const label = actionText(actions);
    const range = actionRange(actions);
    let body: React.ReactNode;
    if (/^[123]$/.test(actions)) body = <Diamonds n={Number(actions)} size={size} color={c} />;
    else if (/^reaction$/i.test(actions)) body = <Undo2 size={size} color={c} />;
    else if (actions === 'free') body = <Glyph size={size} color={c} hollow />;
    else if (range) body = (
        <View className="flex-row items-center gap-1">
            <Diamonds n={range[0]} size={size} color={c} />
            <Text className="text-xs text-muted-foreground">–</Text>
            <Diamonds n={range[range.length - 1]} size={size} color={c} />
        </View>
    );
    else return <Text className="text-xs text-muted-foreground">{label}</Text>;
    return <View accessible accessibilityLabel={label}>{body}</View>;
}
