import { expect, test } from '@jest/globals';
import { normalizeSettings } from './useSettings';
import { setLang, t } from '../lib/i18n';

test('settings: defaults, saved values kept, junk replaced', () => {
    const defaults = { theme: 'system', palette: 'parchment', diceColor: 'crimson', diceAnimation: true, language: 'fr' };
    expect(normalizeSettings(null)).toEqual(defaults);
    const saved = { theme: 'dark', palette: 'neutral', diceColor: 'onyx', diceAnimation: false, language: 'en' };
    expect(normalizeSettings(saved)).toEqual(saved);
    expect(normalizeSettings({ theme: 'neon', palette: 'pink', diceColor: 'toString', diceAnimation: 'x', language: 'de' })).toEqual(defaults);
});

test('t: English when set, French when missing, placeholders filled', () => {
    setLang('en');
    expect(t('Paramètres')).toBe('Settings');
    expect(t('Pas encore traduit')).toBe('Pas encore traduit');
    expect(t('Lancer {name}', { name: 'Perception' })).toBe('Roll Perception');
    setLang('fr');
    expect(t('Lancer {name}', { name: 'Perception' })).toBe('Lancer Perception');
});
