import { en } from '../constants/en';
import { useSettings } from '../hooks/useSettings';

export type Lang = 'fr' | 'en';
let lang: Lang = 'fr';

// Set by SettingsProvider while it renders, before anything below it reads `t`.
export const setLang = (l: Lang) => { lang = l; };
export const getLang = () => lang;

// The French text is the key: `t('Lancer de dés')` → "Dice roller" in English. Missing translations stay French.
// `{name}` placeholders are filled from `vars`.
export function t(fr: string, vars?: Record<string, string | number>): string {
    const s = lang === 'en' ? en[fr] ?? fr : fr;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

// In a component: the same `t`, and the component (with everything it renders) redraws when the language changes.
export function useT() {
    useSettings();
    return t;
}

// Game data keeps both names: French `name`, English `nameEn`.
export const nameOf = (x: { name: string; nameEn?: string }) => (lang === 'en' && x.nameEn) || x.name;
