// Character builder rules (PF2e Remaster): ability boosts, skill training and increases,
// class proficiency progression, feat slots and prerequisites. Pure: game data is passed in.
import type { Ancestry, Background, Feat, FeatCategory, Heritage, PfClass } from '../scripts/pf2-transform';
import { Build, Character, MasteryRank, masteryRanks, StatKey, skillList, statList } from '../types/character';

export type GameData = { ancestries: Ancestry[]; heritages: Heritage[]; backgrounds: Background[]; classes: PfClass[]; feats: Feat[] };

const STATS = statList.map(s => s.key);
export const LEVEL_BOOSTS = [5, 10, 15, 20];

export type Origins = { ancestry?: Ancestry; heritage?: Heritage; background?: Background; cls?: PfClass };

export function resolveOrigins(c: Character, d: GameData): Origins {
    return {
        ancestry: d.ancestries.find(a => a.id === c.origins.ancestry),
        heritage: d.heritages.find(h => h.id === c.origins.heritage),
        background: d.backgrounds.find(b => b.id === c.origins.background),
        cls: d.classes.find(k => k.id === c.origins.class),
    };
}

// ---- Ability boosts -------------------------------------------------------------------------

// Each slot lists the abilities it may boost; a boost source never boosts the same ability twice.
export function boostSlots(source: string, o: Origins): StatKey[][] {
    if (source === 'ancestry') return o.ancestry?.boosts ?? [];
    if (source === 'background') return o.background?.boosts ?? [];
    if (source === 'class') return o.cls ? [o.cls.keyAbility] : [];
    return [STATS, STATS, STATS, STATS]; // level 1 free boosts and levels 5/10/15/20
}

// The valid choice for each slot: forced when a slot has one option, dropped when illegal or repeated.
export function chosenBoosts(build: Build, source: string, o: Origins): (StatKey | null)[] {
    const picks = build.boosts[source] ?? [];
    const used = new Set<StatKey>();
    return boostSlots(source, o).map((options, i) => {
        const k = options.length === 1 ? options[0] : picks[i];
        if (!k || !options.includes(k) || used.has(k)) return null;
        used.add(k);
        return k;
    });
}

export const boostSources = (level: number) =>
    ['ancestry', 'background', 'class', '1', ...LEVEL_BOOSTS.filter(l => l <= level).map(String)];

// Attribute modifiers at a level. From level 5, a boost to +4 or more is partial: two partials make +1.
export function abilityMods(build: Build, o: Origins, level: number) {
    const mods = Object.fromEntries(STATS.map(k => [k, 0])) as Record<StatKey, number>;
    const partial = new Set<StatKey>();
    o.ancestry?.flaws.forEach(k => { mods[k] -= 1; });
    for (const source of boostSources(level)) {
        for (const k of chosenBoosts(build, source, o)) {
            if (!k) continue;
            if (Number(source) >= 5 && mods[k] >= 4) {
                if (partial.delete(k)) mods[k] += 1; else partial.add(k);
            } else mods[k] += 1;
        }
    }
    return { mods, partial };
}

// ---- Proficiency ranks (0 untrained … 4 legendary) ------------------------------------------

export const rankToMastery = (r: number): MasteryRank => masteryRanks[Math.max(0, Math.min(4, r))];
const maxSkillRank = (level: number) => (level >= 15 ? 4 : level >= 7 ? 3 : 2);

export function classRanks(cls: PfClass | undefined, level: number) {
    const r = { perception: cls?.perception ?? 0, fortitude: cls?.saves.fortitude ?? 0, reflex: cls?.saves.reflex ?? 0, will: cls?.saves.will ?? 0 };
    for (const f of cls?.features ?? []) {
        if (f.level > level) continue;
        for (const key of Object.keys(r) as (keyof typeof r)[]) r[key] = Math.max(r[key], f.ranks[key] ?? 0);
    }
    return r;
}

// Number of skills trained freely at level 1: class value + INT modifier at level 1.
export const freeSkillCount = (build: Build, o: Origins) =>
    Math.max(0, (o.cls?.additionalSkills ?? 0) + abilityMods(build, o, 1).mods.INT);

// Skills trained at level 1 before the free picks: background, class, class choice sets.
export function grantedSkills(build: Build, o: Origins): string[] {
    const choices = (o.cls?.skillChoices ?? []).map((opts, i) => {
        const k = build.skills.choice?.[i];
        return k && opts.includes(k) ? k : null;
    });
    return [...new Set([...(o.background?.skills ?? []), ...(o.cls?.skills ?? []), ...choices.filter((k): k is string => !!k)])];
}

// Free level-1 picks still valid: not already granted, no repeats, within the allowed count
// (a background change can make an old pick redundant without costing a slot).
export function freePicks(build: Build, o: Origins): string[] {
    const granted = grantedSkills(build, o);
    return [...new Set(build.skills.free ?? [])]
        .filter((k): k is string => !!k && !granted.includes(k))
        .slice(0, freeSkillCount(build, o));
}

export function skillRanks(build: Build, o: Origins, level: number): Record<string, number> {
    const ranks: Record<string, number> = {};
    const granted = grantedSkills(build, o);
    granted.forEach(k => { ranks[k] = 1; });
    freePicks(build, o).forEach(k => { ranks[k] = 1; });
    for (const l of o.cls?.skillIncreaseLevels ?? []) {
        const k = build.skills[String(l)]?.[0];
        if (l > level || !k) continue;
        const r = ranks[k] ?? 0;
        if (r < maxSkillRank(l)) ranks[k] = r + 1;
    }
    return ranks;
}

export const canIncrease = (rank: number, level: number) => rank < maxSkillRank(level);

// ---- Feats ----------------------------------------------------------------------------------

export const CATEGORY_ORDER: FeatCategory[] = ['ancestry', 'class', 'skill', 'general'];
export type FeatSlot = { key: string; category: FeatCategory; level: number };

export function featSlots(cls: PfClass | undefined, level: number): FeatSlot[] {
    if (!cls) return [];
    return CATEGORY_ORDER.flatMap(category =>
        (cls.featLevels[category] ?? []).filter(l => l <= level).map(l => ({ key: `${category}-${l}`, category, level: l })),
    ).sort((a, b) => a.level - b.level || CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category));
}

export const parseSlot = (key: string): FeatSlot => {
    const [category, level] = key.split('-');
    return { key, category: category as FeatCategory, level: Number(level) };
};

// Feats that fit a slot: right category and level; ancestry feats of the ancestry or heritage; class feats
// of the class or an archetype; general slots also take skill feats.
export function featsForSlot(slot: FeatSlot, o: Origins, feats: Feat[]): Feat[] {
    const tags = [o.ancestry?.slug, o.heritage?.slug].filter(Boolean) as string[];
    return feats.filter(f => {
        if (f.level > slot.level) return false;
        switch (slot.category) {
            case 'ancestry': return f.category === 'ancestry' && f.traits.some(t => tags.includes(t));
            case 'class': return f.category === 'class' && (f.traits.includes(o.cls?.slug ?? '-') || f.traits.includes('archetype'));
            case 'skill': return f.category === 'skill';
            case 'general': return f.category === 'general' || f.category === 'skill';
        }
    });
}

// ---- Prerequisites --------------------------------------------------------------------------

export type PrereqContext = { mods: Record<StatKey, number>; skills: Record<string, number>; featNames: Set<string> };
export type PrereqCheck = { text: string; status: 'met' | 'unmet' | 'unknown' };

const RANK_WORDS: Record<string, number> = { trained: 1, expert: 2, master: 3, legendary: 4 };
const RANK_FR = ['', 'qualifié', 'expert', 'maître', 'légendaire'];
const SKILL_EN: Record<string, string> = {
    acrobatics: 'acrobaties', arcana: 'arcanes', athletics: 'athletisme', crafting: 'artisanat', deception: 'duperie',
    diplomacy: 'diplomatie', intimidation: 'intimidation', medicine: 'medecine', nature: 'nature', occultism: 'occultisme',
    performance: 'representation', religion: 'religion', society: 'societe', stealth: 'discretion', survival: 'survie', thievery: 'vol',
};
const ABILITY_EN: Record<string, StatKey> = { strength: 'FOR', dexterity: 'DEX', constitution: 'CON', intelligence: 'INT', wisdom: 'SAG', charisma: 'CHA' };
const skillLabel = (k: string) => skillList.find(s => s.key === k)?.label ?? k;

// One prerequisite part ("master in Crafting", "Quick Repair", "Strength +2", …). Unrecognised text stays English.
export function checkPrereqPart(part: string, ctx: PrereqContext, frName: (en: string) => string | undefined): PrereqCheck {
    const rank = /^(trained|expert|master|legendary) in (.+)$/i.exec(part);
    if (rank) {
        const need = RANK_WORDS[rank[1].toLowerCase()];
        const items = rank[2].split(/\s*(?:,|\band\b|\bor\b)\s*/i).filter(Boolean);
        const lores = items.filter(s => / lore$/i.test(s)); // Lore skills are free-form: cannot be checked
        const keys = items.filter(s => !lores.includes(s)).map(s => SKILL_EN[s.toLowerCase()]);
        if (keys.some(k => !k)) return { text: part, status: 'unknown' };
        const any = /\bor\b/i.test(rank[2]);
        const ok = (k: string) => (ctx.skills[k] ?? 0) >= need;
        const status = any
            ? (keys.some(ok) ? 'met' : lores.length ? 'unknown' : 'unmet')
            : (!keys.every(ok) ? 'unmet' : lores.length ? 'unknown' : 'met');
        return { text: `${RANK_FR[need]} en ${[...keys.map(skillLabel), ...lores].join(any ? ' ou ' : ' et ')}`, status };
    }
    const ability = /^(strength|dexterity|constitution|intelligence|wisdom|charisma) \+?(\d)$/i.exec(part);
    if (ability) {
        const k = ABILITY_EN[ability[1].toLowerCase()];
        return { text: `${k} +${ability[2]}`, status: ctx.mods[k] >= Number(ability[2]) ? 'met' : 'unmet' };
    }
    const fr = frName(part.toLowerCase());
    if (fr) return { text: fr, status: ctx.featNames.has(part.toLowerCase()) ? 'met' : 'unmet' };
    return { text: part, status: 'unknown' };
}

// Split "master in Crafting, Quick Repair" into its requirements, but keep skill lists
// ("expert in Acrobatics, Athletics, or Thievery") together.
export function splitPrereq(p: string): string[] {
    const parts: string[] = [];
    for (const raw of p.split(/\s*[;,]\s*/)) {
        const piece = raw.trim();
        if (!piece) continue;
        const bare = piece.replace(/^(or|and) /i, '').toLowerCase();
        const prev = parts[parts.length - 1];
        const listItem = SKILL_EN[bare] || / lore$/.test(bare) || /^(or|and) /i.test(piece);
        if (prev && listItem && /^(trained|expert|master|legendary) in /i.test(prev)) parts[parts.length - 1] = `${prev}, ${piece}`;
        else parts.push(piece);
    }
    return parts;
}

export function checkPrereqs(feat: Feat, ctx: PrereqContext, frName: (en: string) => string | undefined): PrereqCheck[] {
    return feat.prerequisites.flatMap(splitPrereq).map(p => checkPrereqPart(p, ctx, frName));
}

export const prereqStatus = (checks: PrereqCheck[]): PrereqCheck['status'] =>
    checks.some(c => c.status === 'unmet') ? 'unmet' : checks.some(c => c.status === 'unknown') ? 'unknown' : 'met';

// State used to check prerequisites for a slot: abilities and skills at that level, feats from earlier levels.
export function prereqContext(c: Character, o: Origins, feats: Feat[], level: number): PrereqContext {
    const featNames = new Set(
        Object.entries(c.build.feats)
            .filter(([key]) => parseSlot(key).level < level)
            .map(([, id]) => feats.find(f => f.id === id)?.nameEn.toLowerCase())
            .filter((n): n is string => !!n),
    );
    return { mods: abilityMods(c.build, o, level).mods, skills: skillRanks(c.build, o, level), featNames };
}

// ---- The sheet as the builder computes it ---------------------------------------------------

// With a class chosen, the builder owns ability scores and ranks; item bonuses stay manual.
export function builtCharacter(c: Character, d: GameData): Character & { built: boolean; maxHp?: number } {
    const o = resolveOrigins(c, d);
    if (!o.cls) return { ...c, built: false };
    const level = c.niveau;
    const { mods } = abilityMods(c.build, o, level);
    const ranks = classRanks(o.cls, level);
    const skills = skillRanks(c.build, o, level);
    const withRank = (stored: { bonusEquip: number } | undefined, r: number) => ({ bonusEquip: stored?.bonusEquip ?? 0, mastery: rankToMastery(r) });
    return {
        ...c,
        built: true,
        stats: mods,
        perception: withRank(c.perception, ranks.perception),
        saves: { vigueur: withRank(c.saves.vigueur, ranks.fortitude), reflexes: withRank(c.saves.reflexes, ranks.reflex), volonte: withRank(c.saves.volonte, ranks.will) },
        skills: Object.fromEntries(skillList.map(s => [s.key, withRank(c.skills[s.key], skills[s.key] ?? 0)])),
        lores: [
            ...(o.background?.lores ?? []).map(name => ({ id: `bg:${name}`, name, mastery: 'qualifié' as MasteryRank, bonusEquip: 0 })),
            ...c.lores,
        ],
        maxHp: (o.ancestry?.hp ?? 0) + (o.cls.hp + mods.CON) * level,
    };
}
