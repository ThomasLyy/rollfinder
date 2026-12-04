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

export type Attack = Proficiency & {
    name: string;
    stat: "FOR" | "DEX";
};

export type Character = {
    niveau: number;
    stats: Record<StatKey, number>;
    perception: Proficiency;
    saves: Record<string, Proficiency>;
    skills: Record<string, Proficiency>;
    attacks: Attack[];
};

export const untrained: Proficiency = { mastery: "inexpérimenté", bonusEquip: 0 };

export const skillList: { key: string; label: string; carac: StatKey }[] = [
    { key: "acrobaties", label: "Acrobaties", carac: "DEX" },
    { key: "arcanes", label: "Arcanes", carac: "INT" },
    { key: "artisanat", label: "Artisanat", carac: "INT" },
    { key: "athletisme", label: "Athlétisme", carac: "FOR" },
    { key: "lore1", label: "Connaissances 1", carac: "INT" },
    { key: "lore2", label: "Connaissances 2", carac: "INT" },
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

export const newCharacter = (): Character => ({
    niveau: 1,
    stats: { FOR: 0, DEX: 0, CON: 0, INT: 0, SAG: 0, CHA: 0 },
    perception: { ...untrained },
    saves: {},
    skills: {},
    attacks: [1, 2, 3, 4].map(() => ({ ...untrained, name: "", stat: "FOR" as const })),
});
