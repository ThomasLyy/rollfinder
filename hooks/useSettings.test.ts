import { expect, test } from '@jest/globals';
import { normalizeSettings } from './useSettings';

test('settings: defaults, saved values kept, junk replaced', () => {
    expect(normalizeSettings(null)).toEqual({ theme: 'system', diceAnimation: true });
    expect(normalizeSettings({ theme: 'dark', diceAnimation: false })).toEqual({ theme: 'dark', diceAnimation: false });
    expect(normalizeSettings({ theme: 'neon', diceAnimation: 'x' })).toEqual({ theme: 'system', diceAnimation: true });
});
