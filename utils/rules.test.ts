import { expect, test } from '@jest/globals';
import { applyHp, checkModifier, conditionPenalty, cycleMastery, damageStatMod, formatFormula, makeRollEntry, mapPenalty, naturalResult, rollDie, weaponDamage } from './rules';
import { newWeapon } from '../types/character';
import { exportCharacter, importCharacter, normalizeRoster } from '../hooks/useCharacters';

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
    expect(normalizeRoster({ characters: [null, { id: 'b' }], activeId: 'b' }).characters.map(c => c.id)).toEqual(['b']); // broken entry skipped
});

test('weapon damage traits', () => {
    const w = { ...newWeapon(), diceCount: 2, die: 8 as const, damageBonus: 0 };
    // two-hand d12 only when wielded in two hands
    expect(weaponDamage({ ...w, twoHand: 12 }, 4, { twoHanded: true })).toMatchObject({ die: 12, modifier: 4 });
    expect(weaponDamage({ ...w, twoHand: 12 }, 4)).toMatchObject({ die: 8 });
    // deadly d10: 1 extra die, 2 with greater striking, 3 with major; only on a crit
    expect(weaponDamage({ ...w, deadly: 10 }, 0, { crit: true }).extra).toEqual([{ count: 1, die: 10 }]);
    expect(weaponDamage({ ...w, deadly: 10, diceCount: 4 }, 0, { crit: true }).extra).toEqual([{ count: 3, die: 10 }]);
    expect(weaponDamage({ ...w, deadly: 10 }, 0).extra).toEqual([]);
    // fatal d12: dice become d12 plus one extra d12 on a crit
    expect(weaponDamage({ ...w, fatal: 12 }, 0, { crit: true })).toMatchObject({ die: 12, extra: [{ count: 1, die: 12 }] });
    // forceful: +1/+2 per die on the 2nd/3rd attack
    expect(weaponDamage({ ...w, forceful: true }, 0, { attackNo: 3 }).modifier).toBe(4);
    // backstabber: +1 vs off-guard, +2 with greater striking
    expect(weaponDamage({ ...w, backstabber: true }, 0, { offGuard: true }).modifier).toBe(1);
    expect(weaponDamage({ ...w, backstabber: true, diceCount: 3 }, 0, { offGuard: true }).modifier).toBe(2);
});

test('extra crit dice are added after doubling', () => {
    const e = makeRollEntry([{ sides: 8, value: 5 }], 3, 'x', { kind: 'damage', doubled: true, extra: [{ sides: 10, value: 7 }] });
    expect(e.total).toBe(16 + 7);
    expect(formatFormula(e.rolls, e.modifier, true, e.extraRolls)).toBe('(1d8 + 3) ×2 + 1d10');
});

test('old saved weapons get the new trait fields', () => {
    const r = normalizeRoster({ characters: [{ id: 'a', weapons: [{ id: 'w', name: 'Épée' }] }], activeId: 'a' });
    expect(r.characters[0].weapons[0]).toMatchObject({ id: 'w', name: 'Épée', deadly: 0, forceful: false });
});

test('natural 20 / 1 only on a lone d20', () => {
    expect(naturalResult([{ sides: 20, value: 20 }], 'damage')).toBeNull();
    expect(naturalResult([{ sides: 20, value: 20 }])).toBe('crit');
    expect(naturalResult([{ sides: 20, value: 1 }])).toBe('fumble');
    expect(naturalResult([{ sides: 20, value: 20 }, { sides: 6, value: 1 }])).toBeNull();
});

test('condition penalties: worst status penalty only, off-guard on AC, prone on attacks', () => {
    expect(conditionPenalty({ frightened: 2, sickened: 1 }, 'SAG')).toBe(-2);
    expect(conditionPenalty({ frightened: 1, clumsy: 3 }, 'DEX')).toBe(-3);
    expect(conditionPenalty({ clumsy: 3 }, 'FOR')).toBe(0);
    expect(conditionPenalty({ prone: 1, frightened: 1 }, 'DEX', 'ac')).toBe(-3);
    expect(conditionPenalty({ prone: 1 }, 'FOR', 'attack')).toBe(-2);
});

test('HP: damage eats temporary HP first, stays within 0..max', () => {
    const p = { damage: 0, temp: 5, conditions: {}, maxHp: 10 };
    expect(applyHp(p, 20, 8)).toMatchObject({ temp: 0, damage: 3 });
    expect(applyHp(p, 20, 100).damage).toBe(20);
    expect(applyHp({ ...p, damage: 4 }, 20, -10).damage).toBe(0);
    // Max HP dropped below the damage taken (drained, lower level): healing counts from 0 HP.
    expect(applyHp({ ...p, damage: 30 }, 15, -5).damage).toBe(10);
});

test('export / import a character: new id, no history, junk refused', () => {
    const c = { ...normalizeRoster(null).characters[0], name: 'Mira', niveau: 4 };
    const back = importCharacter(exportCharacter(c))!;
    expect(back).toMatchObject({ name: 'Mira', niveau: 4, history: [] });
    expect(back.id).not.toBe(c.id);
    expect(importCharacter('{"name":"x"}')).toBeNull();
    expect(importCharacter('not json')).toBeNull();
    // Wrong types would crash every screen once saved: refused instead.
    const bad = (patch: object) => importCharacter(JSON.stringify({ rollfinder: 1, character: { ...c, ...patch } }));
    expect(bad({ weapons: 'x' })).toBeNull();
    expect(bad({ stats: null })).toBeNull();
    expect(bad({ niveau: 999 })).toBeNull();
    expect(bad({ spellcasting: { spells: 3 } })).toBeNull();
    expect(bad({ spellcasting: { ...c.spellcasting, spells: [null] } })).toBeNull();
    expect(bad({ build: { ...c.build, skills: { free: 5 } } })).toBeNull();
    expect(bad({ build: { ...c.build, boosts: { '1': 'FOR' } } })).toBeNull();
    expect(bad({ lores: [null] })).toBeNull();
    expect(bad({ lores: [{ id: 1, name: 'x' }] })).toBeNull();
    // A weapon name that is not text is made text, so the screens can trim it.
    expect(bad({ weapons: [{ name: 5 }] })!.weapons[0].name).toBe('5');
});

test('rollDie stays in range', () => {
    for (let i = 0; i < 500; i++) {
        const v = rollDie(6);
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(6);
    }
});
