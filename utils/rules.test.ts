import { expect, test } from '@jest/globals';
import { checkModifier, cycleMastery, damageStatMod, formatFormula, makeRollEntry, mapPenalty, naturalResult, rollDie } from './rules';
import { normalizeRoster } from '../hooks/useCharacters';

test('untrained adds neither rank nor level', () => {
    expect(checkModifier(3, "inexpérimenté", 5, 1)).toBe(4);
});

test('trained adds rank + level', () => {
    expect(checkModifier(3, "qualifié", 5, 1)).toBe(3 + 2 + 5 + 1);
    expect(checkModifier(0, "légendaire", 20, 0)).toBe(28);
});

test('multiple attack penalty', () => {
    expect(mapPenalty(1, false)).toBe(0);
    expect(mapPenalty(2, false)).toBe(-5);
    expect(mapPenalty(3, false)).toBe(-10);
    expect(mapPenalty(3, true)).toBe(-8);
});

test('cycleMastery wraps both ways', () => {
    expect(cycleMastery("légendaire")).toBe("inexpérimenté");
    expect(cycleMastery("inexpérimenté", -1)).toBe("légendaire");
});

test('formula grouping and sign', () => {
    const r = [{ sides: 8, value: 1 }, { sides: 6, value: 2 }, { sides: 6, value: 3 }];
    expect(formatFormula(r, 3)).toBe('2d6 + 1d8 + 3');
    expect(formatFormula(r, -2)).toBe('2d6 + 1d8 − 2');
    expect(formatFormula([], 0)).toBe('—');
});

test('entry total and unique ids', () => {
    const a = makeRollEntry([{ sides: 20, value: 12 }], 4);
    const b = makeRollEntry([{ sides: 20, value: 12 }], 4);
    expect(a.total).toBe(16);
    expect(a.id).not.toBe(b.id);
});

test('damage: minimum 1, doubled on crit', () => {
    expect(makeRollEntry([{ sides: 6, value: 1 }], -4, 'x', { kind: 'damage' }).total).toBe(1);
    expect(makeRollEntry([{ sides: 8, value: 5 }], 3, 'x', { kind: 'damage', doubled: true }).total).toBe(16);
    expect(formatFormula([{ sides: 8, value: 5 }], 3, true)).toBe('(1d8 + 3) ×2');
});

test('damage ability modifier', () => {
    expect(damageStatMod('FOR', 4)).toBe(4);
    expect(damageStatMod('demi', 5)).toBe(2);
    expect(damageStatMod('demi', -1)).toBe(-1);
    expect(damageStatMod('aucune', 4)).toBe(0);
});

test('roster normalization keeps at least one character and a valid active id', () => {
    const empty = normalizeRoster(null);
    expect(empty.characters).toHaveLength(1);
    expect(empty.activeId).toBe(empty.characters[0].id);
    const kept = normalizeRoster({ characters: [{ id: 'a', name: 'A' }], activeId: 'gone' });
    expect(kept.activeId).toBe('a');
    expect(kept.characters[0].weapons).toEqual([]); // missing fields filled
});

test('natural 20 / 1 only on a lone d20', () => {
    expect(naturalResult([{ sides: 20, value: 20 }], 'damage')).toBeNull();
    expect(naturalResult([{ sides: 20, value: 20 }])).toBe('crit');
    expect(naturalResult([{ sides: 20, value: 1 }])).toBe('fumble');
    expect(naturalResult([{ sides: 20, value: 20 }, { sides: 6, value: 1 }])).toBeNull();
});

test('rollDie stays in range', () => {
    for (let i = 0; i < 500; i++) {
        const v = rollDie(6);
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(6);
    }
});
