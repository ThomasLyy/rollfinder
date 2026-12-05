import {
    BoxGeometry, BufferGeometry, DodecahedronGeometry, Float32BufferAttribute, IcosahedronGeometry,
    Matrix4, OctahedronGeometry, Quaternion, TetrahedronGeometry, Vector3,
} from 'three';
import { DetailedRoll } from '../types/dice';

// One die on the table. A d100 is thrown as two d10: tens ("00"–"90") and units ("0"–"9").
export type DieKind = 4 | 6 | 8 | 10 | 12 | 20 | 'tens' | 'units';
export interface ThrownDie { kind: DieKind; label: string }

export function diceOf(rolls: DetailedRoll[]): ThrownDie[] {
    return rolls.flatMap((r): ThrownDie[] => {
        if (r.sides === 100) {
            const tens = Math.floor(r.value / 10) % 10;
            return [{ kind: 'tens', label: tens === 0 ? '00' : `${tens}0` }, { kind: 'units', label: String(r.value % 10) }];
        }
        return [{ kind: r.sides as DieKind, label: String(r.value) }];
    });
}

export interface Face {
    label: string;
    center: Vector3;
    normal: Vector3; // outward
    up: Vector3;     // in the face plane: the top of the number
    inradius: number; // room for the number
}

// Pentagonal trapezohedron (d10): two apexes and a zigzag ring of 10 vertices, 10 kite faces.
function d10Geometry(): BufferGeometry {
    const a = 0.12; // ring zigzag height
    const ring = Array.from({ length: 10 }, (_, i) => {
        const t = (i * Math.PI) / 5;
        return new Vector3(Math.cos(t), Math.sin(t), i % 2 ? -a : a);
    });
    // Apex height that makes each kite flat: the plane through U0, L1, U2 crosses the z axis there.
    const [u0, l1, u2] = [ring[0], ring[1], ring[2]];
    const n = new Vector3().subVectors(l1, u0).cross(new Vector3().subVectors(u2, u0));
    const h = n.dot(u0) / n.z;
    const top = new Vector3(0, 0, h), bottom = new Vector3(0, 0, -h);
    const tris: Vector3[] = [];
    for (let i = 0; i < 10; i += 2) {
        const [u, l, u2b] = [ring[i], ring[(i + 1) % 10], ring[(i + 2) % 10]];
        tris.push(top, u, l, top, l, u2b); // upper kite
        const [l0, uu, l2] = [ring[(i + 1) % 10], ring[(i + 2) % 10], ring[(i + 3) % 10]];
        tris.push(bottom, l2, uu, bottom, uu, l0); // lower kite
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(tris.flatMap(v => [v.x, v.y, v.z]), 3));
    g.scale(0.9 / h, 0.9 / h, 0.9 / h).rotateX(Math.PI / 2); // apexes along y, ~same size as the others
    g.computeVertexNormals();
    return g;
}

export function dieGeometry(kind: DieKind): BufferGeometry {
    switch (kind) {
        case 4: return new TetrahedronGeometry(1.15);
        case 6: return new BoxGeometry(1.25, 1.25, 1.25).toNonIndexed();
        case 8: return new OctahedronGeometry(1);
        case 12: return new DodecahedronGeometry(1);
        case 20: return new IcosahedronGeometry(1);
        default: return d10Geometry();
    }
}

function labelsFor(kind: DieKind, count: number): string[] {
    const v = Array.from({ length: count }, (_, i) => i + 1);
    if (kind === 'units') return v.map(x => String(x % 10));
    if (kind === 'tens') return v.map(x => (x % 10 === 0 ? '00' : `${x % 10}0`));
    return v.map(String);
}

// The flat faces of a die (coplanar triangles merged), numbered so opposite faces add up like on a real die.
export function dieFaces(kind: DieKind, geo: BufferGeometry): Face[] {
    const pos = geo.getAttribute('position');
    const groups: { normal: Vector3; verts: Vector3[] }[] = [];
    for (let i = 0; i < pos.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => new Vector3().fromBufferAttribute(pos, i + k));
        const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize();
        let g = groups.find(f => f.normal.dot(normal) > 0.999);
        if (!g) groups.push(g = { normal, verts: [] });
        for (const v of [a, b, c]) if (!g.verts.some(w => w.distanceTo(v) < 1e-4)) g.verts.push(v);
    }
    const faces = groups.map(({ normal, verts }) => {
        const center = verts.reduce((s, v) => s.add(v), new Vector3()).divideScalar(verts.length);
        if (normal.dot(center) < 0) normal.negate();
        const far = verts.reduce((best, v) => (v.distanceTo(center) > best.distanceTo(center) ? v : best));
        // Square faces: number squared up to an edge. Others: pointing at a corner (the far tip of a d10 kite).
        const toward = kind === 6 ? new Vector3().addVectors(verts[0], verts.find(v => Math.abs(v.distanceTo(verts[0]) - 1.25) < 1e-3)!).multiplyScalar(0.5) : far;
        const up = new Vector3().subVectors(toward, center).projectOnPlane(normal).normalize();
        const minR = Math.min(...verts.map(v => v.distanceTo(center)));
        const inradius = kind === 6 ? 0.625 : minR * Math.cos(Math.PI / verts.length);
        return { label: '', center, normal, up, inradius };
    });

    const labels = labelsFor(kind, faces.length);
    const order: Face[] = [];
    for (const f of faces) {
        if (order.includes(f)) continue;
        order.push(f);
        const opp = faces.find(g => !order.includes(g) && g.normal.dot(f.normal) < -0.999);
        if (opp) order.push(opp);
    }
    // order = [f1, opposite of f1, f2, opposite of f2…]: give them 1, n, 2, n-1…
    order.forEach((f, i) => { f.label = labels[i % 2 ? faces.length - 1 - (i >> 1) : i >> 1]; });
    return faces;
}

// Rotation that turns `face` toward the camera (+z) with its number upright (+y).
export function restingRotation(face: Face): Quaternion {
    const right = new Vector3().crossVectors(face.up, face.normal);
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, face.up, face.normal)).invert();
}
