import { describe, expect, it } from '@jest/globals';
import { Vector3 } from 'three';
import { DieKind, diceOf, dieFaces, dieGeometry, restingRotation } from './diceGeometry';

const kinds: [DieKind, number][] = [[4, 4], [6, 6], [8, 8], [10, 10], [12, 12], [20, 20], ['tens', 10], ['units', 10]];

describe('dieFaces', () => {
    it.each(kinds)('d%s has one face per label, and each lands facing the camera upright', (kind, n) => {
        const faces = dieFaces(kind, dieGeometry(kind));
        expect(faces).toHaveLength(n);
        expect(new Set(faces.map(f => f.label)).size).toBe(n);
        for (const f of faces) {
            const q = restingRotation(f);
            expect(f.normal.clone().applyQuaternion(q).distanceTo(new Vector3(0, 0, 1))).toBeLessThan(1e-6);
            expect(f.up.clone().applyQuaternion(q).distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-6);
        }
    });

    it('numbers opposite faces like a real die (d6: 1 opposite 6)', () => {
        const faces = dieFaces(6, dieGeometry(6));
        const one = faces.find(f => f.label === '1')!;
        const six = faces.find(f => f.label === '6')!;
        expect(one.normal.dot(six.normal)).toBeCloseTo(-1);
    });
});

describe('diceOf', () => {
    it('throws a d100 as tens and units', () => {
        expect(diceOf([{ sides: 100, value: 44 }])).toEqual([{ kind: 'tens', label: '40' }, { kind: 'units', label: '4' }]);
        expect(diceOf([{ sides: 100, value: 100 }])).toEqual([{ kind: 'tens', label: '00' }, { kind: 'units', label: '0' }]);
        expect(diceOf([{ sides: 100, value: 7 }])).toEqual([{ kind: 'tens', label: '00' }, { kind: 'units', label: '7' }]);
        expect(diceOf([{ sides: 20, value: 13 }])).toEqual([{ kind: 20, label: '13' }]);
    });
});
