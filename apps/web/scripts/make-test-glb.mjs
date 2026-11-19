/**
 * Writes public/assets/dev/test-statue.glb: a DEV FIXTURE (not game art) for testing the GLB loader.
 * It is deliberately wrong-sized (3 m tall, centred on its middle) so normalisation is visible, has a
 * "nose" on +Z to check facing, and two node-animation clips named per 09 §3: "idle" and "walk".
 */
import { writeFileSync } from 'node:fs';

function box(w, h, d, [cx, cy, cz]) {
  const x = w / 2, y = h / 2, z = d / 2;
  const faces = [
    [[1, 0, 0], [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z]]],
    [[-1, 0, 0], [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z]]],
    [[0, 1, 0], [[-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z]]],
    [[0, -1, 0], [[-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z]]],
    [[0, 0, 1], [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]],
    [[0, 0, -1], [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]]],
  ];
  const pos = [], nor = [], idx = [];
  for (const [n, vs] of faces) {
    const base = pos.length / 3;
    for (const v of vs) { pos.push(v[0] + cx, v[1] + cy, v[2] + cz); nor.push(...n); }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { pos, nor, idx };
}

const chunks = [];
let offset = 0;
const views = [], accessors = [];
function add(arr, Type, target, type, count, minmax) {
  const data = Buffer.from(new Type(arr).buffer);
  const pad = (4 - (data.length % 4)) % 4;
  views.push({ buffer: 0, byteOffset: offset, byteLength: data.length, ...(target ? { target } : {}) });
  accessors.push({ bufferView: views.length - 1, componentType: Type === Float32Array ? 5126 : 5123, count, type, ...minmax });
  chunks.push(data, Buffer.alloc(pad));
  offset += data.length + pad;
  return accessors.length - 1;
}
function mesh(b) {
  const n = b.pos.length / 3;
  const min = [0, 1, 2].map((i) => Math.min(...b.pos.filter((_, k) => k % 3 === i)));
  const max = [0, 1, 2].map((i) => Math.max(...b.pos.filter((_, k) => k % 3 === i)));
  return {
    POSITION: add(b.pos, Float32Array, 34962, 'VEC3', n, { min, max }),
    NORMAL: add(b.nor, Float32Array, 34962, 'VEC3', n),
    indices: add(b.idx, Uint16Array, 34963, 'SCALAR', b.idx.length),
  };
}

const body = mesh(box(1.0, 2.4, 0.8, [0, -0.3, 0]));
const head = mesh(box(0.7, 0.6, 0.7, [0, 0, 0]));
const nose = mesh(box(0.2, 0.2, 0.4, [0, 0, 0.5]));

// Animations: idle = head bob; walk = body sway.
const tIdle = add([0, 1, 2], Float32Array, null, 'SCALAR', 3, { min: [0], max: [2] });
const vIdle = add([0, 1.2, 0, 0, 1.32, 0, 0, 1.2, 0], Float32Array, null, 'VEC3', 3);
const s = Math.sin(0.15 / 2), c = Math.cos(0.15 / 2);
const tWalk = add([0, 0.5, 1], Float32Array, null, 'SCALAR', 3, { min: [0], max: [1] });
const vWalk = add([0, 0, s, c, 0, 0, -s, c, 0, 0, s, c], Float32Array, null, 'VEC4', 3);

const gltf = {
  asset: { version: '2.0', generator: 'chess-realms make-test-glb (dev fixture)' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [
    { name: 'body', mesh: 0, children: [1] },
    { name: 'head', mesh: 1, translation: [0, 1.2, 0], children: [2] },
    { name: 'nose', mesh: 2 },
  ],
  materials: [{ name: 'stone', pbrMetallicRoughness: { baseColorFactor: [0.75, 0.7, 0.62, 1], metallicFactor: 0, roughnessFactor: 0.85 } }],
  meshes: [
    { name: 'body', primitives: [{ attributes: { POSITION: body.POSITION, NORMAL: body.NORMAL }, indices: body.indices, material: 0 }] },
    { name: 'head', primitives: [{ attributes: { POSITION: head.POSITION, NORMAL: head.NORMAL }, indices: head.indices, material: 0 }] },
    { name: 'nose', primitives: [{ attributes: { POSITION: nose.POSITION, NORMAL: nose.NORMAL }, indices: nose.indices, material: 0 }] },
  ],
  animations: [
    { name: 'idle', samplers: [{ input: tIdle, output: vIdle, interpolation: 'LINEAR' }], channels: [{ sampler: 0, target: { node: 1, path: 'translation' } }] },
    { name: 'walk', samplers: [{ input: tWalk, output: vWalk, interpolation: 'LINEAR' }], channels: [{ sampler: 0, target: { node: 0, path: 'rotation' } }] },
  ],
  buffers: [{ byteLength: offset }],
  bufferViews: views,
  accessors,
};

const json = Buffer.from(JSON.stringify(gltf));
const jsonPad = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const bin = Buffer.concat(chunks);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonPad.length + 8 + bin.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(jsonPad.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
const out = new URL('../public/assets/dev/test-statue.glb', import.meta.url);
writeFileSync(out, Buffer.concat([header, jh, jsonPad, bh, bin]));
console.log('wrote', out.pathname, 12 + 8 + jsonPad.length + 8 + bin.length, 'bytes');
