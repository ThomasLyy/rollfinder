import React from 'react';
import { View } from 'react-native';
import { getLang, useT } from '../lib/i18n';
import { ActionCost } from './ActionCost';
import { Text } from './ui/text';

// A rules text from the game data: ⟨cost⟩ markers drawn as action icons, and a note when only English exists.
export function Description({ item, className }: { item: { description: string; enOnly?: boolean }; className?: string }) {
    const t = useT();
    const parts = item.description.split(/⟨([^⟩]+)⟩/);
    return (
        <View className={className}>
            {item.enOnly && getLang() === 'fr' && (
                <Text className="mb-1 text-xs italic text-muted-foreground">{t('Pas encore traduit en français : texte anglais.')}</Text>
            )}
            <Text className="text-sm leading-5">
                {item.description
                    ? parts.map((p, i) => (i % 2 ? <ActionCost key={i} actions={p} size={13} /> : p))
                    : t('Pas de description.')}
            </Text>
        </View>
    );
}
