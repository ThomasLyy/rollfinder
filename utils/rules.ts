import { DetailedRoll, RollEntry } from '../types/dice';
import { MasteryRank, masteryBonus, masteryRanks, Weapon } from '../types/character';

// PF2e: proficiency = rank bonus + level, except untrained which adds neither.
export function proficiencyBonus(mastery: MasteryRank, niveau: number): number {
    return mastery === "inexpérimenté" ? 0 : masteryBonus[mastery] + niveau;
}

export function checkModifier(stat: number, mastery: MasteryRank, niveau: number, bonusEquip: number): number {
    return stat + proficiencyBonus(mastery, niveau) + bonusEquip;
}

// Multiple attack penalty for the nth attack in a turn.
export function mapPenalty(attackNumber: 1 | 2 | 3, agile: boolean): number {
    if (attackNumber === 1) return 0;
    const step = agile ? 4 : 5;
    return -step * (attackNumber - 1);
}

export function cycleMastery(current: MasteryRank, dir: 1 | -1 = 1): MasteryRank {
    const n = masteryRanks.length;
    return masteryRanks[(masteryRanks.indexOf(current) + dir + n) % n];
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const formatMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export const rollDie = (sides: number) => Math.floor(Math.random() * sides) + 1;

let seq = 0;
// kind 'damage': PF2e minimum 1 damage, doubled on a critical hit.
export function makeRollEntry(
    rolls: DetailedRoll[], modifier: number, label?: string,
    opts: { kind?: 'check' | 'damage'; doubled?: boolean; extra?: DetailedRoll[] } = {},
): RollEntry {
    const extra = opts.extra?.length ? opts.extra : undefined;
    let total = sum(rolls) + modifier;
    if (opts.kind === 'damage') total = Math.max(1, total) * (opts.doubled ? 2 : 1) + (extra ? sum(extra) : 0);
    return {
        id: `${Date.now()}-${seq++}`, timestamp: Date.now(), label, rolls, modifier, total,
        ...(opts.kind === 'damage' && { kind: 'damage' as const }),
        ...(opts.doubled && { doubled: true }),
        ...(extra && { extraRolls: extra }),
    };
}

const sum = (rolls: DetailedRoll[]) => rolls.reduce((s, r) => s + r.value, 0);

const diceText = (rolls: DetailedRoll[]) => {
    const counts = new Map<number, number>();
    rolls.forEach(r => counts.set(r.sides, (counts.get(r.sides) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([s, q]) => `${q}d${s}`).join(' + ');
};

// "2d6 + 1d8 + 3", grouped and sorted by die size; "(…) ×2" when doubled; extra dice appended after.
export function formatFormula(rolls: DetailedRoll[], modifier: number, doubled = false, extra: DetailedRoll[] = []): string {
    const dice = diceText(rolls);
    const mod = modifier > 0 ? `+ ${modifier}` : `− ${-modifier}`;
    const base = !modifier ? dice || '—' : dice ? `${dice} ${mod}` : mod;
    const main = doubled ? `(${base}) ×2` : base;
    return extra.length ? `${main} + ${diceText(extra)}` : main;
}

export const describeEntry = (e: RollEntry) => formatFormula(e.rolls, e.modifier, e.doubled, e.extraRolls);

export const rollDice = (count: number, sides: number): DetailedRoll[] =>
    Array.from({ length: count }, () => ({ sides, value: rollDie(sides) }));

// What a Strike's damage roll is made of, with the weapon's damage traits applied.
// Extra dice (deadly, fatal) are rolled after doubling, so they are never doubled.
export function weaponDamage(
    w: Weapon, str: number,
    { attackNo = 1, crit = false, twoHanded = false, offGuard = false }:
        { attackNo?: 1 | 2 | 3; crit?: boolean; twoHanded?: boolean; offGuard?: boolean } = {},
): { count: number; die: number; modifier: number; extra: { count: number; die: number }[] } {
    let die: number = twoHanded && w.twoHand ? w.twoHand : w.die;
    if (crit && w.fatal) die = w.fatal; // fatal: the weapon's dice become the fatal die
    let modifier = damageStatMod(w.damageStat, str) + w.damageBonus + (w.specialization ?? 0);
    if (w.forceful && attackNo > 1) modifier += (attackNo === 2 ? 1 : 2) * w.diceCount;
    if (w.backstabber && offGuard) modifier += w.diceCount >= 3 ? 2 : 1; // +2 with greater striking
    const extra: { count: number; die: number }[] = [];
    if (crit && w.fatal) extra.push({ count: 1, die: w.fatal });
    if (crit && w.deadly) extra.push({ count: Math.max(1, w.diceCount - 1), die: w.deadly }); // 1, 2 with greater, 3 with major striking
    return { count: w.diceCount, die, modifier, extra };
}

export const damageText = (d: ReturnType<typeof weaponDamage>) =>
    `${d.count}d${d.die}${d.modifier ? ` ${formatMod(d.modifier)}` : ''}`;

// Damage ability modifier: full STR, half STR if positive (propulsive), or none.
export function damageStatMod(damageStat: 'FOR' | 'demi' | 'aucune', str: number): number {
    if (damageStat === 'FOR') return str;
    if (damageStat === 'demi') return str > 0 ? Math.floor(str / 2) : str;
    return 0;
}

// A lone d20 that came up 20 or 1 (damage rolls never count).
export function naturalResult(rolls: DetailedRoll[], kind?: 'check' | 'damage'): 'crit' | 'fumble' | null {
    if (kind === 'damage' || rolls.length !== 1 || rolls[0].sides !== 20) return null;
    return rolls[0].value === 20 ? 'crit' : rolls[0].value === 1 ? 'fumble' : null;
}
