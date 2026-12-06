// Bulk (PF2e): an item is 0 (negligible), 0.1 (light, "L") or a whole number; 10 light items make 1 Bulk.
import type { InventoryItem } from '../types/character';

// Total in light units, so 0.1 + 0.2 stays exact.
export const totalBulk = (items: InventoryItem[]) => items.reduce((sum, i) => sum + Math.round(i.bulk * 10) * i.qty, 0) / 10;

// "—", "L", "3", "2 + 4 L" — the whole Bulk, then the light items left over.
export function bulkText(bulk: number): string {
    const tenths = Math.round(bulk * 10);
    const whole = Math.floor(tenths / 10), light = tenths % 10;
    if (!tenths) return '—';
    return [whole ? String(whole) : '', light ? `${light > 1 ? light + ' ' : ''}L` : ''].filter(Boolean).join(' + ');
}

// Encumbered above 5 + Strength modifier, can't carry more than 10 + Strength modifier.
export const bulkLimits = (str: number) => ({ encumbered: 5 + str, max: 10 + str });
