import { useColorScheme, vars } from 'nativewind';
import { useSettings } from '../hooks/useSettings';

// Hex mirrors of the CSS tokens in global.css, for props that can't take a className (icons, placeholders, native shadows).
const light = {
    bg: '#F2ECE0',
    surface: '#FCF9F2',
    border: '#D9CDB4',
    ink: '#241D16',
    muted: '#6E6050',
    faint: '#9C8F7C',
    accent: '#8B1E13',
    onAccent: '#FCF9F2', // icon on a primary button
    crit: '#2B6F48',
    gold: '#C9A04A',   // natural 20 burst
    fumble: '#B22A20', // natural 1 flash
};
export type Colors = typeof light;

const darkColors: Colors = {
    bg: '#181411',
    surface: '#231E1A',
    border: '#423934',
    ink: '#EAE4D7',
    muted: '#ACA191',
    faint: '#7E7467',
    accent: '#DA584E',
    onAccent: '#181411',
    crit: '#51B87C',
    gold: '#CBA64D',
    fumble: '#E45F58',
};

// Neutral palette (Paramètres): greys with a slate accent instead of parchment and crimson.
const neutralLight: Colors = {
    bg: '#F4F4F5', surface: '#FFFFFF', border: '#D4D4D8', ink: '#18181B', muted: '#5B5B66', faint: '#A1A1AA',
    accent: '#334155', onAccent: '#FAFAFA', crit: '#2B6F48', gold: '#C9A04A', fumble: '#B22A20',
};
const neutralDark: Colors = {
    bg: '#111113', surface: '#1B1B1E', border: '#34343A', ink: '#E4E4E7', muted: '#A1A1AA', faint: '#71717A',
    accent: '#A3B5CC', onAccent: '#111113', crit: '#51B87C', gold: '#CBA64D', fumble: '#E45F58',
};

// Its CSS tokens (global.css holds the parchment ones), applied at the root with NativeWind's vars().
const neutralVars = {
    light: {
        '--background': '240 5% 96%', '--foreground': '240 6% 10%', '--card': '0 0% 100%', '--card-foreground': '240 6% 10%',
        '--primary': '215 25% 27%', '--primary-foreground': '0 0% 98%', '--secondary': '240 5% 90%', '--secondary-foreground': '240 6% 10%',
        '--muted': '240 5% 92%', '--muted-foreground': '240 5% 38%', '--accent': '215 16% 47%', '--accent-foreground': '0 0% 98%',
        '--destructive': '2 70% 42%', '--border': '240 6% 84%', '--input': '240 5% 75%', '--ring': '215 25% 27%',
        '--success': '145 45% 30%', '--trait': '215 25% 27%', '--trait-foreground': '0 0% 98%',
    },
    dark: {
        '--background': '240 6% 7%', '--foreground': '240 5% 90%', '--card': '240 5% 11%', '--card-foreground': '240 5% 90%',
        '--primary': '213 30% 72%', '--primary-foreground': '240 6% 7%', '--secondary': '240 4% 17%', '--secondary-foreground': '240 5% 90%',
        '--muted': '240 4% 16%', '--muted-foreground': '240 5% 65%', '--accent': '215 20% 60%', '--accent-foreground': '240 6% 7%',
        '--destructive': '3 72% 62%', '--border': '240 4% 22%', '--input': '240 4% 30%', '--ring': '213 30% 72%',
        '--success': '145 42% 52%', '--trait': '215 25% 30%', '--trait-foreground': '0 0% 96%',
    },
};

// The palette of the theme in use (set in Paramètres).
export function useColors(): Colors {
    const dark = useColorScheme().colorScheme === 'dark';
    const neutral = useSettings()[0].palette === 'neutral';
    return neutral ? (dark ? neutralDark : neutralLight) : dark ? darkColors : light;
}

// Built once: a new style object on every render would make the root view restyle its whole tree each time.
const neutralStyle = { light: vars(neutralVars.light), dark: vars(neutralVars.dark) };

// Style for the root view: the neutral tokens, or nothing (global.css) for parchment.
export function usePaletteStyle() {
    const dark = useColorScheme().colorScheme === 'dark';
    return useSettings()[0].palette === 'neutral' ? neutralStyle[dark ? 'dark' : 'light'] : undefined;
}

export const CONTENT_MAX = 520;
