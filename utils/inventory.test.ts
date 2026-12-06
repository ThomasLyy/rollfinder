import { expect, test } from '@jest/globals';
import { bulkLimits, bulkText, totalBulk } from './inventory';

const item = (bulk: number, qty = 1) => ({ id: 'x', name: 'x', bulk, qty });

test('bulk: light items add up by ten, text shows whole and light', () => {
    expect(totalBulk([item(0.1, 3), item(1, 2), item(0)])).toBe(2.3);
    expect(totalBulk([item(0.1, 10)])).toBe(1);
    expect(bulkText(2.3)).toBe('2 + 3 L');
    expect(bulkText(0.1)).toBe('L');
    expect(bulkText(3)).toBe('3');
    expect(bulkText(0)).toBe('—');
    expect(bulkLimits(2)).toEqual({ encumbered: 7, max: 12 });
});
