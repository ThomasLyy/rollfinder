// Pure transforms from Foundry pf2e JSON + Pathfinder-fr .htm files to the app's game data.
// Kept free of node: imports so Jest can test it.
import type { StatKey } from '../types/character';

export const statKey: Record<string, StatKey> = { str: 'FOR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'SAG', cha: 'CHA' };

// Foundry skill slugs -> app skill keys (types/character.ts skillList).
export const skillKey: Record<string, string> = {
    acrobatics: 'acrobaties', arcana: 'arcanes', athletics: 'athletisme', crafting: 'artisanat',
    deception: 'duperie', diplomacy: 'diplomatie', intimidation: 'intimidation', medicine: 'medecine',
    nature: 'nature', occultism: 'occultisme', performance: 'representation', religion: 'religion',
    society: 'societe', stealth: 'discretion', survival: 'survie', thievery: 'vol',
};

// fields: the translated header lines ("RangeFR: 9 mètres" → { Range: '9 mètres' }).
export type Fr = { name: string; description: string; arrays?: Record<string, string[]>; fields?: Record<string, string> };

// Pathfinder-fr entry: "Nom: …" header, French HTML between "-- Desc (fr) --" and "-- End desc ---",
// then an optional "Arrays" block of "key: value" lines (e.g. loreEN / loreFR pairs).
export function parseFr(htm: string): Fr {
    const text = htm.replace(/\r\n/g, '\n');
    const name = /^Nom: (.*)$/m.exec(text)?.[1].trim() ?? '';
    const desc = /^-- Desc \(fr\) --\n([\s\S]*?)^-- End desc ---/m.exec(text)?.[1] ?? '';
    const block = /^-+ Arrays -+\n([\s\S]*?)^-{10,}/m.exec(text)?.[1] ?? '';
    const arrays: Record<string, string[]> = {};
    for (const [, k, v] of block.matchAll(/^(\w+): (.*)$/gm)) (arrays[k] ??= []).push(v.trim());
    const fields = Object.fromEntries([...text.matchAll(/^(\w+)FR: (.+)$/gm)].map(([, k, v]) => [k, v.trim()]));
    return { name, description: desc.trim(), ...(Object.keys(arrays).length && { arrays }), ...(Object.keys(fields).length && { fields }) };
}

// Foundry i18n key for a trait slug: "half-elf" -> "TraitHalfElf".
export const traitKey = (slug: string) => 'Trait' + slug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('');

const entities: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—', hellip: '…' };

// Foundry HTML with enrichers -> readable plain text with paragraph breaks.
// shortcut: enrichers without a {label} keep only their first argument; render them properly if text quality matters.
// Foundry's action glyph letters → the action costs components/ActionCost draws ("1", "reaction", "1 to 3"…).
const GLYPHS: Record<string, string> = { '1': '1', a: '1', '2': '2', d: '2', '3': '3', t: '3', r: 'reaction', f: 'free', '1-3': '1 to 3' };

// Action glyphs become ⟨cost⟩ markers (components/Description draws them as icons); unknown ones are dropped.
export function htmlToText(html: string): string {
    return html
        .replace(/<span[^>]*\baction-glyph\b[^>]*>([^<]*)<\/span>/gi, (_, g: string) => {
            const cost = GLYPHS[g.toLowerCase().replace(/\s|–/g, m => (m === '–' ? '-' : ''))];
            return cost ? `⟨${cost}⟩` : '';
        })
        .replace(/<p>\s*(<em>)?\s*@UUID\[Compendium\.pf2e\.journals[^\]]*\](\{[^}]*\})?\s*(<\/em>)?\s*<\/p>/g, '') // lone link to a Foundry journal page
        .replace(/\[\[\/\w+ ([^\]]*)\]\](?:\{([^}]*)\})?/g, (_, roll, label) => label ?? roll.split(/\s#/)[0])
        .replace(/@\w+\[([^\]]*)\](?:\{([^}]*)\})?/g, (_, arg: string, label) =>
            label ?? (arg.includes('Compendium.') ? arg.split('.').pop()! : arg.split('|')[0].replace(/^\w+:/, '')))
        .replace(/<li[^>]*>/gi, '• ')
        .replace(/<\/(p|li|h\d|div|ul|ol|tr)>|<br\s*\/?>|<hr\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&(#\d+|\w+);/g, (m, e: string) => e[0] === '#' ? String.fromCharCode(Number(e.slice(1))) : entities[e] ?? m)
        .replace(/[ \t]+/g, ' ')
        .replace(/ *\n */g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

const boostList = (boosts: Record<string, { value: string[] }> | undefined): StatKey[][] =>
    Object.values(boosts ?? {}).map(b => b.value.map(v => statKey[v])).filter(b => b.length > 0);

// Pathfinder-fr has not translated it yet: the description is the English one.
const enOnly = (fr: Fr | undefined): { enOnly?: true } => (fr?.description ? {} : { enOnly: true });

const common = (doc: any, fr: Fr | undefined) => ({
    id: doc._id as string,
    name: fr?.name || doc.name,
    nameEn: doc.name as string,
    rarity: doc.system.traits?.rarity ?? 'common',
    source: doc.system.publication?.title ?? '',
    description: htmlToText(fr?.description || doc.system.description?.value || ''),
    ...enOnly(fr),
});

export const isRemaster = (doc: any) => doc.system?.publication?.remaster === true;

// language: French name of a language slug.
export function toAncestry(doc: any, slug: string, fr?: Fr, language: (slug: string) => string = l => l) {
    const s = doc.system;
    return {
        ...common(doc, fr), slug,
        hp: s.hp as number, speed: s.speed as number,
        size: (s.size ?? 'med') as string,     // tiny, sm, med, lg
        vision: (s.vision ?? 'normal') as string, // normal, low-light-vision, darkvision
        languages: ((s.languages?.value ?? []) as string[]).map(language),
        extraLanguages: (s.additionalLanguages?.count ?? 0) as number, // plus the INT modifier
        boosts: boostList(s.boosts), // a slot with all 6 abilities is a free boost
        flaws: boostList(s.flaws).flat(),
        traits: (s.traits?.value ?? []) as string[],
    };
}

// feats: feat id by Foundry reference (id or English name).
export function toHeritage(doc: any, slug: string, fr?: Fr, feats: (ref: string) => string | undefined = () => undefined) {
    return {
        ...common(doc, fr), slug,
        ancestry: (doc.system.ancestry?.slug ?? null) as string | null, // null = versatile heritage
        effects: featEffects(doc),
        // Feats it always grants (GrantItem of a fixed feat, not a choice).
        feats: (doc.system.rules ?? []).filter((r: any) => r.key === 'GrantItem' && !r.predicate && !flagOf(String(r.uuid)))
            .map((r: any) => feats(refName(r.uuid))).filter((id: string | undefined): id is string => !!id) as string[],
    };
}

export const FEAT_CATEGORIES = ['ancestry', 'class', 'skill', 'general'] as const;
export type FeatCategory = (typeof FEAT_CATEGORIES)[number];

export function toFeat(doc: any, fr?: Fr) {
    const s = doc.system;
    return {
        ...common(doc, fr),
        level: (s.level?.value ?? 1) as number,
        category: s.category as FeatCategory,
        traits: (s.traits?.value ?? []) as string[],
        prerequisites: (s.prerequisites?.value ?? []).map((p: any) => String(p.value).trim()).filter(Boolean) as string[],
        // Foundry: field absent = once, null = unlimited.
        maxTakable: ('maxTakable' in s ? (s.maxTakable === null ? 99 : s.maxTakable) : 1) as number,
        effects: featEffects(doc),
    };
}

const refName = (uuid: unknown) => String(uuid ?? '').split('.').pop() ?? '';

// Class feature: its French name, the proficiency ranks it raises (perception, fortitude, martial, the class
// slug for the class DC, …), the rank effects of its rules and the choices it asks for.
export function toClassFeature(doc: any, fr?: Fr) {
    const s = doc.system;
    const prof = s.subfeatures?.proficiencies ?? {};
    const rules: any[] = s.rules ?? [];
    return {
        ...common(doc, fr),
        level: (s.level?.value ?? 1) as number,
        tags: (s.traits?.otherTags ?? []) as string[],
        ranks: Object.fromEntries(Object.entries(prof).map(([k, v]: [string, any]) => [k, v.rank as number])) as Record<string, number>,
        effects: featEffects(doc),
        // Pick one feature with this tag (rogue racket, bard muse, cleric doctrine…).
        // shortcut: predicated choices (second ikon, second kinetic element) and deities are skipped.
        choices: rules
            .filter(r => r.key === 'ChoiceSet' && r.flag && !r.predicate && Array.isArray(r.choices?.filter))
            .map(r => ({ flag: r.flag as string, tag: /^item:tag:(.+)$/.exec(r.choices.filter.find((f: unknown) => typeof f === 'string' && f.startsWith('item:tag:')) ?? '')?.[1] }))
            .filter((c): c is { flag: string; tag: string } => !!c.tag),
        // Later features it brings: a doctrine lists its First…Final Doctrine features in a flag value.
        grants: rules.flatMap(r => (r.value && typeof r.value === 'object' ? Object.values(r.value) : []))
            .filter((v): v is string => typeof v === 'string' && v.startsWith('Compendium.pf2e.classfeatures.'))
            .map(refName),
    };
}
export type ClassFeatureInfo = ReturnType<typeof toClassFeature>;

// feats: feat id by Foundry reference (id or English name).
export function toBackground(doc: any, fr?: Fr, feats: (ref: string) => string | undefined = () => undefined) {
    const s = doc.system;
    return {
        ...common(doc, fr),
        // shortcut: backgrounds that let the player pick the feat (ChoiceSet) grant nothing here.
        feats: Object.values(s.items ?? {}).map((i: any) => feats(refName(i.uuid))).filter((id): id is string => !!id),
        boosts: boostList(s.boosts),
        skills: (s.trainedSkills?.value ?? []).map((k: string) => skillKey[k] ?? k) as string[],
        // French Lore names come from the translation's loreEN / loreFR pairs.
        lores: (s.trainedSkills?.lore ?? []).map((en: string) => {
            const i = fr?.arrays?.loreEN?.indexOf(en) ?? -1;
            return i >= 0 && fr?.arrays?.loreFR?.[i] ? fr.arrays.loreFR[i] : en;
        }) as string[],
    };
}

// ---- Equipment: mundane weapons, armor and shields -------------------------------------------

const DAMAGE_TYPE: Record<string, string> = { bludgeoning: 'contondant', piercing: 'perforant', slashing: 'tranchant' };
const COINS: [string, string][] = [['pp', 'pp'], ['gp', 'po'], ['sp', 'pa'], ['cp', 'pc']];
const priceText = (p: Record<string, number> = {}) => COINS.filter(([k]) => p[k]).map(([k, fr]) => `${p[k]} ${fr}`).join(' ') || '—';

const item = (doc: any, fr?: Fr) => {
    const s = doc.system;
    return {
        id: doc._id as string, name: fr?.name || (doc.name as string), nameEn: doc.name as string,
        level: (s.level?.value ?? 0) as number, rarity: (s.traits?.rarity ?? 'common') as string,
        price: priceText(s.price?.value), bulk: (s.bulk?.value ?? 0) as number,
        traits: (s.traits?.value ?? []) as string[],
    };
};
// Any other item, for the inventory: gear, consumables, treasure, containers, ammunition.
export const INVENTORY_TYPES = ['equipment', 'consumable', 'treasure', 'backpack', 'ammo'];
export function toItem(doc: any, fr?: Fr) {
    return {
        ...item(doc, fr), type: doc.type as string,
        description: htmlToText(fr?.description || doc.system.description?.value || ''),
        ...enOnly(fr),
    };
}
export type GameItem = ReturnType<typeof toItem>;

// Only base gear is listed: not specific magic items (they name a base item other than themselves, or are
// high level), not bombs.
export const isMundane = (doc: any, slug: string) => {
    const s = doc.system;
    return (s.level?.value ?? 0) <= 2 && (!s.baseItem || s.baseItem === slug) && s.group !== 'bomb'
        && !(s.traits?.value ?? []).some((t: string) => t === 'magical' || t === 'precious');
};

export function toWeapon(doc: any, fr?: Fr) {
    const s = doc.system;
    const base = item(doc, fr);
    const dieTrait = (t: string) => Number(base.traits.find(x => x.startsWith(`${t}-d`))?.slice(t.length + 2)) || 0;
    const ranged = !!s.range;
    return {
        ...base,
        category: s.category as string, group: (s.group ?? '') as string, range: (s.range ?? 0) as number,
        die: Number(String(s.damage?.die ?? 'd4').slice(1)), damageType: DAMAGE_TYPE[s.damage?.damageType] ?? '',
        stat: (ranged || base.traits.includes('finesse') ? 'DEX' : 'FOR') as 'FOR' | 'DEX',
        damageStat: (base.traits.includes('propulsive') ? 'demi' : ranged && !base.traits.some(t => t.startsWith('thrown')) ? 'aucune' : 'FOR') as 'FOR' | 'demi' | 'aucune',
        agile: base.traits.includes('agile'), forceful: base.traits.includes('forceful'), backstabber: base.traits.includes('backstabber'),
        twoHand: dieTrait('two-hand'), deadly: dieTrait('deadly'), fatal: dieTrait('fatal'),
    };
}

export function toArmor(doc: any, fr?: Fr) {
    const s = doc.system;
    return {
        ...item(doc, fr), category: s.category as string, acBonus: (s.acBonus ?? 0) as number, dexCap: (s.dexCap ?? null) as number | null,
        strength: (s.strength ?? null) as number | null, checkPenalty: (s.checkPenalty ?? 0) as number, speedPenalty: (s.speedPenalty ?? 0) as number,
    };
}

export function toShield(doc: any, fr?: Fr) {
    const s = doc.system;
    return { ...item(doc, fr), acBonus: (s.acBonus ?? 0) as number, hardness: (s.hardness ?? 0) as number, hp: (s.hp?.max ?? 0) as number };
}

export type WeaponItem = ReturnType<typeof toWeapon>;
export type ArmorItem = ReturnType<typeof toArmor>;
export type ShieldItem = ReturnType<typeof toShield>;

// ---- Spells -----------------------------------------------------------------------------------

const feetToM = (s: string) => s.replace(/(\d+)(?:-|\s)(?:foot|feet)/gi, (_, n) => `${(Number(n) * 0.3).toLocaleString('fr-FR')} m`);

const AREA_FR: Record<string, string> = {
    burst: 'explosion', emanation: 'émanation', cone: 'cône', line: 'ligne', cube: 'cube', square: 'carré', cylinder: 'cylindre', wall: 'mur',
};

export function toSpell(doc: any, fr?: Fr) {
    const s = doc.system;
    const traits: string[] = s.traits?.value ?? [];
    const h = s.heightening;
    // Heightening names a damage part by its key in `s.damage` (an index or an id); `damage` below is a list, so use the position.
    const parts = Object.keys(s.damage ?? {});
    const formulas = (dmg: any): Record<string, string> =>
        Object.fromEntries(Object.entries(dmg ?? {}).map(([k, v]: [string, any]) =>
            [parts.includes(k) ? String(parts.indexOf(k)) : k, typeof v === 'string' ? v : String(v?.formula ?? '')]));
    return {
        ...common(doc, fr),
        rank: (s.level?.value ?? 1) as number,
        cantrip: traits.includes('cantrip'), focus: traits.includes('focus'),
        traditions: (s.traits?.traditions ?? []) as string[],
        traits,
        actions: String(s.time?.value ?? ''),
        // Pathfinder-fr's translations of the header fields, else the English ones (feet in metres).
        range: fr?.fields?.Range || feetToM(String(s.range?.value ?? '')),
        area: s.area ? `${AREA_FR[s.area.type] ?? s.area.type} ${(s.area.value * 0.3).toLocaleString('fr-FR')} m` : '',
        targets: fr?.fields?.Target || String(s.target?.value ?? ''),
        defense: s.defense?.save ? `${s.defense.save.basic ? 'basique ' : ''}${s.defense.save.statistic}` : traits.includes('attack') ? 'attack' : '',
        duration: fr?.fields?.Duration || `${s.duration?.sustained ? 'maintenu ' : ''}${s.duration?.value ?? ''}`.trim(),
        damage: Object.values(s.damage ?? {}).map((d: any) => ({ formula: String(d.formula), type: String(d.type ?? ''), applyMod: !!d.applyMod })),
        // Interval: add `damage` every `interval` ranks. Fixed: damage formulas replaced from a rank on.
        heighten: h?.type === 'interval' ? { interval: h.interval as number, damage: formulas(h.damage) }
            : h?.type === 'fixed' ? { fixed: Object.fromEntries(Object.entries(h.levels ?? {}).filter(([, v]: [string, any]) => v.damage).map(([r, v]: [string, any]) => [r, formulas(v.damage)])) as Record<string, Record<string, string>> }
            : undefined,
    };
}
export type Spell = ReturnType<typeof toSpell>;

// ---- Feat effects: the subset of Foundry rule elements the app can apply ----------------------

// Rank value by character level: [[minLevel, rank], …], highest minLevel first.
export type RankSteps = [number, number][];
export type FeatEffect =
    | { type: 'rank'; target: string; steps: RankSteps }                 // fixed upgrade, e.g. skill:athletisme
    | { type: 'rankChoice'; options: string[]; steps: RankSteps }        // player picks the target
    | { type: 'lore'; steps: RankSteps }                                 // player names a Lore skill
    | { type: 'hp'; perLevel: number; flat: number }
    | { type: 'grantFeat'; category: FeatCategory; level: number };      // a bonus feat slot

// "2", or "ternary(gte(@actor.level,15),4,ternary(gte(@actor.level,7),3,2))".
export function parseRankValue(v: unknown): RankSteps | null {
    if (typeof v === 'number') return [[0, v]];
    const s = String(v).replace(/\s/g, '');
    if (/^\d+$/.test(s)) return [[0, Number(s)]];
    const m = /^ternary\(gte\(@actor\.level,(\d+)\),(\d+),(.+)\)$/.exec(s);
    if (!m) return null;
    const rest = parseRankValue(m[3]);
    return rest && [[Number(m[1]), Number(m[2])], ...rest];
}

const ALL_SKILLS = Object.values(skillKey).map(k => `skill:${k}`);

// Foundry actor path -> app target: skill:<key>, perception, fortitude/reflex/will, attack:<cat>, defense:<cat>.
export function pathTarget(path: string): string | null {
    let m = /^system\.skills\.([a-z-]+)\.rank$/.exec(path);
    if (m) return skillKey[m[1]] ? `skill:${skillKey[m[1]]}` : null;
    m = /^system\.saves\.(fortitude|reflex|will)\.rank$/.exec(path);
    if (m) return m[1];
    if (path === 'system.perception.rank') return 'perception';
    m = /^system\.proficiencies\.(attacks|defenses)\.(simple|martial|advanced|unarmed|unarmored|light|medium|heavy)\.rank$/.exec(path);
    if (m) return `${m[1] === 'attacks' ? 'attack' : 'defense'}:${m[2]}`;
    return null;
}

const flagOf = (s: string) => /rulesSelections\.(\w+)/.exec(s)?.[1];

export function featEffects(doc: any): FeatEffect[] {
    const rules: any[] = (doc.system.rules ?? []).filter((r: any) => !r.predicate);
    const choiceSets = new Map(rules.filter(r => r.key === 'ChoiceSet' && r.flag).map(r => [r.flag as string, r]));
    const effects: FeatEffect[] = [];
    if (doc.name === 'Additional Lore') effects.push({ type: 'lore', steps: [[15, 4], [7, 3], [3, 2], [0, 1]] });
    for (const r of rules) {
        const rankPath = typeof r.path === 'string' && (r.path.endsWith('.rank') || /^\{item\|flags\.system\.rulesSelections\.\w+\}$/.test(r.path));
        if (r.key === 'ActiveEffectLike' && r.mode === 'upgrade' && rankPath) {
            const steps = parseRankValue(r.value);
            if (!steps) continue;
            const fixed = pathTarget(r.path);
            if (fixed) { effects.push({ type: 'rank', target: fixed, steps }); continue; }
            const set = choiceSets.get(flagOf(r.path) ?? '');
            if (!set) continue;
            let options: string[] = [];
            if (Array.isArray(set.choices)) // the choices are whole paths (Canny Acumen)
                options = set.choices.map((c: any) => pathTarget(String(c.value))).filter(Boolean);
            else if (set.choices?.config === 'skills' && /^system\.skills\.\{/.test(r.path))
                options = ALL_SKILLS;
            else if (/^system\.saves\.\{/.test(r.path)) options = ['fortitude', 'reflex', 'will'];
            if (options.length) effects.push({ type: 'rankChoice', options, steps });
        } else if (r.key === 'FlatModifier' && r.selector === 'hp') {
            if (r.value === '@actor.level') effects.push({ type: 'hp', perLevel: 1, flat: 0 });
            else if (typeof r.value === 'number') effects.push({ type: 'hp', perLevel: 0, flat: r.value });
        } else if (r.key === 'GrantItem' && flagOf(String(r.uuid))) {
            const raw = choiceSets.get(flagOf(String(r.uuid))!)?.choices?.filter;
            const filter: string[] = Array.isArray(raw) ? raw.filter((f: unknown) => typeof f === 'string') : [];
            const level = Number(/^item:level:(\d+)$/.exec(filter.find(f => /^item:level:\d+$/.test(f)) ?? '')?.[1]);
            const category: FeatCategory | undefined =
                filter.includes('item:category:class') ? 'class'
                : filter.includes('item:category:ancestry') ? 'ancestry'
                : filter.includes('item:trait:general') ? 'general'
                : filter.includes('item:trait:skill') || filter.includes('item:category:skill') ? 'skill' : undefined;
            if (category && level) effects.push({ type: 'grantFeat', category, level });
        }
    }
    return effects;
}

// Fighter-style "Acrobatics or Athletics" picks are ChoiceSet rules whose choices are all skills.
const skillChoiceSets = (rules: any[] = []): string[][] =>
    rules
        .filter(r => r.key === 'ChoiceSet' && Array.isArray(r.choices) && r.choices.length > 1)
        .map(r => r.choices.map((c: any) => c.value))
        .filter((vals: any[]) => vals.every(v => typeof v === 'string' && skillKey[v]))
        .map((vals: string[]) => vals.map(v => skillKey[v]));

// features: class-feature lookup by Foundry id or English name (class items reference either);
// tagged: the features a choice offers.
export function toClass(
    doc: any, slug: string, fr?: Fr,
    features: (ref: string) => ClassFeatureInfo | undefined = () => undefined,
    tagged: (tag: string) => ClassFeatureInfo[] = () => [],
) {
    const s = doc.system;
    const items = Object.values(s.items ?? {}).map((i: any) => ({ level: i.level as number, name: i.name as string, f: features(refName(i.uuid)) }))
        .sort((a, b) => a.level - b.level);
    const brief = (f: ClassFeatureInfo, level = f.level) => ({ id: f.id, level, name: f.name, nameEn: f.nameEn, ranks: f.ranks, effects: f.effects });
    return {
        ...common(doc, fr), slug,
        skillChoices: skillChoiceSets(s.rules),
        features: items.map(({ level, name, f }) => (f ? brief(f, level) : { id: '', level, name, nameEn: name, ranks: {}, effects: [] })),
        choices: items.flatMap(({ level, f }) => (f?.choices ?? []).map(c => ({
            level, flag: c.flag, name: f!.name, nameEn: f!.nameEn,
            options: tagged(c.tag).map(o => ({
                ...brief(o, level), description: o.description,
                features: o.grants.map(features).filter((g): g is ClassFeatureInfo => !!g).map(g => brief(g)),
            })),
        }))).filter(c => c.options.length > 0),
        // Levels of Weapon Specialization and Greater Weapon Specialization (0 = never).
        specialization: [/^(Psychic )?Weapon Specialization$/, /^Greater Weapon Specialization/]
            .map(re => items.find(i => re.test(i.name))?.level ?? 0) as [number, number],
        spellcasting: (s.spellcasting ?? 0) as number, // rank
        hp: s.hp as number,
        keyAbility:(s.keyAbility?.value ?? []).map((k: string) => statKey[k]) as StatKey[],
        perception: s.perception as number, // rank: 0 untrained … 4 legendary
        saves: s.savingThrows as { fortitude: number; reflex: number; will: number },
        skills: (s.trainedSkills?.value ?? []).map((k: string) => skillKey[k] ?? k) as string[],
        additionalSkills: (s.trainedSkills?.additional ?? 0) as number,
        attacks: s.attacks as Record<string, unknown>,
        defenses: s.defenses as Record<string, number>,
        featLevels: {
            ancestry: s.ancestryFeatLevels?.value ?? [], class: s.classFeatLevels?.value ?? [],
            general: s.generalFeatLevels?.value ?? [], skill: s.skillFeatLevels?.value ?? [],
        } as Record<'ancestry' | 'class' | 'general' | 'skill', number[]>,
        skillIncreaseLevels: (s.skillIncreaseLevels?.value ?? []) as number[],
    };
}

export type Ancestry = ReturnType<typeof toAncestry>;
export type Heritage = ReturnType<typeof toHeritage>;
export type Background = ReturnType<typeof toBackground>;
export type PfClass = ReturnType<typeof toClass>;
export type Feat = ReturnType<typeof toFeat>;
