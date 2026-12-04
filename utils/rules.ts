import { DetailedRoll, RollEntry } from '../types/dice';
import { MasteryRank, masteryBonus, masteryRanks } from '../types/character';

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
    opts: { kind?: 'check' | 'damage'; doubled?: boolean } = {},
): RollEntry {
    let total = rolls.reduce((s, r) => s + r.value, 0) + modifier;
    if (opts.kind === 'damage') total = Math.max(1, total) * (opts.doubled ? 2 : 1);
    return {
        id: `${Date.now()}-${seq++}`, timestamp: Date.now(), label, rolls, modifier, total,
        ...(opts.kind === 'damage' && { kind: 'damage' as const }),
        ...(opts.doubled && { doubled: true }),
    };
}

// "2d6 + 1d8 + 3", grouped and sorted by die size; "(…) ×2" when doubled.
export function formatFormula(rolls: DetailedRoll[], modifier: number, doubled = false): string {
    const counts = new Map<number, number>();
    rolls.forEach(r => counts.set(r.sides, (counts.get(r.sides) ?? 0) + 1));
    const dice = [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([s, q]) => `${q}d${s}`).join(' + ');
    const mod = modifier > 0 ? `+ ${modifier}` : `− ${-modifier}`;
    const base = !modifier ? dice || '—' : dice ? `${dice} ${mod}` : mod;
    return doubled ? `(${base}) ×2` : base;
}

export const describeEntry = (e: RollEntry) => formatFormula(e.rolls, e.modifier, e.doubled);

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
