import { expect, test } from '@jest/globals';
import { normalizeSettings } from './useSettings';
import { setLang, t } from '../lib/i18n';

test('settings: defaults, saved values kept, junk replaced', () => {
    expect(normalizeSettings(null)).toEqual({ theme: 'system', diceAnimation: true, language: 'fr' });
    expect(normalizeSettings({ theme: 'dark', diceAnimation: false, language: 'en' })).toEqual({ theme: 'dark', diceAnimation: false, language: 'en' });
    expect(normalizeSettings({ theme: 'neon', diceAnimation: 'x', language: 'de' })).toEqual({ theme: 'system', diceAnimation: true, language: 'fr' });
});

test('t: English when set, French when missing, placeholders filled', () => {
    setLang('en');
    expect(t('Paramètres')).toBe('Settings');
    expect(t('Pas encore traduit')).toBe('Pas encore traduit');
    expect(t('Lancer {name}', { name: 'Perception' })).toBe('Roll Perception');
    setLang('fr');
    expect(t('Lancer {name}', { name: 'Perception' })).toBe('Lancer Perception');
});
