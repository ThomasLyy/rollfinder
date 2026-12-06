// Spellcasting rules: slots, cantrip and focus heightening, spell damage by rank.
import type { Spell } from '../scripts/pf2-transform';
import { t } from '../lib/i18n';

export const TRADITIONS = [
    { value: 'arcane', label: 'Arcanique' }, { value: 'divine', label: 'Divine' },
    { value: 'occult', label: 'Occulte' }, { value: 'primal', label: 'Primordiale' },
] as const;
// Classes whose tradition is fixed; the others (sorcerer, witch, summoner…) choose it.
export const CLASS_TRADITION: Record<string, string> = {
    bard: 'occult', cleric: 'divine', druid: 'primal', oracle: 'divine', wizard: 'arcane', psychic: 'occult', magus: 'arcane', animist: 'divine',
};

// Full casters: each spell rank comes at an odd level with `first` slots, then `full` slots from the next level.
// shortcut: other casters (psychic, magus, summoner, animist…) have no table; their slots are set by hand.
const SLOT_PATTERN: Record<string, [number, number]> = {
    bard: [2, 3], cleric: [2, 3], druid: [2, 3], oracle: [2, 3], witch: [2, 3], wizard: [2, 3], sorcerer: [3, 4],
};

const SAVE_FR: Record<string, string> = { fortitude: 'Vigueur', reflex: 'Réflexes', will: 'Volonté' };
const ACTIONS_FR: Record<string, string> = {
    '1': '1 action', '2': '2 actions', '3': '3 actions', reaction: 'réaction', free: 'action gratuite', '1 to 3': '1 à 3 actions', '1 or 2': '1 ou 2 actions', '2 or 3': '2 ou 3 actions',
};
export const actionText = (a: string) => t(ACTIONS_FR[a] ?? a);
// The action counts a variable spell can be cast with ("1 to 3" → [1, 2, 3]); null for a fixed cost.
export function actionRange(a: string): number[] | null {
    const m = /^([123]) (?:to|or) ([123])$/.exec(a);
    if (!m) return null;
    const [lo, hi] = [Number(m[1]), Number(m[2])];
    return a.includes(' or ') ? [lo, hi] : Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}
// 'attack', 'reflex' or 'basique reflex' (a basic save).
export const defenseText = (d: string) => {
    if (d === 'attack') return t("jet d'attaque");
    const save = /fortitude|reflex|will/.exec(d)?.[0];
    if (!save) return d;
    const name = t(SAVE_FR[save]);
    return d.startsWith('basique') ? t('basique de {save}', { save: name }) : name;
};

// Highest spell rank at a level; cantrips and focus spells are cast at this rank.
export const topRank = (level: number) => Math.min(10, Math.ceil(level / 2));

export function defaultSlots(classSlug: string | undefined, level: number): Record<number, number> {
    const p = SLOT_PATTERN[classSlug ?? ''];
    const slots: Record<number, number> = {};
    if (!p) return slots;
    for (let r = 1; r <= 9; r++) {
        if (level >= 2 * r) slots[r] = p[1];
        else if (level >= 2 * r - 1) slots[r] = p[0];
    }
    if (level >= 19) slots[10] = 1; // the level-19 class feature (Magnum Opus, Archwizard's Spellcraft…)
    return slots;
}

export const castRank = (spell: Spell, entryRank: number, level: number) =>
    spell.cantrip || spell.focus ? topRank(level) : Math.max(spell.rank, entryRank);

type Dice = { count: number; die: number }[];
// "2d6+3" -> dice and modifier; null when the formula is not plain dice arithmetic.
export function parseFormula(f: string): { dice: Dice; mod: number } | null {
    const s = f.replace(/\s/g, '');
    if (!/^[+-]?(\d+d\d+|\d+)([+-](\d+d\d+|\d+))*$/.test(s)) return null;
    const dice: Dice = [];
    let mod = 0;
    for (const [, sign, count, die, flat] of s.matchAll(/([+-]?)(?:(\d+)d(\d+)|(\d+))/g)) {
        const k = sign === '-' ? -1 : 1;
        if (flat) mod += k * Number(flat);
        else {
            const d = dice.find(x => x.die === Number(die));
            if (d) d.count += k * Number(count); else dice.push({ count: k * Number(count), die: Number(die) });
        }
    }
    return { dice: dice.filter(d => d.count > 0), mod };
}

export const formatDice = ({ dice, mod }: { dice: Dice; mod: number }) =>
    [...dice.map(d => `${d.count}d${d.die}`), ...(mod ? [String(Math.abs(mod))] : [])].join(mod < 0 ? ' − ' : ' + ') || '0';

type Part = { dice: Dice; mod: number; type: string; applyMod: boolean };
const times = (p: Part, n: number): Part => ({ ...p, dice: p.dice.map(d => ({ ...d, count: d.count * n })), mod: p.mod * n });
// Variable-action spells whose roll depends on the actions spent; the data does not encode it.
// shortcut: only the common ones; others roll their base damage, the description says the rest.
const BY_ACTIONS: Record<string, (p: Part, actions: number, rank: number) => Part> = {
    Heal: (p, a, r) => (a === 2 ? { ...p, mod: p.mod + 8 * r } : p),
    Harm: (p, a, r) => (a === 2 ? { ...p, mod: p.mod + 8 * r } : p),
    'Force Barrage': (p, a, r) => times(p, a * (1 + Math.floor((r - 1) / 2))), // a shard per action, +1 per 2 ranks
};

// Damage (or healing) of a spell cast at `rank` with `actions`, heightening applied; parts that are not plain dice are dropped.
export function spellDamage(spell: Spell, rank: number, actions?: number): Part[] {
    const byActions = actions ? BY_ACTIONS[spell.nameEn] : undefined;
    const parts = baseDamage(spell, rank);
    return byActions ? parts.map(p => byActions(p, actions!, rank)) : parts;
}

function baseDamage(spell: Spell, rank: number): Part[] {
    const base = spell.cantrip ? 1 : spell.rank;
    const h = spell.heighten;
    let fixed: Record<string, string> | undefined;
    if (h && 'fixed' in h && h.fixed)
        fixed = Object.entries(h.fixed).filter(([r]) => Number(r) <= rank).sort(([a], [b]) => Number(b) - Number(a))[0]?.[1];
    return spell.damage.flatMap((d, i) => {
        const parsed = parseFormula(fixed?.[i] ?? d.formula);
        if (!parsed) return [];
        if (h && 'interval' in h && h.interval && h.damage[i]) {
            const step = parseFormula(h.damage[i]);
            const times = Math.floor((rank - base) / h.interval);
            if (step && times > 0) {
                for (const s of step.dice) {
                    const x = parsed.dice.find(p => p.die === s.die);
                    if (x) x.count += s.count * times; else parsed.dice.push({ count: s.count * times, die: s.die });
                }
                parsed.mod += step.mod * times;
            }
        }
        return [{ ...parsed, type: d.type, applyMod: d.applyMod }];
    });
}
