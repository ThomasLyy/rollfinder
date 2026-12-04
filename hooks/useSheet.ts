import { useMemo } from 'react';
import { gameData } from '../data';
import { builtCharacter, resolveOrigins } from '../utils/build';
import { useCharacters } from './useCharacters';

// The active character as displayed: builder-derived values once a class is chosen.
export function useSheet() {
    const { active } = useCharacters();
    return useMemo(() => builtCharacter(active, gameData), [active]);
}

export function useOrigins() {
    const { active } = useCharacters();
    return useMemo(() => resolveOrigins(active, gameData), [active]);
}
