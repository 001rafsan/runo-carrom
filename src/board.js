// The carrom board on the table: light wood, four corner pockets, a baseline on each side, the centre design,
// discs for coins and the striker, a guide line while you aim. Your side always faces you.
import { THREE, PI, V, INK, ink, lights, slab, clock, boardRoot, ground, inkText, star } from './kit3d.js';
import { CR, SR, POCKETS, BASE, sideOf, turnQ } from './engine.js';
import { aim } from './aim.js';
import { L } from './scene.js';

export const SEAT = ['#f3ead8', '#3a3540', '#f3ead8', '#3a3540'];
const S = 5.2, FR = .45, COL = { w: '#f3ead8', b: '#2a2730', q: '#d4142f', s: '#f2d16b' };
const bw = (x, y, h = 0) => V((x - .5) * S, .14 + h, (y - .5) * S);
function paint(g, w) {
  const px = w / (S + FR * 2), o = FR * px, b = S * px, at = (x, y) => [o + x * b, o + y * b];
  g.fillStyle = '#3a1f10'; g.fillRect(0, 0, w, w);
  const wood = g.createLinearGradient(0, 0, w, w); wood.addColorStop(0, '#f1d39a'); wood.addColorStop(1, '#e2b877'); g.fillStyle = wood; g.fillRect(o, o, b, b);
  g.strokeStyle = 'rgba(120,70,20,.12)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(o, o + i * b / 40); g.bezierCurveTo(o + b * .3, o + i * b / 40 + 8, o + b * .6, o + i * b / 40 - 8, o + b, o + i * b / 40); g.stroke(); }
  for (let s = 0; s < 4; s++) { // baselines with red circles
    const A = turnQ([.2, BASE - .03], s), B2 = turnQ([.8, BASE - .03], s), A2 = turnQ([.2, BASE + .03], s), B3 = turnQ([.8, BASE + .03], s);
    g.strokeStyle = INK; g.lineWidth = 4; for (const [p, q] of [[A, B2], [A2, B3]]) { g.beginPath(); g.moveTo(...at(...p)); g.lineTo(...at(...q)); g.stroke(); }
    for (const e of [turnQ([.2, BASE], s), turnQ([.8, BASE], s)]) { const [x, y] = at(...e); g.beginPath(); g.arc(x, y, .03 * b, 0, 7); g.fillStyle = '#d4142f'; g.fill(); g.lineWidth = 4; g.stroke(); }
  }
  for (const [x0, y0] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const [a, c] = at(x0 + (x0 ? -.1 : .1), y0 + (y0 ? -.1 : .1)), [d, e] = at(x0 + (x0 ? -.3 : .3), y0 + (y0 ? -.3 : .3)); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(a, c); g.lineTo(d, e); g.stroke(); g.beginPath(); g.arc(d, e, .025 * b, 0, 7); g.stroke(); }
  const [cx, cy] = at(.5, .5); g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.arc(cx, cy, .16 * b, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, .035 * b, 0, 7); g.fillStyle = '#d4142f'; g.fill(); g.stroke();
  star(g, cx, cy, .13 * b, 'rgba(212,20,47,.18)', 'rgba(23,22,26,.45)');
  g.save(); g.globalAlpha = .16; inkText(g, 'RUNO', cx, cy - .3 * b, .07 * b, '#fff'); g.restore();
  POCKETS.forEach(([x, y]) => { const [a, c] = at(x, y); g.beginPath(); g.arc(a, c, .052 * b, 0, 7); g.fillStyle = '#0b0a0c'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); });
  g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(o, o, b, b); g.strokeRect(4, 4, w - 8, w - 8);
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .35), C = clock(); slab(root, S + FR * 2, S + FR * 2, paint, { px: 1600, edge: '#2a1608', rim: .2 });
  const frameM = new THREE.MeshLambertMaterial({ color: '#4a2a14' });
  for (let s = 0; s < 4; s++) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(S + FR * 2, .12, FR), frameM), o = new THREE.Mesh(m.geometry, ink); o.scale.set(1.005, 1.15, 1.06); g.add(o, m); g.position.set(0, .2, (S + FR) / 2); const w = new THREE.Group(); w.add(g); w.rotation.y = s * PI / 2; root.add(w); }
  const discs = new Map(), geo = r => new THREE.CylinderGeometry(r * S, r * S, .05, 28);
  const coinGeo = geo(CR), strikerGeo = geo(SR);
  const disc = (id, c) => { let o = discs.get(id); if (o) return o; const m = new THREE.Mesh(c === 's' ? strikerGeo : coinGeo, new THREE.MeshLambertMaterial({ color: COL[c] })), out = new THREE.Mesh(m.geometry, ink); out.scale.set(1.1, 1.3, 1.1); m.add(out);
    const ringM = new THREE.Mesh(new THREE.RingGeometry((c === 's' ? SR : CR) * S * .45, (c === 's' ? SR : CR) * S * .6, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c === 'b' ? '#6a6470' : '#b8862e' })); ringM.position.y = .026; m.add(ringM);
    root.add(m); o = { m, x: 0, y: 0 }; discs.set(id, o); return o; };
  const put = (o, x, y) => { o.x = x; o.y = y; o.m.position.copy(bw(x, y, .025)); };
  const striker = disc(-1, 's');
  const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false });
  const guide = new THREE.Mesh(new THREE.PlaneGeometry(1, .02).rotateX(-PI / 2).translate(.5, 0, 0), lineMat), ghost = new THREE.Mesh(new THREE.RingGeometry(SR * S * .85, SR * S, 28).rotateX(-PI / 2), lineMat);
  root.add(guide, ghost); guide.visible = ghost.visible = false;
  let state = null, me = 0, aiming = false, busy = false, dragging = false;
  const strikerPos = G => G.place(G.turn, G.turn === me ? aim.u : .5);
  function trace(G, sx, sy, a) {
    const dx = Math.cos(a), dy = Math.sin(a); let best = Infinity;
    for (const c of G.coins) { if (c.in) continue; const fx = c.x - sx, fy = c.y - sy, t = fx * dx + fy * dy; if (t <= 0) continue; const q = fx * fx + fy * fy - t * t, rr = (CR + SR) ** 2; if (q > rr) continue; best = Math.min(best, t - Math.sqrt(rr - q)); }
    const wall = Math.min(dx > 0 ? (1 - SR - sx) / dx : dx < 0 ? (SR - sx) / dx : Infinity, dy > 0 ? (1 - SR - sy) / dy : dy < 0 ? (SR - sy) / dy : Infinity);
    best = Math.min(best, wall); return [sx + dx * best, sy + dy * best];
  }
  function draw() {
    if (!state || busy) return; const G = state, [sx, sy] = strikerPos(G); put(striker, sx, sy); striker.m.visible = !G.over;
    const on = aiming && !G.over; guide.visible = ghost.visible = on; if (!on) return;
    const [tx, ty] = trace(G, sx, sy, aim.a), from = bw(sx, sy, .055), to = bw(tx, ty, .055); guide.position.copy(from); guide.scale.x = from.distanceTo(to); guide.rotation.y = -aim.a; ghost.position.copy(to);
  }
  function placeAll(G) { const seen = new Set(); for (const c of G.coins) { const o = disc(c.id, c.c); seen.add(c.id); o.m.visible = !c.in; o.m.scale.setScalar(1); if (!c.in) put(o, c.x, c.y); } }
  async function play(res) {
    busy = true; guide.visible = ghost.visible = false; const objs = res.ids.map(id => id === -1 ? striker : discs.get(id)); objs.forEach(o => { if (o) { o.m.visible = true; o.m.scale.setScalar(1); } });
    const F = res.frames, n = F.length, gone = new Set();
    await C.tween(n / 50, e => { const f = e * (n - 1), k = Math.floor(f), t = f - k, A = F[k], B = F[Math.min(n - 1, k + 1)];
      objs.forEach((o, j) => { if (!o) return; const ax = A[j * 2], bx = B[j * 2]; if (ax < 0 || bx < 0) { if (!gone.has(j)) { gone.add(j); const pk = POCKETS[(res.potted.find(x => x.id === res.ids[j]) || { pocket: 0 }).pocket], a = o.m.position.clone(), b = bw(pk[0], pk[1], -.06); C.tween(.22, q => { o.m.position.lerpVectors(a, b, q); o.m.scale.setScalar(1 - q * .5); }).then(() => { o.m.visible = false; }); } return; }
        put(o, ax + (bx - ax) * t, A[j * 2 + 1] + (B[j * 2 + 1] - A[j * 2 + 1]) * t); }); });
    await C.wait(.3); busy = false;
  }
  return {
    root,
    async sync(G, viewer, { instant = false, res, a } = {}) {
      me = viewer; root.rotation.y = sideOf(G, me) * PI / 2;
      if (!instant && res?.frames && a?.t === 'shot') { if (!state || state.turn !== G.turn || true) { put(striker, res.sx, res.sy); } await play(res); }
      state = G; placeAll(G); draw();
    },
    hilite(G, viewer, on) { me = viewer; state = G; aiming = on; draw(); },
    pointer(type, { x, y, G, can }) {
      if (type === 'up') { const was = dragging; dragging = false; return was; }
      if (!can || !aiming) return type === 'move' ? '' : false;
      const p = ground(camera, root, x, y, .16); if (!p) return type === 'move' ? '' : false;
      const bx = p.x / S + .5, by = p.z / S + .5, s = sideOf(G, me), [lx, ly] = turnQ([bx, by], (4 - s) % 4); // into your own side's frame
      if (type === 'down' && Math.abs(ly - BASE) < .07 && lx > .12 && lx < .88) dragging = true;
      if (dragging) { aim.u = Math.max(0, Math.min(1, (lx - .2) / .6)); draw(); return type === 'move' ? 'ew-resize' : true; }
      const [sx, sy] = strikerPos(G); if (Math.hypot(bx - sx, by - sy) > .03) { aim.a = Math.atan2(by - sy, bx - sx); draw(); }
      return type === 'move' ? 'crosshair' : true;
    },
    drag: () => aiming,
    screen(id) { const o = id === -1 ? striker : discs.get(id); if (!o) return null; const w = o.m.getWorldPosition(V(0, 0, 0)).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    update(dt) { root.position.z = L.tall ? -.75 : .35; root.scale.setScalar(L.tall ? .92 : 1); C.update(dt); if (aiming && !busy) draw(); },
    clear() { aiming = false; dragging = false; guide.visible = ghost.visible = false; },
  };
}
