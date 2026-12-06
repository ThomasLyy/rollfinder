import { expect, test } from '@jest/globals';
import type { Spell } from '../scripts/pf2-transform';
import { actionRange, castRank, defaultSlots, formatDice, parseFormula, spellDamage, topRank } from './spells';

const spell = (s: Partial<Spell>) => ({ rank: 1, cantrip: false, focus: false, damage: [], ...s }) as Spell;

test('slots: full casters gain a rank at odd levels, one 10th-rank slot at 19', () => {
    expect(defaultSlots('wizard', 1)).toEqual({ 1: 2 });
    expect(defaultSlots('wizard', 4)).toEqual({ 1: 3, 2: 3 });
    expect(defaultSlots('sorcerer', 3)).toEqual({ 1: 4, 2: 3 });
    expect(defaultSlots('wizard', 19)[10]).toBe(1);
    expect(defaultSlots('fighter', 5)).toEqual({});
    expect(topRank(1)).toBe(1);
    expect(topRank(20)).toBe(10);
});

test('cantrips and focus spells cast at the top rank, others at their prepared rank', () => {
    expect(castRank(spell({ cantrip: true }), 1, 7)).toBe(4);
    expect(castRank(spell({ rank: 3 }), 5, 9)).toBe(5);
});

test('formula parsing and damage heightening', () => {
    expect(parseFormula('1d4+1')).toEqual({ dice: [{ count: 1, die: 4 }], mod: 1 });
    expect(parseFormula('(@item.level)d6')).toBeNull();
    const fireball = spell({ rank: 3, damage: [{ formula: '6d6', type: 'fire', applyMod: false }], heighten: { interval: 1, damage: { 0: '2d6' } } });
    expect(formatDice(spellDamage(fireball, 5)[0])).toBe('10d6');
    const arc = spell({ cantrip: true, damage: [{ formula: '2d4', type: 'electricity', applyMod: false }], heighten: { interval: 1, damage: { 0: '1d4' } } });
    expect(formatDice(spellDamage(arc, 3)[0])).toBe('4d4');
    const fixed = spell({ damage: [{ formula: '1d6', type: 'fire', applyMod: false }], heighten: { fixed: { 3: { 0: '3d6' }, 5: { 0: '5d6' } } } });
    expect(formatDice(spellDamage(fixed, 4)[0])).toBe('3d6');
});

test('variable actions: the range, and the spells whose roll depends on it', () => {
    expect(actionRange('1 to 3')).toEqual([1, 2, 3]);
    expect(actionRange('2 or 3')).toEqual([2, 3]);
    expect(actionRange('2')).toBeNull();
    const heal = spell({ nameEn: 'Heal', damage: [{ formula: '1d8', type: 'vitality', applyMod: false }], heighten: { interval: 1, damage: { 0: '1d8' } } });
    expect(formatDice(spellDamage(heal, 3, 2)[0])).toBe('3d8 + 24');
    expect(formatDice(spellDamage(heal, 3, 3)[0])).toBe('3d8');
    const barrage = spell({ nameEn: 'Force Barrage', damage: [{ formula: '1d4+1', type: 'force', applyMod: false }] });
    expect(formatDice(spellDamage(barrage, 3, 3)[0])).toBe('6d4 + 6');
});
