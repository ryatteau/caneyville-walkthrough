export const bounds = { width: 32, depth: 18, eye: 1.62, radius: 0.24 };
export const rooms = [
  { x: 0, z: 0, w: 16, d: 15.7 },
  { x: 8, z: 15.7, w: 24, d: 2.3 },
  { x: 16, z: 4.1, w: 3.1, d: 11.6 },
  { x: 19.1, z: 0, w: 12.9, d: 15.7 },
];
export const outline = [[0,0],[16,0],[16,4.1],[19.1,4.1],[19.1,0],[32,0],[32,18],[8,18],[8,15.7],[0,15.7],[0,0]];
const sequence = (count, start, step) => Array.from({ length: count }, (_, index) => start + index * step);
export const racks = [
  ...sequence(7, 4.5, 1.68).map((x, i) => ({ x, z: 4.8, w: 0.92, d: 6.3, kind: i < 3 ? 'paint' : 'tools' })),
  ...sequence(5, 20.7, 2.1).map(x => ({ x, z: 3.68, w: 0.92, d: 4.15, kind: 'electrical' })),
  ...[13.5, ...sequence(8, 17.1, 1.88)].map((x, i) => ({ x, z: 13.5, w: 0.92, d: 5.75, kind: i < 4 ? 'fasteners' : 'plumbing' })),
];
export const perimeter = [
  { x: 8.4, z: 0.47, w: 13.8, d: 0.66, kind: 'paint' },
  { x: 25.55, z: 0.47, w: 12.3, d: 0.66, kind: 'electrical' },
  { x: 31.55, z: 9.0, w: 0.66, d: 16.1, kind: 'plumbing' },
  { x: 0.47, z: 5.1, w: 0.66, d: 5.1, kind: 'tools' },
];
export const counters = [
  { x: 2.25, z: 11.35, w: 3.05, d: 0.95 },
  { x: 5.85, z: 10.85, w: 0.86, d: 2.2 },
  { x: 2.02, z: 3.9, w: 1.35, d: 4.75 },
];
export const feature = { x: 4.5, z: 8.45, w: 0.97, d: 0.7, kind: 'feature' };
export const obstacles = [...racks, ...perimeter, ...counters, feature];
export const stops = [
  { title: 'Entrance', note: 'Start here and look across the front of the store.', x: 3.4, z: 14.45, tx: 8.5, tz: 7.8 },
  { title: 'Featured endcap', note: 'A stocked display anchors the first aisle.', x: 7, z: 10.35, tx: 4.5, tz: 7.6 },
  { title: 'Paint & tools', note: 'Walk between the paint and hand-tool shelves.', x: 7.02, z: 5.0, tx: 7.0, tz: 1.0 },
  { title: 'Main cross-aisle', note: 'The cross-aisle connects the two shelving blocks.', x: 15.5, z: 9.25, tx: 26.3, tz: 8.6 },
  { title: 'Fasteners', note: 'The lower rows hold small parts and plumbing supplies.', x: 18.03, z: 12.95, tx: 18, tz: 16.5 },
];
export const paths = [
  [[5, 14.15], [7, 11.7]],
  [],
  [[7.02, 9.2]],
  [[18.03, 9.25]],
];
export function clear(x, z) {
  const r = bounds.radius;
  const inside = (px, pz) => rooms.some(room => px >= room.x && px <= room.x + room.w && pz >= room.z && pz <= room.z + room.d);
  return inside(x-r,z-r) && inside(x+r,z-r) && inside(x-r,z+r) && inside(x+r,z+r) &&
    !obstacles.some(o => Math.abs(x-o.x) < o.w/2+r && Math.abs(z-o.z) < o.d/2+r);
}
export function move(x, z, dx, dz) {
  if (clear(x + dx, z)) x += dx;
  if (clear(x, z + dz)) z += dz;
  return [x, z];
}
export function deadZone(value, threshold = 0.18) {
  const magnitude = Math.abs(value);
  return magnitude <= threshold ? 0 : Math.sign(value) * (magnitude - threshold) / (1 - threshold);
}
export function readPad(pads, previousButtons = [], active = true) {
  const pad = Array.from(pads ?? []).find(item => item?.connected && item.mapping === 'standard');
  if (!pad) return { connected: false, buttons: [], axes: [0,0,0,0], pressed: [] };
  const buttons = pad.buttons.map(button => button.pressed);
  const samePad = pad.index === previousButtons.index;
  return {
    connected: true, buttons, index: pad.index,
    axes: active ? [0,1,2,3].map(i => deadZone(pad.axes[i] || 0)) : [0,0,0,0],
    pressed: active && samePad ? buttons.map((button, i) => button && !previousButtons.buttons?.[i]) : [],
  };
}
