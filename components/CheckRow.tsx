import React from 'react';
import { Pressable, View } from 'react-native';
import { Dices } from 'lucide-react-native';
import { MasteryRank, Proficiency } from '../types/character';
import { clamp, cycleMastery, formatMod } from '../utils/rules';
import { cn } from '../lib/utils';
import { useColors } from '../constants/theme';
import { Stepper } from './ui/stepper';
import { Text } from './ui/text';
import { t, useT } from '../lib/i18n';

// The letter is the rank's initial in the current language (I/Q/E/M/L, U/T/E/M/L).
const masteryStyle: Record<MasteryRank, { box: string; text: string }> = {
    "inexpérimenté": { box: 'bg-secondary border-transparent', text: 'text-muted-foreground' },
    "qualifié": { box: 'bg-card border-input', text: 'text-foreground' },
    "expert": { box: 'bg-accent/30 border-accent', text: 'text-foreground' },
    "maître": { box: 'bg-trait border-accent', text: 'text-trait-foreground' },
    "légendaire": { box: 'bg-foreground border-accent', text: 'text-accent' },
};

export function CheckHeader() {
    const t = useT();
    return (
        <View className="flex-row items-center pb-1">
            <View className="flex-1" />
            <Text className="ml-1.5 w-8 text-center text-[11px] font-semibold text-muted-foreground">{t('Maît.')}</Text>
            <Text className="ml-1.5 w-[84px] text-center text-[11px] font-semibold text-muted-foreground">{t('Objet')}</Text>
            <Text className="ml-1.5 w-[60px] text-center text-[11px] font-semibold text-muted-foreground">{t('Jet')}</Text>
        </View>
    );
}

interface Props {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    value: Proficiency;
    modifier: number;
    onChange: (change: Partial<Proficiency>) => void;
    onRoll: () => void;
    rollLabel: string;
    first?: boolean;
    locked?: boolean; // rank set by the builder
}

// One check line: name, mastery rank (tap = up, long-press = down), item bonus, and the total, which rolls.
export function CheckRow({ title, subtitle, value, modifier, onChange, onRoll, rollLabel, first, locked }: Props) {
    const colors = useColors();
    const m = masteryStyle[value.mastery] ?? masteryStyle["inexpérimenté"];
    return (
        <View className={cn('min-h-[52px] flex-row items-center py-1.5', !first && 'border-t border-border')}>
            <View className="min-w-0 flex-1">
                {typeof title === 'string' ? <Text className="font-semibold" numberOfLines={2}>{title}</Text> : title}
                {typeof subtitle === 'string' ? <Text className="text-xs text-muted-foreground">{subtitle}</Text> : subtitle}
            </View>
            <Pressable
                disabled={locked}
                onPress={() => onChange({ mastery: cycleMastery(value.mastery, 1) })}
                onLongPress={() => onChange({ mastery: cycleMastery(value.mastery, -1) })}
                hitSlop={6}
                accessibilityRole={locked ? 'text' : 'button'}
                accessibilityLabel={t('Maîtrise : {rank}', { rank: t(value.mastery) })}
                accessibilityHint={t(locked ? 'Définie par la construction.' : 'Appuyer pour augmenter, appui long pour diminuer.')}
                className={cn('ml-1.5 h-8 w-8 items-center justify-center rounded-sm border active:opacity-70', m.box)}
            >
                <Text className={cn('font-serif-bold text-base', m.text)}>{t(value.mastery).charAt(0).toUpperCase()}</Text>
            </Pressable>
            <View className="ml-1.5 w-[84px] items-center">
                <Stepper size="sm" value={value.bonusEquip} min={-5} max={5} format={formatMod} label={t("Bonus d'objet")}
                    onChange={v => onChange({ bonusEquip: clamp(v, -5, 5) })} />
            </View>
            <Pressable
                onPress={onRoll}
                accessibilityRole="button"
                accessibilityLabel={t('Lancer {name}, modificateur {mod}', { name: rollLabel, mod: formatMod(modifier) })}
                className="ml-1.5 h-10 w-[60px] flex-row items-center justify-center gap-1 rounded-md border-2 border-primary bg-card active:bg-primary/10"
            >
                <Dices size={14} color={colors.accent} />
                <Text className="font-bold tabular-nums text-primary">{formatMod(modifier)}</Text>
            </Pressable>
        </View>
    );
}
