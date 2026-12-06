import React, { createContext, useContext, useState } from 'react';
import { Character, newCharacter, newId, newWeapon, statList } from '../types/character';
import { DetailedRoll, RollEntry } from '../types/dice';
import { makeRollEntry } from '../utils/rules';
import { usePersistentState } from './usePersistentState';
import { HISTORY_SIZE } from './useDiceRoller';

type Roster = { characters: Character[]; activeId: string };

const initialRoster = (): Roster => {
    const c = newCharacter();
    return { characters: [c], activeId: c.id };
};

// Fill fields added after a character was saved, and guarantee at least one character.
export function normalizeRoster(saved: any): Roster {
    const list: Character[] = Array.isArray(saved?.characters)
        ? saved.characters.filter((c: any) => c && typeof c === 'object').map((c: any) => ({
            ...newCharacter(), ...c,
            // shortcut: weapons saved before categories existed become 'martial'; the player fixes the others by hand.
            weapons: (c.weapons ?? []).map((w: any) => ({ ...newWeapon(), ...w, name: String(w?.name ?? '') })),
            build: { boosts: {}, skills: {}, feats: {}, choices: {}, ...c.build },
            play: { ...newCharacter().play, ...c.play },
            spellcasting: { ...newCharacter().spellcasting, ...c.spellcasting },
            notes: typeof c.notes === 'string' ? c.notes : '', // a text input given anything else would crash
            inventory: (Array.isArray(c.inventory) ? c.inventory : []).filter((i: any) => i && typeof i.name === 'string').map((i: any) => ({
                ...i, id: String(i.id ?? newId()),
                qty: Number.isFinite(i.qty) ? Math.max(1, Math.round(i.qty)) : 1,
                bulk: Number.isFinite(i.bulk) ? Math.max(0, i.bulk) : 0,
            })),
        }))
        : [];
    if (!list.length) return initialRoster();
    const activeId = list.some(c => c.id === saved.activeId) ? saved.activeId : list[0].id;
    return { characters: list, activeId };
}

// Exported text: the character without its roll history.
export const exportCharacter = (c: Character) => JSON.stringify({ rollfinder: 1, character: { ...c, history: [] } });

const isObj = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
// The fields screens read without checks; pasted text with wrong types would crash them on every launch.
const hasShape = (c: Character) =>
    Number.isInteger(c.niveau) && c.niveau >= 1 && c.niveau <= 20
    && isObj(c.stats) && statList.every(s => Number.isFinite(c.stats[s.key]))
    && [c.lores, c.weapons, c.spellcasting.spells].every(Array.isArray) && [...c.weapons, ...c.lores, ...c.spellcasting.spells].every(isObj)
    && c.lores.every(l => typeof l.id === 'string' && typeof l.name === 'string')
    && [c.build.boosts, c.build.skills].every(r => isObj(r) && Object.values(r).every(Array.isArray))
    && [c.origins, c.build.boosts, c.build.skills, c.build.feats, c.build.choices, c.armor, c.perception, c.saves, c.skills,
        c.play, c.play.conditions, c.spellcasting.slots, c.spellcasting.used, c.spellcasting.focus].every(isObj)
    && (c.shield === null || isObj(c.shield));

// A character from exported text, with a new id; null if the text is not a valid Rollfinder export.
export function importCharacter(text: string): Character | null {
    try {
        const data = JSON.parse(text);
        if (data?.rollfinder !== 1 || !isObj(data.character)) return null;
        const c = normalizeRoster({ characters: [data.character] }).characters[0];
        return hasShape(c) ? { ...c, id: newCharacter().id, name: String(c.name ?? '').slice(0, 40), history: [] } : null;
    } catch { return null; }
}

type Store = {
    characters: Character[];
    active: Character;
    update: (fn: (c: Character) => Character) => void;
    select: (id: string) => void;
    create: (name: string) => void;
    add: (c: Character) => void;
    remove: (id: string) => void;
    roll: (label: string, rolls: DetailedRoll[], modifier: number, opts?: Parameters<typeof makeRollEntry>[3]) => void;
    lastRoll: RollEntry | null;
};

const Ctx = createContext<Store | null>(null);

export function CharactersProvider({ children }: { children: React.ReactNode }) {
    const [roster, setRoster] = usePersistentState<Roster>('rollfinder:roster', initialRoster, normalizeRoster);
    const [lastRoll, setLastRoll] = useState<RollEntry | null>(null);
    const active = roster.characters.find(c => c.id === roster.activeId) ?? roster.characters[0];

    const update: Store['update'] = fn =>
        setRoster(r => ({ ...r, characters: r.characters.map(c => (c.id === r.activeId ? fn(c) : c)) }));

    const store: Store = {
        characters: roster.characters,
        active,
        update,
        select: id => { setRoster(r => ({ ...r, activeId: id })); setLastRoll(null); },
        create: name => {
            const c = newCharacter(name.trim() || undefined);
            setRoster(r => ({ characters: [...r.characters, c], activeId: c.id }));
            setLastRoll(null);
        },
        add: c => {
            setRoster(r => ({ characters: [...r.characters, c], activeId: c.id }));
            setLastRoll(null);
        },
        remove: id => setRoster(r => normalizeRoster({
            characters: r.characters.filter(c => c.id !== id),
            activeId: r.activeId === id ? undefined : r.activeId,
        })),
        roll: (label, rolls, modifier, opts) => {
            const entry = makeRollEntry(rolls, modifier, label, opts);
            setLastRoll(entry);
            update(c => ({ ...c, history: [entry, ...c.history].slice(0, HISTORY_SIZE) }));
        },
        lastRoll,
    };

    return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useCharacters() {
    const store = useContext(Ctx);
    if (!store) throw new Error('useCharacters must be used inside CharactersProvider');
    return store;
}
