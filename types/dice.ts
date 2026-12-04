export const DICE = [4, 6, 8, 10, 12, 20, 100] as const;
export type DiceType = (typeof DICE)[number];

export interface DetailedRoll {
    value: number;
    sides: number;
}

// One shape for both the free roller and character-sheet checks.
export interface RollEntry {
    id: string;
    timestamp: number;
    label?: string;
    rolls: DetailedRoll[];
    modifier: number;
    total: number;
    kind?: 'check' | 'damage';
    doubled?: boolean; // critical-hit damage
    extraRolls?: DetailedRoll[]; // added after doubling (deadly, fatal)
}
