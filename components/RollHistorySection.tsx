import React from 'react';
import { Pressable, View } from 'react-native';
import { RollEntry } from '../types/dice';
import { describeEntry, naturalResult } from '../utils/rules';
import { cn } from '../lib/utils';
import { Card, CardHeader } from './ui/card';
import { Text } from './ui/text';
import { useT } from '../lib/i18n';

const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

interface Props {
    history: RollEntry[];
    onClear: () => void;
}

export function RollHistorySection({ history, onClear }: Props) {
    const t = useT();
    return (
        <Card>
            <CardHeader
                title={t('Historique')}
                right={history.length > 0 && (
                    <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("Vider l'historique")}>
                        <Text className="text-sm font-semibold text-primary">{t('Vider')}</Text>
                    </Pressable>
                )}
            />
            {history.length === 0 ? (
                <Text className="py-2 text-sm text-muted-foreground">{t("Aucun lancer pour l'instant.")}</Text>
            ) : (
                history.map((entry, i) => {
                    const nat = naturalResult(entry.rolls, entry.kind);
                    const values = [...entry.rolls, ...(entry.extraRolls ?? [])].map(r => r.value).join(' · ');
                    return (
                        <View key={entry.id} className={cn('flex-row items-center py-2.5', i > 0 && 'border-t border-border')}>
                            <View className="mr-3 flex-1">
                                <Text className="font-semibold" numberOfLines={1}>
                                    {entry.label ?? describeEntry(entry)}
                                </Text>
                                <Text className="mt-0.5 text-xs tabular-nums text-muted-foreground" numberOfLines={1}>
                                    {formatTime(entry.timestamp)}
                                    {entry.label ? `  ·  ${describeEntry(entry)}` : ''}
                                    {`  ·  [${values}]`}
                                </Text>
                            </View>
                            <Text className={cn(
                                'min-w-[36px] text-right font-serif-bold text-2xl tabular-nums',
                                nat === 'crit' && 'text-success', nat === 'fumble' && 'text-destructive',
                            )}>
                                {entry.total}
                            </Text>
                        </View>
                    );
                })
            )}
        </Card>
    );
}
