import React, { createContext, useContext, useEffect } from 'react';
import { Platform, useColorScheme as useSystemScheme } from 'react-native';
import { colorScheme } from 'nativewind';
import { usePersistentState } from './usePersistentState';
import { Lang, setLang } from '../lib/i18n';
import { DICE_COLORS, DiceColor } from '../constants/diceColors';

export type Theme = 'system' | 'light' | 'dark';
export type Palette = 'parchment' | 'neutral';
export type Settings = { theme: Theme; palette: Palette; diceColor: DiceColor; diceAnimation: boolean; language: Lang };

const THEMES: Theme[] = ['system', 'light', 'dark'];
export const normalizeSettings = (s: any): Settings => ({
    theme: THEMES.includes(s?.theme) ? s.theme : 'system',
    palette: s?.palette === 'neutral' ? 'neutral' : 'parchment',
    diceColor: typeof s?.diceColor === 'string' && Object.hasOwn(DICE_COLORS, s.diceColor) ? s.diceColor : 'crimson',
    diceAnimation: s?.diceAnimation !== false,
    language: s?.language === 'en' ? 'en' : 'fr',
});

type Store = [Settings, (change: Partial<Settings>) => void];
const Ctx = createContext<Store | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [settings, setSettings] = usePersistentState<Settings>('rollfinder:settings', () => normalizeSettings(null), normalizeSettings);
    const system = useSystemScheme();
    setLang(settings.language); // before the children render, so `t` already answers in the new language

    useEffect(() => {
        if (Platform.OS === 'web') {
            // NativeWind on web only toggles the class for an explicit theme: resolve 'system' here.
            const dark = settings.theme === 'dark' || (settings.theme === 'system' && system === 'dark');
            colorScheme.set(dark ? 'dark' : 'light');
            document.documentElement.classList.toggle('dark', dark);
        } else colorScheme.set(settings.theme); // native: 'system' hands the choice back to the OS
    }, [settings.theme, system]);

    useEffect(() => {
        if (Platform.OS === 'web') document.documentElement.lang = settings.language;
    }, [settings.language]);

    const store: Store = [settings, change => setSettings(s => ({ ...s, ...change }))];
    return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useSettings() {
    const store = useContext(Ctx);
    if (!store) throw new Error('useSettings must be used inside SettingsProvider');
    return store;
}
