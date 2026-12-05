import { expect, test } from '@jest/globals';
import {
    abilityMods, armorClass, boostSlots, builtCharacter, checkPrereqs, chosenBoosts, classRanks, dropFeats, dropSlot, FeatEffects, featSlots, featsForSlot,
    GameData, intIncreasedAt, Origins, parseSlot, PrereqContext, skillRanks, splitPrereq, weaponSpecialization,
} from './build';
import { Build, newCharacter, newWeapon } from '../types/character';
import type { Ancestry, Background, Feat, Heritage, PfClass } from '../scripts/pf2-transform';

const ALL = ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'] as const;
const base = { name: '', nameEn: '', rarity: 'common', source: '', description: '' };
const elf = { ...base, id: 'elf', slug: 'elf', hp: 6, speed: 30, boosts: [['DEX'], ['INT'], [...ALL]], flaws: ['CON'], traits: [], size: 'med', vision: 'low-light-vision', languages: [], extraLanguages: 0 } as Ancestry;
const acolyte = { ...base, id: 'aco', boosts: [['INT', 'SAG'], [...ALL]], skills: ['religion'], lores: ['Connaissance du copiste'], feats: [] } as Background;
const fighter = {
    ...base, id: 'fig', slug: 'fighter', hp: 10, keyAbility: ['FOR', 'DEX'], perception: 2, saves: { fortitude: 2, reflex: 2, will: 1 },
    skills: [], skillChoices: [['acrobaties', 'athletisme']], additionalSkills: 3,
    attacks: { simple: 2, martial: 2, advanced: 1, unarmed: 2 }, defenses: { unarmored: 1, light: 1, medium: 1, heavy: 1 },
    featLevels: { ancestry: [1, 5], class: [1, 2], general: [3], skill: [2] }, skillIncreaseLevels: [3, 5, 7],
    features: [{ level: 3, name: 'Bravoure', ranks: { will: 2 } }, { level: 9, name: 'Endurci', ranks: { fortitude: 3 } }, { level: 5, name: 'Maîtrise', ranks: { martial: 3 } }],
} as unknown as PfClass;
const o: Origins = { ancestry: elf, background: acolyte, cls: fighter };
const build = (b: Partial<Build>): Build => ({ boosts: {}, skills: {}, feats: {}, choices: {}, ...b });
const feat = (f: Partial<Feat>) => ({ ...base, id: 'x', category: 'general', level: 1, traits: [], prerequisites: [], maxTakable: 1, effects: [], ...f }) as Feat;

test('boosts: fixed slots forced, repeats and illegal picks dropped', () => {
    expect(chosenBoosts(build({ boosts: { ancestry: [null, null, 'DEX'] } }), 'ancestry', o)).toEqual(['DEX', 'INT', null]);
    expect(chosenBoosts(build({ boosts: { background: ['FOR', 'CHA'] } }), 'background', o)).toEqual([null, 'CHA']);
});

test('alternative ancestry boosts: two free boosts and no flaw', () => {
    const b = build({ altAncestry: true, boosts: { ancestry: ['CON', 'FOR'] } });
    expect(chosenBoosts(b, 'ancestry', o)).toEqual(['CON', 'FOR']);
    expect(abilityMods(b, o, 1).mods).toMatchObject({ CON: 1, FOR: 1, DEX: 0 });
});

test('ability modifiers: flaws, level-1 boosts, partial boosts above +4', () => {
    const b = build({ boosts: { ancestry: [null, null, 'FOR'], background: ['INT', 'FOR'], class: ['FOR'], 1: ['FOR', 'DEX', 'CON', 'SAG'], 5: ['FOR'], 10: ['FOR'] } });
    expect(abilityMods(b, o, 1).mods).toMatchObject({ FOR: 4, DEX: 2, INT: 2, CON: 0, SAG: 1 });
    expect(abilityMods(b, o, 5).mods.FOR).toBe(4); // partial
    expect(abilityMods(b, o, 5).partial.has('FOR')).toBe(true);
    expect(abilityMods(b, o, 10).mods.FOR).toBe(5); // two partials
});

test('class ranks follow class features and feats', () => {
    expect(classRanks(fighter, 1)).toMatchObject({ perception: 2, fortitude: 2, reflex: 2, will: 1, 'attack:martial': 2, 'defense:heavy': 1 });
    expect(classRanks(fighter, 9)).toMatchObject({ fortitude: 3, will: 2, 'attack:martial': 3 });
    expect(classRanks(fighter, 1, { reflex: 3 }).reflex).toBe(3);
});

test('skills: background, class choice, free picks limited by INT, capped increases', () => {
    const b = build({ boosts: { background: ['INT'] }, skills: { choice: ['athletisme'], free: ['religion', 'vol', 'arcanes', 'nature', 'survie', 'societe', 'medecine'], 3: ['vol'], 5: ['vol'], 7: ['vol'] } });
    const r1 = skillRanks(b, o, 1);
    expect(r1).toMatchObject({ religion: 1, athletisme: 1, vol: 1 });
    expect(Object.keys(r1)).toHaveLength(2 + 3 + 2); // granted + 3 + INT (elf +1, background +1)
    expect(skillRanks(b, o, 5).vol).toBe(2); // expert at 3, master not before 7
    expect(skillRanks(b, o, 7).vol).toBe(3);
});

test('INT increase at a boost level trains one more skill', () => {
    const b = build({ boosts: { 5: ['INT'] }, skills: { 'int-5': ['nature'] } });
    expect(intIncreasedAt(b, o, 5)).toBe(true);
    expect(skillRanks(b, o, 4).nature).toBeUndefined();
    expect(skillRanks(b, o, 5).nature).toBe(1);
    expect(intIncreasedAt(build({ boosts: { 5: ['FOR'] } }), o, 5)).toBe(false);
});

const effects: FeatEffects = {
    st: [{ type: 'rankChoice', options: ['skill:vol', 'skill:nature'], steps: [[0, 1]] }],
    canny: [{ type: 'rankChoice', options: ['fortitude', 'reflex', 'will', 'perception'], steps: [[17, 3], [0, 2]] }],
    tough: [{ type: 'hp', perLevel: 1, flat: 0 }],
    gt: [{ type: 'grantFeat', category: 'general', level: 1 }],
    lore: [{ type: 'lore', steps: [[15, 4], [7, 3], [3, 2], [0, 1]] }],
    armor: [{ type: 'rank', target: 'defense:heavy', steps: [[0, 2]] }],
};

test('feat effects: chosen skill, save, lore, HP, bonus feat slot', () => {
    const b = build({
        feats: { 'skill-2': 'st', 'general-3': 'gt', 'general-1-general-3': 'canny', 'ancestry-1': 'tough', 'class-2': 'lore' },
        choices: { 'skill-2#0': 'skill:vol', 'general-1-general-3#0': 'reflex', 'class-2#0': 'Démons' },
    });
    expect(featSlots(o, 3, b, effects).map(s => s.key)).toEqual(['ancestry-1', 'class-1', 'class-2', 'skill-2', 'general-3', 'general-1-general-3']);
    expect(parseSlot('general-1-general-3')).toMatchObject({ category: 'general', level: 1, at: 3 });
    expect(skillRanks(b, o, 1, effects).vol).toBeUndefined();
    expect(skillRanks(b, o, 2, effects).vol).toBe(1);
    const data = { ancestries: [elf], heritages: [], backgrounds: [acolyte], classes: [fighter], effects } as unknown as GameData;
    const c = builtCharacter({ ...newCharacter(), niveau: 3, origins: { ancestry: 'elf', background: 'aco', class: 'fig' }, build: b }, data);
    expect(c.saves.reflexes.mastery).toBe('expert'); // Canny Acumen
    expect(c.lores.find(l => l.name === 'Démons')?.mastery).toBe('expert'); // Additional Lore at 3
    expect(c.maxHp).toBe(6 + (10 - 1) * 3 + 3); // Toughness +level
});

test('changing class drops class feats, the bonus feats they granted and their choices', () => {
    const b = build({ feats: { 'class-1': 'a', 'general-1-class-1': 'b', 'ancestry-1': 'c', 'general-3': 'd' }, choices: { 'general-1-class-1#0': 'x', 'general-3#0': 'y' } });
    expect(dropFeats(b, 'class')).toMatchObject({ feats: { 'ancestry-1': 'c', 'general-3': 'd' }, choices: { 'general-3#0': 'y' } });
});

test('a new pick in a slot drops its choices and the bonus feats it granted, nested too', () => {
    const b = build({
        feats: { 'ancestry-1': 'a', 'class-1-ancestry-1': 'b', 'skill-1-class-1-ancestry-1': 'c', 'ancestry-11': 'd' },
        choices: { 'ancestry-1#0': 'x', 'class-1-ancestry-1#0': 'y', 'ancestry-11#0': 'z' },
    });
    const out = dropSlot(b, 'ancestry-1');
    expect(out.feats).toEqual({ 'ancestry-1': 'a', 'ancestry-11': 'd' });
    expect(out.choices).toEqual({ 'ancestry-11#0': 'z' });
});

test('feat slots and options', () => {
    expect(featSlots(o, 3, build({}), {}).map(s => s.key)).toEqual(['ancestry-1', 'class-1', 'class-2', 'skill-2', 'general-3']);
    const feats = [
        feat({ id: 'a', category: 'ancestry', traits: ['elf'] }),
        feat({ id: 'b', category: 'ancestry', traits: ['dwarf'] }),
        feat({ id: 'c', category: 'class', level: 2, traits: ['archetype'] }),
        feat({ id: 'd', category: 'skill', traits: ['general', 'skill'] }),
    ];
    expect(featsForSlot(parseSlot('ancestry-1'), o, feats).map(f => f.id)).toEqual(['a']);
    expect(featsForSlot(parseSlot('class-2'), o, feats).map(f => f.id)).toEqual(['c']);
    expect(featsForSlot(parseSlot('general-3'), o, feats).map(f => f.id)).toEqual(['d']);
});

test('background feat and class option: fixed slots, ranks, choices, dropped on change', () => {
    const racket = { id: 'mm', level: 1, name: 'Stratège', nameEn: 'Mastermind', description: '', ranks: { medium: 1 }, effects: [],
        features: [{ id: 'd3', level: 3, name: 'Doctrine', ranks: { fortitude: 3 }, effects: [] }] };
    const rogue = { ...fighter, choices: [{ level: 1, flag: 'racket', name: 'Trafic', options: [racket] }] } as unknown as PfClass;
    const bg = { ...acolyte, feats: ['sotc'] };
    const fx: FeatEffects = { sotc: [{ type: 'lore', steps: [[0, 1]] }], mm: [{ type: 'rankChoice', options: ['skill:arcanes', 'skill:nature'], steps: [[0, 1]] }] };
    const oo: Origins = { ...o, background: bg, cls: rogue };
    const b = build({ choices: { 'class-racket-1': 'mm', 'class-racket-1#0': 'skill:nature', 'background-0#0': 'Scribes' } });
    expect(featSlots(oo, 1, b, fx).slice(0, 2)).toMatchObject([{ key: 'background-0', fixed: 'sotc' }, { key: 'class-racket-1', fixed: 'mm' }]);
    expect(skillRanks(b, oo, 1, fx).nature).toBe(1);
    expect(classRanks(rogue, 3, {}, b)).toMatchObject({ 'defense:medium': 1, fortitude: 3 });
    expect(classRanks(rogue, 2, {}, b).fortitude).toBe(2); // doctrine feature not yet
    const data = { ancestries: [elf], heritages: [], backgrounds: [bg], classes: [rogue], effects: fx } as unknown as GameData;
    const c = builtCharacter({ ...newCharacter(), origins: { ancestry: 'elf', background: 'aco', class: 'fig' }, build: b }, data);
    expect(c.lores.map(l => l.name)).toContain('Scribes');
    expect(dropFeats(b, 'background').choices).toEqual({ 'class-racket-1': 'mm', 'class-racket-1#0': 'skill:nature' });
    expect(dropFeats(b, 'class').choices).toEqual({ 'background-0#0': 'Scribes' });
});

test('prerequisites: skill ranks, feats, abilities, unknown text', () => {
    expect(splitPrereq('master in Crafting, Quick Repair')).toEqual(['master in Crafting', 'Quick Repair']);
    expect(splitPrereq('expert in Acrobatics, Athletics, or Thievery')).toEqual(['expert in Acrobatics, Athletics, or Thievery']);
    expect(splitPrereq('Prepare Elemental Medicine; expert in Crafting, Herbalism Lore, or Medicine')).toEqual(['Prepare Elemental Medicine', 'expert in Crafting, Herbalism Lore, or Medicine']);
    const ctx: PrereqContext = { mods: { FOR: 3, DEX: 0, CON: 0, INT: 0, SAG: 0, CHA: 0 }, skills: { artisanat: 3, athletisme: 2 }, chosen: [feat({ nameEn: 'Quick Repair' })] };
    const fr = (en: string) => (en === 'quick repair' ? 'Réparation rapide' : en === 'magical crafting' ? 'Artisanat magique' : undefined);
    const p = (pre: string[]) => feat({ prerequisites: pre });
    expect(checkPrereqs(p(['master in Crafting, Quick Repair']), ctx, fr)).toEqual([
        { text: 'maître en Artisanat', status: 'met' }, { text: 'Réparation rapide', status: 'met' },
    ]);
    expect(checkPrereqs(p(['expert in Acrobatics, Athletics, or Thievery']), ctx, fr)[0].status).toBe('met');
    expect(checkPrereqs(p(['expert in Crafting, Herbalism Lore, or Medicine']), ctx, fr)[0]).toEqual({ text: 'expert en Artisanat ou Médecine ou Herbalism Lore', status: 'met' });
    expect(checkPrereqs(p(['expert in Medicine or Herbalism Lore']), ctx, fr)[0].status).toBe('unknown');
    expect(checkPrereqs(p(['Magical Crafting', 'Strength +4', 'low-light vision']), ctx, fr).map(c => c.status)).toEqual(['unmet', 'unmet', 'unknown']);
});

test('dedication rule: two feats of the current archetype before another dedication', () => {
    const ded = feat({ id: 'd1', name: 'Dévouement A', nameEn: 'A Dedication', traits: ['archetype', 'dedication'] });
    const next = feat({ id: 'd2', traits: ['archetype', 'dedication'] });
    const aFeat = (id: string) => feat({ id, traits: ['archetype'], prerequisites: ['A Dedication'] });
    const ctx = (chosen: Feat[]): PrereqContext => ({ mods: { FOR: 0, DEX: 0, CON: 0, INT: 0, SAG: 0, CHA: 0 }, skills: {}, chosen });
    expect(checkPrereqs(next, ctx([ded, aFeat('x1')]), () => undefined)).toEqual([{ text: "2 dons de l'archétype Dévouement A (1/2)", status: 'unmet' }]);
    expect(checkPrereqs(next, ctx([ded, aFeat('x1'), aFeat('x2')]), () => undefined)[0].status).toBe('met');
});

test('weapon and armor proficiency come from the class when built', () => {
    const data = { ancestries: [elf], heritages: [], backgrounds: [acolyte], classes: [fighter], effects } as unknown as GameData;
    const c = { ...newCharacter(), niveau: 5, origins: { ancestry: 'elf', background: 'aco', class: 'fig' }, weapons: [{ ...newWeapon(), category: 'martial' as const }] };
    const built = builtCharacter({ ...c, armor: { category: 'heavy', itemBonus: 6, dexCap: 0, mastery: 'légendaire' } }, data);
    expect(built.weapons[0].mastery).toBe('maître');
    expect(built.armor.mastery).toBe('qualifié');
    expect(armorClass(2, built.armor, 5)).toBe(10 + 0 + 7 + 6);
    expect(armorClass(3, { category: 'light', itemBonus: 1, dexCap: null, mastery: 'expert' }, 1)).toBe(10 + 3 + 5 + 1);
});

test('heritage: its own choices, bonus feat and granted feats; dropped on change', () => {
    const skilled = { ...base, id: 'sk', slug: 'skilled-human', ancestry: 'human', effects: [], feats: ['glare'] } as unknown as Heritage;
    const fx: FeatEffects = { sk: [{ type: 'rankChoice', options: ['skill:nature'], steps: [[5, 2], [0, 1]] }, { type: 'grantFeat', category: 'general', level: 1 }] };
    const b = build({ choices: { 'heritage#0': 'skill:nature' }, feats: { 'general-1-heritage': 'tough' } });
    const oo: Origins = { ...o, heritage: skilled };
    expect(featSlots(oo, 1, b, fx).map(s => s.key).slice(0, 3)).toEqual(['heritage', 'general-1-heritage', 'heritage-0']);
    expect(skillRanks(b, oo, 5, fx).nature).toBe(2);
    expect(dropFeats(b, 'heritage')).toMatchObject({ feats: {}, choices: {} });
});

test('variant rules: free archetype, ancestry paragon, gradual boosts', () => {
    const v = build({ variants: { freeArchetype: true, ancestryParagon: true } });
    expect(featSlots(o, 3, v, {}).map(s => s.key)).toEqual(['ancestry-1', 'ancestry-p1', 'class-1', 'class-2', 'archetype-2', 'skill-2', 'ancestry-p3', 'general-3']);
    const arch = featSlots(o, 2, v, {}).find(s => s.key === 'archetype-2')!;
    const feats = [feat({ id: 'own', category: 'class', traits: ['fighter'] }), feat({ id: 'ded', category: 'class', level: 2, traits: ['archetype'] })];
    expect(featsForSlot(arch, o, feats).map(f => f.id)).toEqual(['ded']);
    const g = build({ variants: { gradualBoosts: true }, boosts: { 2: ['FOR'], 3: ['FOR'], 4: ['DEX'] } });
    expect(chosenBoosts(g, '3', o)).toEqual([null]); // FOR already boosted in this group
    expect(boostSlots('4', o, g)[0]).not.toContain('FOR');
    expect(chosenBoosts(build({ variants: { gradualBoosts: true }, boosts: { 2: ['FOR'], 7: ['FOR'] } }), '7', o)).toEqual(['FOR']); // new group
    expect(abilityMods(g, o, 4).mods).toMatchObject({ FOR: 1, DEX: 2 });
});

test('class DC and weapon specialization', () => {
    const fig = { ...fighter, specialization: [7, 15], features: [...fighter.features, { level: 11, name: 'Expertise', ranks: { fighter: 2 } }] } as unknown as PfClass;
    expect(weaponSpecialization(fig, 6, 3)).toBe(0);
    expect(weaponSpecialization(fig, 7, 1)).toBe(0); // trained only
    expect(weaponSpecialization(fig, 7, 3)).toBe(3);
    expect(weaponSpecialization(fig, 15, 3)).toBe(6);
    const data = { ancestries: [elf], heritages: [], backgrounds: [acolyte], classes: [fig], effects: {} } as unknown as GameData;
    const c = (niveau: number) => builtCharacter({ ...newCharacter(), niveau, origins: { ancestry: 'elf', background: 'aco', class: 'fig' }, build: build({ boosts: { class: ['FOR'] } }) }, data);
    expect(c(1).classDc).toBe(10 + 1 + 3);
    expect(c(11).classDc).toBe(10 + 1 + 4 + 11);
});

test('builtCharacter derives the sheet only once a class is chosen', () => {
    const data = { ancestries: [elf], heritages: [], backgrounds: [acolyte], classes: [fighter], effects: {} } as unknown as GameData;
    const c = newCharacter();
    expect(builtCharacter(c, data).built).toBe(false);
    const built = builtCharacter({ ...c, niveau: 3, origins: { ancestry: 'elf', background: 'aco', class: 'fig' }, saves: { volonte: { mastery: 'légendaire', bonusEquip: 1 } }, skills: { 'bg:Connaissance du copiste': { mastery: 'inexpérimenté', bonusEquip: 2 } } }, data);
    expect(built.saves.volonte).toEqual({ mastery: 'expert', bonusEquip: 1 }); // rank from class, item bonus kept
    expect(built.lores[0]).toMatchObject({ name: 'Connaissance du copiste', mastery: 'qualifié', bonusEquip: 2 });
    expect(built.maxHp).toBe(6 + (10 - 1) * 3); // elf CON flaw
});
