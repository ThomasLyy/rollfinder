import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import {
    AmbientLight, BufferGeometry, DirectionalLight, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Matrix4,
    Mesh, MeshStandardMaterial, PerspectiveCamera, Quaternion, Scene, ShapeGeometry, Vector3, WebGLRenderer,
} from 'three';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { DetailedRoll } from '../types/dice';
import { DieKind, Face, diceOf, dieFaces, dieGeometry, restingRotation } from '../utils/diceGeometry';
import { ROLL_DURATION } from '../hooks/useRollAnimation';
import { useSettings } from '../hooks/useSettings';
import { DICE_COLORS } from '../constants/diceColors';

// Shared by every die; recoloured from Paramètres before each render (crimson and gold by default, as the icon).
const body =new MeshStandardMaterial({ color: '#8B1E13', roughness: 0.42, metalness: 0.08, flatShading: true });
const gold = new MeshStandardMaterial({
    color: '#E3BF6A', roughness: 0.3, metalness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
});
const edge = new LineBasicMaterial({ color: '#D9B45E', transparent: true, opacity: 0.7 });
const font = new Font(require('../assets/fonts/spectral-digits.json'));

// One model per kind of die, built on first use and shared by every die of that kind.
const models = new Map<DieKind, { group: Group; faces: Face[] }>();
function model(kind: DieKind) {
    let m = models.get(kind);
    if (m) return m;
    const geo = dieGeometry(kind);
    const faces = dieFaces(kind, geo);
    const group = new Group();
    group.add(new Mesh(geo, body), new LineSegments(new EdgesGeometry(geo, 10), edge));
    for (const f of faces) {
        const text: BufferGeometry = new ShapeGeometry(font.generateShapes(f.label, 1), 4);
        text.computeBoundingBox();
        const bb = text.boundingBox!;
        const [w, h] = [bb.max.x - bb.min.x, bb.max.y - bb.min.y];
        const s = Math.min((f.inradius * 1.05) / h, (f.inradius * 1.35) / w);
        text.translate(-(bb.min.x + w / 2), -(bb.min.y + h / 2), 0).scale(s, s, s);
        // Lay the number flat on its face, its top toward `up`.
        const right = new Vector3().crossVectors(f.up, f.normal);
        text.applyMatrix4(new Matrix4().makeBasis(right, f.up, f.normal).setPosition(f.center.clone().addScaledVector(f.normal, 0.004)));
        group.add(new Mesh(text, gold));
    }
    models.set(kind, m = { group, faces });
    return m;
}

const GAP = 1.25;   // die size + space, in die sizes
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
// Piecewise-linear: value at `t` along the points (k, v).
const track = (t: number, pts: [number, number][]) => {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
        const [k0, v0] = pts[i - 1], [k1, v1] = pts[i];
        if (t <= k1) return v0 + ((t - k0) / (k1 - k0)) * (v1 - v0);
    }
    return pts[pts.length - 1][1];
};

// The dice of a roll in 3D, thrown onto the table: each tumbles in from the left, bounces, and comes to rest with
// the rolled face toward the player. `animate` false shows them at rest. `size` is a die's size in px.
export function Dice3D({ dice, throwId, animate, size }: {
    dice: DetailedRoll[]; throwId: string; animate: boolean; size: number;
}) {
    const [width, setWidth] = useState(0);
    const [gl, setGl] = useState<ExpoWebGLRenderingContext>();
    const renderer = useRef<{ gl: ExpoWebGLRenderingContext; r: WebGLRenderer }>(undefined);
    const diceColor = useSettings()[0].diceColor;

    const thrown = diceOf(dice);
    const perRow = Math.max(1, Math.floor(width / (size * GAP)));
    const rows = Math.ceil(thrown.length / perRow);
    const height = Math.ceil(rows * size * GAP + size * 0.5); // + room to bounce

    useEffect(() => () => renderer.current?.r.dispose(), []);

    useEffect(() => {
        if (!gl || !width) return;
        const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
        if (renderer.current?.gl !== gl) { // a new GL view (size changed): a renderer for its context
            renderer.current?.r.dispose();
            const canvas = (gl as any).canvas ?? {
                width: w, height: h, style: {}, clientHeight: h,
                addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl,
            };
            const r = new WebGLRenderer({ canvas, context: gl as any, alpha: true, antialias: true });
            r.setClearColor(0x000000, 0);
            renderer.current = { gl, r };
        }
        const r = renderer.current.r;
        const look = DICE_COLORS[diceColor];
        body.color.set(look.body);
        gold.color.set(look.ink);
        edge.color.set(look.edge);
        r.setPixelRatio(1);
        r.setSize(w, h, false);

        // Camera placed so a die (2 units across) is `size` px wide on screen.
        const fov = 18, unitPx = size / 2; // narrow: little perspective, so dice at the ends still face the player
        const camera = new PerspectiveCamera(fov, width / height, 0.1, 100);
        camera.position.set(0, 0, height / (2 * unitPx * Math.tan((fov * Math.PI) / 360)));
        const scene = new Scene();
        scene.add(new AmbientLight('#ffffff', 1.1));
        const sun = new DirectionalLight('#fff4e0', 2.4);
        sun.position.set(-3, 5, 8);
        scene.add(sun);

        const step = 2 * GAP, viewW = width / unitPx;
        const dice3d = thrown.map((d, i) => {
            const { group, faces } = model(d.kind);
            const die = group.clone();
            scene.add(die);
            const row = Math.floor(i / perRow), inRow = Math.min(perRow, thrown.length - row * perRow);
            const rest = new Vector3(((i % perRow) - (inRow - 1) / 2) * step, ((rows - 1) / 2 - row) * step - size * 0.25 / unitPx, 0);
            return {
                die, rest,
                final: restingRotation(faces.find(f => f.label === d.label) ?? faces[0]),
                delay: Math.min(0.25, i * 0.06),
                fromX: -viewW / 2 - 1.5 - Math.random() * 2 - rest.x,
                hop: 1.2 + Math.random() * 0.6,
                axis: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() * 0.4).normalize(),
                turns: (2.2 + Math.random() * 1.6) * Math.PI * 2,
            };
        });

        const spin = new Quaternion();
        const place = (p: number) => {
            for (const d of dice3d) {
                const t = Math.max(0, (p - d.delay) / (1 - d.delay)); // die-local time
                d.die.visible = p >= d.delay;
                d.die.position.set(
                    d.rest.x + track(t, [[0, d.fromX], [0.45, d.fromX * 0.2], [0.8, 0]]),
                    d.rest.y + track(t, [[0, d.hop], [0.4, 0], [0.6, d.hop * 0.35], [0.75, 0], [0.86, d.hop * 0.1], [1, 0]]),
                    d.rest.z,
                );
                // Spin around a random axis, slowing to a stop exactly on the rolled face.
                spin.setFromAxisAngle(d.axis, d.turns * (1 - ease(Math.min(1, t / 0.88))));
                d.die.quaternion.copy(d.final).premultiply(spin);
            }
            r.render(scene, camera);
            gl.endFrameEXP();
        };

        if (!animate) { place(1); return () => dice3d.forEach(d => scene.remove(d.die)); }
        const start = Date.now();
        let frame = 0;
        const tick = () => {
            const p = Math.min(1, (Date.now() - start) / ROLL_DURATION);
            place(p);
            if (p < 1) frame = requestAnimationFrame(tick);
        };
        tick();
        return () => { cancelAnimationFrame(frame); dice3d.forEach(d => scene.remove(d.die)); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gl, width, height, throwId, size, animate, diceColor]);

    return (
        <View style={{ alignSelf: 'stretch', height }} onLayout={e => setWidth(Math.round(e.nativeEvent.layout.width))}>
            {width > 0 && <GLView key={`${width}x${height}`} style={{ width, height }} onContextCreate={setGl} />}
        </View>
    );
}
