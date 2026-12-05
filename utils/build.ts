// Character builder rules (PF2e Remaster): ability boosts, skill training and increases, class and feat
// proficiency progression, feat slots, feat effects and prerequisites. Pure: game data is passed in.
import type { Ancestry, Background, Feat, FeatCategory, FeatEffect, Heritage, PfClass, RankSteps } from '../scripts/pf2-transform';
import { skillKey } from '../scripts/pf2-transform';
import {
    armorCategories, Build, Character, MasteryRank, masteryRanks, StatKey, skillList, statList, weaponCategories,
} from '../types/character';
import { proficiencyBonus } from './rules';
import { getLang, nameOf, t } from '../lib/i18n';
import { CLASS_TRADITION, defaultSlots } from './spells';

export type FeatEffects = Record<string, FeatEffect[]>; // feat id -> effects
export type GameData = { ancestries: Ancestry[]; heritages: Heritage[]; backgrounds: Background[]; classes: PfClass[]; effects: FeatEffects };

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
export function boostSlots(source: string, o: Origins, build: Build): StatKey[][] {
    if (source === 'ancestry') return !o.ancestry ? [] : build.altAncestry ? [STATS, STATS] : o.ancestry.boosts;
    if (source === 'background') return o.background?.boosts ?? [];
    if (source === 'class') return o.cls ? [o.cls.keyAbility] : [];
    const level = Number(source);
    if (build.variants?.gradualBoosts && level > 1) {
        // Not an ability already boosted earlier in the same group of four levels.
        const taken = new Set<StatKey | null>();
        for (let l = level - ((level - 2) % 5); l < level; l++) taken.add(chosenBoosts(build, String(l), o)[0]);
        return [STATS.filter(k => !taken.has(k))];
    }
    return [STATS, STATS, STATS, STATS]; // level 1 free boosts and levels 5/10/15/20
}

// The valid choice for each slot: forced when a slot has one option, dropped when illegal or repeated.
export function chosenBoosts(build: Build, source: string, o: Origins): (StatKey | null)[] {
    const picks = build.boosts[source] ?? [];
    const used = new Set<StatKey>();
    return boostSlots(source, o, build).map((options, i) => {
        const k = options.length === 1 ? options[0] : picks[i];
        if (!k || !options.includes(k) || used.has(k)) return null;
        used.add(k);
        return k;
    });
}

// Gradual boosts variant: one boost at each of levels 2-5, 7-10, 12-15, 17-20 instead of four at 5/10/15/20.
const GRADUAL_BOOSTS = [2, 3, 4, 5, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 20];
export const boostLevels = (build: Build) => (build.variants?.gradualBoosts ? GRADUAL_BOOSTS : LEVEL_BOOSTS);

export const boostSources = (level: number, build: Build) =>
    ['ancestry', 'background', 'class', '1', ...boostLevels(build).filter(l => l <= level).map(String)];

// Attribute modifiers at a level. From level 5, a boost to +4 or more is partial: two partials make +1.
export function abilityMods(build: Build, o: Origins, level: number) {
    const mods = Object.fromEntries(STATS.map(k => [k, 0])) as Record<StatKey, number>;
    const partial = new Set<StatKey>();
    if (!build.altAncestry) o.ancestry?.flaws.forEach(k => { mods[k] -= 1; });
    for (const source of boostSources(level, build)) {
        for (const k of chosenBoosts(build, source, o)) {
            if (!k) continue;
            if (Number(source) > 1 && mods[k] >= 4) {
                if (partial.delete(k)) mods[k] += 1; else partial.add(k);
            } else mods[k] += 1;
        }
    }
    return { mods, partial };
}

// Remaster: when the INT modifier goes up, the character becomes trained in one more skill.
export const intIncreasedAt = (build: Build, o: Origins, level: number) =>
    boostLevels(build).includes(level) && abilityMods(build, o, level).mods.INT > abilityMods(build, o, level - 1).mods.INT;

// ---- Feat slots -----------------------------------------------------------------------------

export const CATEGORY_ORDER: FeatCategory[] = ['ancestry', 'class', 'skill', 'general'];
export const featTitle: Record<FeatCategory, string> = {
    ancestry: "Don d'ascendance", class: 'Don de classe', skill: 'Don de compétence', general: 'Don général',
};

// A new ancestry, background or class makes its old feats and options invalid: drop them, the bonus feats
// they granted, and their choices.
export function dropFeats(build: Build, category: 'ancestry' | 'heritage' | 'background' | 'class'): Build {
    const gone = (key: string) => key.split('#')[0].split('-').includes(category);
    const keep = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([k]) => !gone(k)));
    return { ...build, feats: keep(build.feats), choices: keep(build.choices) };
}
// A new pick in a slot makes what hung off the old one invalid: its choices, and the bonus feats it granted
// (keys ending in "-<slot>") with their own choices.
export function dropSlot(build: Build, key: string): Build {
    const gone = (k: string) => k.startsWith(`${key}#`) || k.endsWith(`-${key}`) || k.includes(`-${key}#`);
    const keep = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([k]) => !gone(k)));
    return { ...build, feats: keep(build.feats), choices: keep(build.choices) };
}
// level: highest feat level allowed; at: character level where the slot is gained (differs for bonus feats).
// fixed: the feat or class feature the slot always holds (background feat, class option, class feature).
// archetype: free-archetype slot, archetype feats only.
export type FeatSlot = { key: string; category: FeatCategory; level: number; at: number; parent?: string; fixed?: string; archetype?: boolean };
export const slotFeat = (build: Build, s: FeatSlot): string | undefined => s.fixed ?? build.feats[s.key];

// Class choices (rogue racket, bard muse, cleric doctrine…): the pick is stored in build.choices.
export type ClassChoice = PfClass['choices'][number];
export const classChoiceKey = (c: ClassChoice) => `class-${c.flag}-${c.level}`;
export function chosenOptions(cls: PfClass | undefined, build: Build, level: number) {
    return (cls?.choices ?? []).filter(c => c.level <= level).flatMap(choice => {
        const option = choice.options.find(op => op.id === build.choices[classChoiceKey(choice)]);
        return option ? [{ choice, option }] : [];
    });
}

// "class-2", or "general-1-ancestry-5" for a bonus feat granted by the feat in slot ancestry-5.
export function parseSlot(key: string): FeatSlot {
    const [category, level, ...rest] = key.split('-');
    const parent = rest.length ? rest.join('-') : undefined;
    return { key, category: category as FeatCategory, level: Number(level), at: parent ? parseSlot(parent).at : Number(level), parent };
}

// Feat slots gained by `level`, after the fixed ones: background feats, class features with effects, class options.
export function featSlots(o: Origins, level: number, build: Build, effects: FeatEffects): FeatSlot[] {
    const cls = o.cls;
    if (!cls) return [];
    const fixed = (key: string, category: FeatCategory, at: number, id: string): FeatSlot => ({ key, category, level: at, at, fixed: id });
    const granted = [
        ...(o.heritage ? [fixed('heritage', 'ancestry', 1, o.heritage.id)] : []), // its own effects (Skilled Human…)
        ...(o.heritage?.feats ?? []).map((id, i) => fixed(`heritage-${i}`, 'ancestry', 1, id)),
        ...(o.background?.feats ?? []).map((id, i) => fixed(`background-${i}`, 'skill', 1, id)),
        ...cls.features.flatMap((f, i) => (f.effects?.length && f.level <= level ? [fixed(`class-feature-${i}`, 'class', f.level, f.id)] : [])),
        ...chosenOptions(cls, build, level).map(({ choice, option }) => fixed(classChoiceKey(choice), 'class', choice.level, option.id)),
    ];
    const v = build.variants ?? {};
    const upTo = (levels: number[]) => levels.filter(l => l <= level);
    const base = [
        ...CATEGORY_ORDER.flatMap(category => upTo(cls.featLevels[category] ?? []).map(l => parseSlot(`${category}-${l}`))),
        // Free archetype: an archetype class feat at every even level. Ancestry paragon: more ancestry feats.
        ...(v.freeArchetype ? upTo([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]).map(l => ({ key: `archetype-${l}`, category: 'class' as const, level: l, at: l, archetype: true })) : []),
        ...(v.ancestryParagon ? upTo([1, 3, 7, 11, 15, 19]).map(l => ({ key: `ancestry-p${l}`, category: 'ancestry' as const, level: l, at: l })) : []),
    ].sort((a, b) => a.level - b.level || CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category));
    // Bonus slots follow the feat that grants them (General Training, Natural Ambition…).
    const expand = (s: FeatSlot, depth: number): FeatSlot[] => {
        const grants = (effects[slotFeat(build, s) ?? ''] ?? []).filter(e => e.type === 'grantFeat');
        return [s, ...(depth > 3 ? [] : grants.flatMap(e =>
            expand({ key: `${e.category}-${e.level}-${s.key}`, category: e.category, level: e.level, at: s.at, parent: s.key }, depth + 1)))];
    };
    return [...granted, ...base].flatMap(s => expand(s, 0));
}
export const slotTitle = (s: FeatSlot) =>
    s.archetype ? t("Don d'archétype gratuit") : `${t(featTitle[s.category])}${s.key.startsWith('ancestry-p') ? t(' (parangon)') : ''}`;

// Name of a class feature or class option by id.
export const grantedName = (o: Origins, id: string) => {
    const f = [...(o.heritage ? [o.heritage] : []), ...(o.cls?.features ?? []), ...(o.cls?.choices ?? []).flatMap(c => c.options)].find(f => f.id === id);
    return f && nameOf(f as { name: string; nameEn?: string });
};
export const findSlot =(o: Origins, level: number, build: Build, effects: FeatEffects, key: string) =>
    featSlots(o, level, build, effects).find(s => s.key === key);

// Feats that fit a slot: right category and level; ancestry feats of the ancestry or heritage; class feats
// of the class or an archetype; general slots also take skill feats.
export function featsForSlot(slot: FeatSlot, o: Origins, feats: Feat[]): Feat[] {
    const tags = [o.ancestry?.slug, o.heritage?.slug].filter(Boolean) as string[];
    return feats.filter(f => {
        if (f.level > slot.level) return false;
        switch (slot.category) {
            case 'ancestry': return f.category === 'ancestry' && f.traits.some(t => tags.includes(t));
            case 'class': return f.category === 'class' && (f.traits.includes('archetype') || (!slot.archetype && f.traits.includes(o.cls?.slug ?? '-')));
            case 'skill': return f.category === 'skill';
            case 'general': return f.category === 'general' || f.category === 'skill';
        }
    });
}

// ---- Feat effects ---------------------------------------------------------------------------

export const stepsAt = (steps: RankSteps, level: number) => steps.find(([min]) => level >= min)?.[1] ?? 0;
export const choiceKey = (slot: string, effect: number) => `${slot}#${effect}`;
const TARGET_FR: Record<string, string> = { perception: 'Perception', fortitude: 'Vigueur', reflex: 'Réflexes', will: 'Volonté' };
// Label of a feat-effect target: skill:<key>, perception or a save.
export const targetLabel = (k: string) =>
    t(k.startsWith('skill:') ? skillList.find(s => s.key === k.slice(6))?.label ?? k : TARGET_FR[k] ?? k);

type TakenEffect = { slot: FeatSlot; effect: FeatEffect; index: number };

// Effects of the feats taken in slots gained up to `level`.
export function takenEffects(build: Build, o: Origins, effects: FeatEffects, level: number): TakenEffect[] {
    return featSlots(o, level, build, effects)
        .filter(s => s.at <= level)
        .flatMap(slot => (effects[slotFeat(build, slot) ?? ''] ?? []).map((effect, index) => ({ slot, effect, index })));
}

// Rank upgrades from feats, by target (skill:<key>, perception, fortitude, attack:<cat>, defense:<cat>…).
// Ranks scale with `level`; only feats gained by `upTo` count.
function featRanks(build: Build, list: TakenEffect[], level: number, upTo = level): Record<string, number> {
    const ranks: Record<string, number> = {};
    for (const { slot, effect, index } of list) {
        if (slot.at > upTo) continue;
        let target: string | undefined;
        if (effect.type === 'rank') target = effect.target;
        else if (effect.type === 'rankChoice') {
            const pick = build.choices[choiceKey(slot.key, index)];
            if (pick && effect.options.includes(pick)) target = pick;
        }
        if (target && (effect.type === 'rank' || effect.type === 'rankChoice'))
            ranks[target] = Math.max(ranks[target] ?? 0, stepsAt(effect.steps, level));
    }
    return ranks;
}

// ---- Proficiency ranks (0 untrained … 4 legendary) ------------------------------------------

export const rankToMastery = (r: number): MasteryRank => masteryRanks[Math.max(0, Math.min(4, r))];
const maxSkillRank = (level: number) => (level >= 15 ? 4 : level >= 7 ? 3 : 2);
const ATTACKS: readonly string[] = weaponCategories;
const DEFENSES: readonly string[] = armorCategories;

// Perception, saves, attack:<cat> and defense:<cat> ranks from the class, its features, the chosen class
// options (and the features they bring, e.g. doctrines) and feats.
export function classRanks(cls: PfClass | undefined, level: number, fromFeats: Record<string, number> = {}, build?: Build): Record<string, number> {
    const r: Record<string, number> = {
        perception: cls?.perception ?? 0, fortitude: cls?.saves.fortitude ?? 0, reflex: cls?.saves.reflex ?? 0, will: cls?.saves.will ?? 0,
        classdc: cls ? 1 : 0, spellcasting: cls?.spellcasting ?? 0,
    };
    const attacks = (cls?.attacks ?? {}) as Record<string, unknown>;
    ATTACKS.forEach(k => { r[`attack:${k}`] = typeof attacks[k] === 'number' ? (attacks[k] as number) : 0; });
    DEFENSES.forEach(k => { r[`defense:${k}`] = cls?.defenses?.[k] ?? 0; });
    const up = (key: string, v: number) => { if (key in r) r[key] = Math.max(r[key], v); };
    const options = build ? chosenOptions(cls, build, level).flatMap(({ choice, option }) => [{ ...option, level: choice.level }, ...option.features]) : [];
    for (const f of [...(cls?.features ?? []), ...options]) {
        if (f.level > level) continue;
        // Features key the class DC by the class slug ("fighter": 2 = expert).
        for (const [k, v] of Object.entries(f.ranks)) up(ATTACKS.includes(k) ? `attack:${k}` : DEFENSES.includes(k) ? `defense:${k}` : k === cls?.slug ? 'classdc' : k, v);
    }
    Object.entries(fromFeats).forEach(([k, v]) => up(k, v));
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

// Skill ranks at a level, applying level by level: feats gained, INT-increase training, then the skill increase.
export function skillRanks(build: Build, o: Origins, level: number, effects: FeatEffects = {}): Record<string, number> {
    const ranks: Record<string, number> = {};
    [...grantedSkills(build, o), ...freePicks(build, o)].forEach(k => { ranks[k] = 1; });
    const taken = takenEffects(build, o, effects, level);
    for (let l = 1; l <= level; l++) {
        const fromFeats = featRanks(build, taken.filter(t => t.slot.at === l), level);
        for (const [target, r] of Object.entries(fromFeats)) {
            if (target.startsWith('skill:')) ranks[target.slice(6)] = Math.max(ranks[target.slice(6)] ?? 0, r);
        }
        const intPick = build.skills[`int-${l}`]?.[0];
        if (intPick && intIncreasedAt(build, o, l) && !ranks[intPick]) ranks[intPick] = 1;
        const k = o.cls?.skillIncreaseLevels.includes(l) ? build.skills[String(l)]?.[0] : null;
        if (k && (ranks[k] ?? 0) < maxSkillRank(l)) ranks[k] = (ranks[k] ?? 0) + 1;
    }
    return ranks;
}

export const canIncrease = (rank: number, level: number) => rank < maxSkillRank(level);

// ---- Prerequisites --------------------------------------------------------------------------

export type PrereqContext = { mods: Record<StatKey, number>; skills: Record<string, number>; chosen: Feat[] };
export type PrereqCheck = { text: string; status: 'met' | 'unmet' | 'unknown' };

const RANK_WORDS: Record<string, number> = { trained: 1, expert: 2, master: 3, legendary: 4 };
const RANK_FR = ['', 'qualifié', 'expert', 'maître', 'légendaire'];
const SKILL_EN = skillKey;
const ABILITY_EN: Record<string, StatKey> = { strength: 'FOR', dexterity: 'DEX', constitution: 'CON', intelligence: 'INT', wisdom: 'SAG', charisma: 'CHA' };
const skillLabel = (k: string) => t(skillList.find(s => s.key === k)?.label ?? k);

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
        return { text: t('{rank} en {skills}', { rank: t(RANK_FR[need]), skills: [...keys.map(skillLabel), ...lores].join(any ? t(' ou ') : t(' et ')) }), status };
    }
    const ability = /^(strength|dexterity|constitution|intelligence|wisdom|charisma) \+?(\d)$/i.exec(part);
    if (ability) {
        const k = ABILITY_EN[ability[1].toLowerCase()];
        return { text: `${t(k)} +${ability[2]}`, status: ctx.mods[k] >= Number(ability[2]) ? 'met' : 'unmet' };
    }
    const fr = frName(part.toLowerCase());
    if (fr) return { text: getLang() === 'en' ? part : fr, status: ctx.chosen.some(f => f.nameEn.toLowerCase() === part.toLowerCase()) ? 'met' : 'unmet' };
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

// Archetype rule: before another dedication, take two other feats from each archetype already started.
export function dedicationChecks(feat: Feat, chosen: Feat[]): PrereqCheck[] {
    if (!feat.traits.includes('dedication')) return [];
    return chosen
        .filter(d => d.traits.includes('dedication') && d.id !== feat.id)
        .map(d => {
            const n = chosen.filter(f => f.id !== d.id && f.traits.includes('archetype')
                && f.prerequisites.some(p => p.toLowerCase().includes(d.nameEn.toLowerCase()))).length;
            return { text: t("2 dons de l'archétype {name} ({n}/2)", { name: nameOf(d), n: Math.min(n, 2) }), status: n >= 2 ? 'met' : 'unmet' } as PrereqCheck;
        });
}

export function checkPrereqs(feat: Feat, ctx: PrereqContext, frName: (en: string) => string | undefined): PrereqCheck[] {
    return [...feat.prerequisites.flatMap(splitPrereq).map(p => checkPrereqPart(p, ctx, frName)), ...dedicationChecks(feat, ctx.chosen)];
}

export const prereqStatus = (checks: PrereqCheck[]): PrereqCheck['status'] =>
    checks.some(c => c.status === 'unmet') ? 'unmet' : checks.some(c => c.status === 'unknown') ? 'unknown' : 'met';

// State used to check prerequisites for a slot: abilities and skills at that level, feats gained earlier.
export function prereqContext(c: Character, o: Origins, feats: Feat[], effects: FeatEffects, slot: FeatSlot): PrereqContext {
    const chosen = featSlots(o, c.niveau, c.build, effects)
        .filter(s => s.at < slot.at || (s.at === slot.at && s.key !== slot.key && (s.key === slot.parent || !!s.fixed)))
        .map(s => feats.find(f => f.id === slotFeat(c.build, s)))
        .filter((f): f is Feat => !!f);
    return { mods: abilityMods(c.build, o, slot.at).mods, skills: skillRanks(c.build, o, slot.at, effects), chosen };
}

// ---- The sheet as the builder computes it ---------------------------------------------------

// Armor class: 10 + DEX (capped by the armor) + proficiency + item bonus.
export function armorClass(dex: number, armor: Character['armor'], level: number): number {
    return 10 + Math.min(dex, armor.dexCap ?? Infinity) + proficiencyBonus(armor.mastery, level) + armor.itemBonus;
}

// With a class chosen, the builder owns ability scores and ranks; item bonuses stay manual.
export function builtCharacter(c: Character, d: GameData): Character & { built: boolean; maxHp?: number; classDc?: number } {
    const o = resolveOrigins(c, d);
    if (!o.cls) return { ...c, built: false };
    const level = c.niveau;
    const { mods } = abilityMods(c.build, o, level);
    const key = chosenBoosts(c.build, 'class', o)[0] ?? o.cls.keyAbility[0] ?? 'FOR';
    const taken = takenEffects(c.build, o, d.effects, level);
    const ranks = classRanks(o.cls, level, featRanks(c.build, taken, level), c.build);
    const skills = skillRanks(c.build, o, level, d.effects);
    const withRank = (stored: { bonusEquip: number } | undefined, r: number) => ({ bonusEquip: stored?.bonusEquip ?? 0, mastery: rankToMastery(r) });
    const featLores = taken.flatMap(({ slot, effect, index }) => {
        const name = effect.type === 'lore' ? c.build.choices[choiceKey(slot.key, index)]?.trim() : '';
        if (!name || effect.type !== 'lore') return [];
        const id = `feat:${slot.key}`;
        return [{ id, name, ...withRank(c.skills[id], stepsAt(effect.steps, level)) }];
    });
    const hpFromFeats = taken.reduce((sum, { effect }) => (effect.type === 'hp' ? sum + effect.perLevel * level + effect.flat : sum), 0);
    return {
        ...c,
        built: true,
        stats: mods,
        perception: withRank(c.perception, ranks.perception),
        saves: { vigueur: withRank(c.saves.vigueur, ranks.fortitude), reflexes: withRank(c.saves.reflexes, ranks.reflex), volonte: withRank(c.saves.volonte, ranks.will) },
        skills: Object.fromEntries(skillList.map(s => [s.key, withRank(c.skills[s.key], skills[s.key] ?? 0)])),
        lores: [
            ...(o.background?.lores ?? []).map(name => ({ id: `bg:${name}`, name, ...withRank(c.skills[`bg:${name}`], 1) })),
            ...featLores,
            ...c.lores,
        ],
        weapons: c.weapons.map(w => {
            const r = ranks[`attack:${w.category}`] ?? 0;
            return { ...w, mastery: rankToMastery(r), specialization: weaponSpecialization(o.cls!, level, r) };
        }),
        armor: { ...c.armor, mastery: rankToMastery(ranks[`defense:${c.armor.category}`] ?? 0) },
        // Drained lowers max HP by level × value.
        maxHp: (o.ancestry?.hp ?? 0) + (o.cls.hp + mods.CON) * level + hpFromFeats - level * (c.play?.conditions.drained ?? 0),
        classDc: 10 + mods[key] + proficiencyBonus(rankToMastery(ranks.classdc), level),
        // Spells use the key attribute and the class's spellcasting rank; the tradition comes from the class when fixed.
        spellcasting: {
            ...c.spellcasting, stat: key, mastery: rankToMastery(ranks.spellcasting),
            tradition: CLASS_TRADITION[o.cls.slug] ?? c.spellcasting.tradition,
            slots: { ...defaultSlots(o.cls.slug, level), ...c.spellcasting.slots },
        },
    };
}

// Weapon specialization: +2/+3/+4 damage at expert/master/legendary, doubled by the greater feature.
export function weaponSpecialization(cls: PfClass, level: number, rank: number): number {
    const [ws, gws] = cls.specialization ?? [0, 0];
    if (!ws || level < ws || rank < 2) return 0;
    return rank * (gws && level >= gws ? 2 : 1);
}
