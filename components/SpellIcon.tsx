import React from 'react';
import {
    AudioLines, Biohazard, Brain, Droplet, Eye, Flame, Ghost, HeartPulse, Leaf, LucideIcon, Moon, Mountain, Move, PawPrint,
    Skull, Snowflake, Sparkles, Sun, WandSparkles, Waves, Wind, Zap,
} from 'lucide-react-native';
import { useColors } from '../constants/theme';

// A spell's icon from its first telling trait (Foundry's spell art is not ours to ship).
const ICONS: [string, LucideIcon][] = [
    ['healing', HeartPulse], ['vitality', HeartPulse], ['fire', Flame], ['cold', Snowflake], ['electricity', Zap], ['acid', Biohazard],
    ['sonic', AudioLines], ['void', Skull], ['death', Skull], ['mental', Brain], ['emotion', Brain], ['illusion', Eye], ['detection', Eye],
    ['scrying', Eye], ['light', Sun], ['darkness', Moon], ['air', Wind], ['water', Waves], ['earth', Mountain], ['plant', Leaf],
    ['wood', Leaf], ['poison', Droplet], ['spirit', Ghost], ['incorporeal', Ghost], ['summon', PawPrint], ['animal', PawPrint],
    ['teleportation', Move], ['force', Sparkles],
];

export function SpellIcon({ traits, size = 20, color }: { traits: string[]; size?: number; color?: string }) {
    const colors = useColors();
    const Icon = ICONS.find(([t]) => traits.includes(t))?.[1] ?? WandSparkles;
    return <Icon size={size} color={color ?? colors.accent} />;
}
