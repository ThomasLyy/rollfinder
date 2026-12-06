// Colours of the 3D dice (Paramètres): body, numbers and edges. Crimson and gold are the app icon's.
export const DICE_COLORS = {
    crimson: { label: 'Cramoisi', body: '#8B1E13', ink: '#E3BF6A', edge: '#D9B45E' },
    sapphire: { label: 'Saphir', body: '#1F4E8C', ink: '#E8E4D8', edge: '#9DB7DC' },
    emerald: { label: 'Émeraude', body: '#1F6B45', ink: '#E3BF6A', edge: '#9CCBAE' },
    amethyst: { label: 'Améthyste', body: '#5B2A86', ink: '#E8E4D8', edge: '#B79AD6' },
    onyx: { label: 'Onyx', body: '#26262B', ink: '#E3BF6A', edge: '#6B6B75' },
    ivory: { label: 'Ivoire', body: '#E8E0CC', ink: '#2A2118', edge: '#A89A7C' },
} as const;
export type DiceColor = keyof typeof DICE_COLORS;
