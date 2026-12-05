import { useColorScheme } from 'nativewind';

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

const dark: Colors = {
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

// The palette of the theme in use (set in Paramètres).
export function useColors(): Colors {
    return useColorScheme().colorScheme === 'dark' ? dark : light;
}

export const CONTENT_MAX = 520;
