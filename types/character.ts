import { RollEntry } from './dice';
import { t } from '../lib/i18n';

export type MasteryRank = "inexpérimenté" | "qualifié" | "expert" | "maître" | "légendaire";

export const masteryRanks: MasteryRank[] = ["inexpérimenté", "qualifié", "expert", "maître", "légendaire"];

export const masteryBonus: Record<MasteryRank, number> = {
    "inexpérimenté": 0,
    "qualifié": 2,
    "expert": 4,
    "maître": 6,
    "légendaire": 8,
};

export type StatKey = "FOR" | "DEX" | "CON" | "INT" | "SAG" | "CHA";

export const statList: { key: StatKey; label: string }[] = [
    { key: "FOR", label: "Force" },
    { key: "DEX", label: "Dextérité" },
    { key: "CON", label: "Constitution" },
    { key: "INT", label: "Intelligence" },
    { key: "SAG", label: "Sagesse" },
    { key: "CHA", label: "Charisme" },
];

export type Proficiency = { mastery: MasteryRank; bonusEquip: number };

export const untrained: Proficiency = { mastery: "inexpérimenté", bonusEquip: 0 };

export type Lore = Proficiency & { id: string; name: string };

export const DAMAGE_DICE = [4, 6, 8, 10, 12] as const;
export type DamageDie = (typeof DAMAGE_DICE)[number];
export type DamageStat = 'FOR' | 'demi' | 'aucune'; // full STR (melee/thrown), half (propulsive), none (most ranged)
export const damageTypes = ['contondant', 'perforant', 'tranchant'] as const;
export type DamageType = (typeof damageTypes)[number];

export type Weapon = Proficiency & {
    id: string;
    name: string;
    stat: "FOR" | "DEX";      // attack-roll ability
    category: WeaponCategory; // sets the proficiency when the builder is used
    agile: boolean;
    diceCount: number;        // 1, or 2-4 with striking runes
    die: DamageDie;
    damageStat: DamageStat;
    damageBonus: number;      // rage, etc.
    specialization?: number;  // weapon specialization damage, set by the builder (never stored)
    damageType: DamageType;
    // Damage traits; 0 = trait absent.
    twoHand: 0 | DamageDie;   // deux mains dX
    deadly: 0 | DamageDie;    // mortel dX
    fatal: 0 | DamageDie;     // fatal dX
    forceful: boolean;        // énergique
    backstabber: boolean;     // traître
};

// Builder choices. Keys: boost source ('ancestry' | 'background' | 'class' | '1' | '5' | '10' | '15' | '20'),
// skill pick ('choice' | 'free' | '<level>' for a skill increase), feat slot ('<category>-<level>').
export type Build = {
    boosts: Record<string, (StatKey | null)[]>;
    skills: Record<string, (string | null)[]>;   // also 'int-<level>': skill trained when INT goes up
    feats: Record<string, string>;
    choices: Record<string, string>;             // '<slot>#<effect index>' -> picked target or Lore name
    altAncestry?: boolean;                       // two free ancestry boosts instead of the listed ones (no flaw)
    variants?: { freeArchetype?: boolean; ancestryParagon?: boolean; gradualBoosts?: boolean }; // optional GM rules
};

export const weaponCategories = ['simple', 'martial', 'advanced', 'unarmed'] as const;
export type WeaponCategory = (typeof weaponCategories)[number];
export const armorCategories = ['unarmored', 'light', 'medium', 'heavy'] as const;
export type ArmorCategory = (typeof armorCategories)[number];

export type Armor = {
    name?: string;
    category: ArmorCategory;
    itemBonus: number;        // armor AC bonus + potency rune
    dexCap: number | null;    // null = no cap
    mastery: MasteryRank;     // manual; the builder overrides it
};

export type Character = {
    id: string;
    name: string;
    niveau: number;
    origins: { ancestry?: string; heritage?: string; background?: string; class?: string }; // game-data ids
    build: Build;
    armor: Armor;
    stats: Record<StatKey, number>;
    perception: Proficiency;
    saves: Record<string, Proficiency>;
    skills: Record<string, Proficiency>;
    lores: Lore[];
    weapons: Weapon[];
    shield: Shield | null;
    play: PlayState;
    spellcasting: Spellcasting;
    notes: string; // the player's free text
    inventory: InventoryItem[];
    history: RollEntry[];
};

// A carried item: from the game data (itemId, both names kept) or typed by the player. bulk: per unit, 0.1 = light.
export type InventoryItem = { id: string; itemId?: string; name: string; nameEn?: string; qty: number; bulk: number };

// stat and mastery are set by hand until the builder knows the class. slots: per-rank counts set by hand
// (else the class table); used: slots spent since the last rest.
export type Spellcasting = {
    tradition: string; stat: StatKey; mastery: MasteryRank;
    spells: { id: string; rank: number }[];
    slots: Record<string, number>; used: Record<string, number>;
    focus: { max: number; used: number };
};

export type Shield ={ name?: string; bonus: number; hardness: number; maxHp: number; damage: number };
// What changes during play. HP are stored as damage taken so a new max HP keeps the wounds.
export type PlayState = { damage: number; temp: number; conditions: Record<string, number>; maxHp: number /* when not built */ };

export const skillList: { key: string; label: string; carac: StatKey }[] = [
    { key: "acrobaties", label: "Acrobaties", carac: "DEX" },
    { key: "arcanes", label: "Arcanes", carac: "INT" },
    { key: "artisanat", label: "Artisanat", carac: "INT" },
    { key: "athletisme", label: "Athlétisme", carac: "FOR" },
    { key: "diplomatie", label: "Diplomatie", carac: "CHA" },
    { key: "discretion", label: "Discrétion", carac: "DEX" },
    { key: "duperie", label: "Duperie", carac: "CHA" },
    { key: "intimidation", label: "Intimidation", carac: "CHA" },
    { key: "medecine", label: "Médecine", carac: "SAG" },
    { key: "nature", label: "Nature", carac: "SAG" },
    { key: "occultisme", label: "Occultisme", carac: "INT" },
    { key: "religion", label: "Religion", carac: "SAG" },
    { key: "representation", label: "Représentation", carac: "CHA" },
    { key: "societe", label: "Société", carac: "INT" },
    { key: "survie", label: "Survie", carac: "SAG" },
    { key: "vol", label: "Vol", carac: "DEX" },
];

export const savesList: { key: string; label: string; carac: StatKey }[] = [
    { key: "vigueur", label: "Vigueur", carac: "CON" },
    { key: "reflexes", label: "Réflexes", carac: "DEX" },
    { key: "volonte", label: "Volonté", carac: "SAG" },
];

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const newCharacter = (name = t("Nouveau personnage")): Character => ({
    id: newId(),
    name,
    niveau: 1,
    origins: {},
    build: { boosts: {}, skills: {}, feats: {}, choices: {} },
    armor: { category: 'unarmored', itemBonus: 0, dexCap: null, mastery: 'qualifié' },
    stats: { FOR: 0, DEX: 0, CON: 0, INT: 0, SAG: 0, CHA: 0 },
    perception: { ...untrained },
    saves: {},
    skills: {},
    lores: [],
    weapons: [],
    shield: null,
    play: { damage: 0, temp: 0, conditions: {}, maxHp: 10 },
    spellcasting: { tradition: '', stat: 'INT', mastery: 'inexpérimenté', spells: [], slots: {}, used: {}, focus: { max: 0, used: 0 } },
    notes: '',
    inventory: [],
    history: [],
});

export const newWeapon = (): Weapon => ({
    ...untrained,
    mastery: "qualifié",
    id: newId(),
    name: "",
    stat: "FOR",
    category: 'martial',
    agile: false,
    diceCount: 1,
    die: 6,
    damageStat: 'FOR',
    damageBonus: 0,
    damageType: 'tranchant',
    twoHand: 0,
    deadly: 0,
    fatal: 0,
    forceful: false,
    backstabber: false,
});
