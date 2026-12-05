import React from 'react';
import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useColors } from '../constants/theme';
import { Button } from './ui/button';
import { useT } from '../lib/i18n';

// Opens Paramètres; sits in a screen header.
export function SettingsButton() {
    const colors = useColors();
    const t = useT();
    return (
        <Button variant="outline" size="icon" onPress={() => router.push('/settings')} accessibilityLabel={t('Paramètres')}>
            <Settings size={18} color={colors.ink} />
        </Button>
    );
}
