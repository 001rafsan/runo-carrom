// RUNO Carrom: flick the striker from your baseline, pocket your colour, cover the queen. Pure rules and physics.
// The board is 1 x 1 with pockets in the corners; every shot is simulated here in fixed steps. 2 players (white
// against black) or 4 in two teams (0 and 2 white, 1 and 3 black), each shooting from their own side.
export const CR = .029, SR = .04, SM = 1.7, BASE = .815, PR = .052;
export const POCKETS = [[.02, .02], [.98, .02], [.02, .98], [.98, .98]];
const DT = 1 / 300, EVERY = 6, MAXV = 3.4;
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r3 = v => Math.round(v * 1000) / 1000;
// a quarter turn of the board, k times: side 0 is the bottom (y = BASE), then the left, the top, the right
export const turnQ = ([x, y], k) => { for (let i = 0; i < ((k % 4) + 4) % 4; i++) [x, y] = [1 - y, x]; return [x, y]; };
export const sideOf = (g, p) => g.n === 2 ? p * 2 : p;
export const strikerAt = (g, p, u) => turnQ([.2 + Math.max(0, Math.min(1, u)) * .6, BASE], sideOf(g, p));

function setup(quick) {
  const coins = [{ id: 0, c: 'q', x: .5, y: .5, in: false }]; let id = 1;
  const ring = (r, k, off) => { for (let i = 0; i < k; i++) { const a = off + i / k * Math.PI * 2; coins.push({ id: id++, c: i % 2 ? 'b' : 'w', x: r3(.5 + Math.cos(a) * r), y: r3(.5 + Math.sin(a) * r), in: false }); } };
  if (quick) { ring(CR * 2.05, 6, 0); ring(CR * 4.1, 4, Math.PI / 4); } else { ring(CR * 2.05, 6, 0); ring(CR * 4.1, 12, Math.PI / 12); }
  return coins;
}
// one shot: the striker (mass SM) and the coins until everything rests
export function simulate(coins, sx, sy, angle, power) {
  const B = [{ id: -1, c: 's', x: sx, y: sy, in: false, m: SM, r: SR }, ...coins.filter(c => !c.in).map(c => ({ ...c, m: 1, r: CR }))];
  const v0 = .3 + Math.max(0, Math.min(1, power)) * (MAXV - .3); B[0].vx = Math.cos(angle) * v0; B[0].vy = Math.sin(angle) * v0; for (const b of B.slice(1)) b.vx = b.vy = 0;
  const frames = [], potted = []; let first = null, step = 0;
  const snap = () => frames.push(B.flatMap(b => b.in ? [-1, -1] : [r3(b.x), r3(b.y)]));
  snap();
  while (step++ < 300 * 12) {
    let moving = false;
    for (const b of B) { if (b.in) continue; const s = Math.hypot(b.vx, b.vy); if (!s) continue; const ns = Math.max(0, s - (.75 + .5 * s) * DT); b.vx *= ns / s; b.vy *= ns / s; if (ns < .005) { b.vx = b.vy = 0; continue; } moving = true; b.x += b.vx * DT; b.y += b.vy * DT; }
    for (let i = 0; i < B.length; i++) { const a = B[i]; if (a.in) continue; for (let j = i + 1; j < B.length; j++) { const c = B[j]; if (c.in) continue;
      const dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy, rr = a.r + c.r; if (d2 >= rr * rr || !d2) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny, push = (rr - d) / 2; a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
      if (rel <= 0) continue; const J = (1 + .9) * rel / (1 / a.m + 1 / c.m); a.vx -= J / a.m * nx; a.vy -= J / a.m * ny; c.vx += J / c.m * nx; c.vy += J / c.m * ny; moving = true;
      if (first === null && (a.id === -1 || c.id === -1)) first = a.id === -1 ? c.id : a.id; } }
    for (const b of B) { if (b.in) continue;
      const pi = POCKETS.findIndex(([px, py]) => Math.hypot(b.x - px, b.y - py) < PR);
      if (pi >= 0) { b.in = true; b.vx = b.vy = 0; potted.push({ id: b.id, c: b.c, pocket: pi }); continue; }
      if (b.x < b.r && b.vx < 0) { b.x = b.r; b.vx = -b.vx * .75; } if (b.x > 1 - b.r && b.vx > 0) { b.x = 1 - b.r; b.vx = -b.vx * .75; }
      if (b.y < b.r && b.vy < 0) { b.y = b.r; b.vy = -b.vy * .75; } if (b.y > 1 - b.r && b.vy > 0) { b.y = 1 - b.r; b.vy = -b.vy * .75; } }
    if (step % EVERY === 0) snap(); if (!moving) break;
  }
  snap();
  return { frames, potted, first, ids: B.map(b => b.id), rest: B.slice(1).map(b => ({ id: b.id, c: b.c, x: r3(b.x), y: r3(b.y), in: b.in })) };
}

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = n === 4 ? 4 : 2;
    Object.assign(this, { n, rnd, rules, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'aim', turn: Math.floor(rnd() * n), shots: 0,
      coins: setup(rules === 'quick'), queen: -1, cover: -1, last: null });
  }
  col(t) { return t === 0 ? 'w' : 'b'; }
  left(t) { return this.coins.filter(c => !c.in && c.c === this.col(t)).length; }
  free([x, y]) { // nearest open spot to (x, y) for a coin coming back
    for (let k = 0; k < 60; k++) { const a = k * 2.4, r = k ? CR * 1.1 * Math.sqrt(k) : 0, px = r3(x + Math.cos(a) * r), py = r3(y + Math.sin(a) * r); if (this.coins.every(c => c.in || Math.hypot(c.x - px, c.y - py) > CR * 2.05)) return { x: px, y: py }; }
    return { x, y };
  }
  place(p, u) { // the striker on p's baseline, moved off any coin
    for (let k = 0; k < 20; k++) { const uu = Math.max(0, Math.min(1, u + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .06)), [x, y] = strikerAt(this, p, uu); if (this.coins.every(c => c.in || Math.hypot(c.x - x, c.y - y) > CR + SR + .002)) return [x, y]; }
    return strikerAt(this, p, u);
  }
  shoot(p, u, angle, power) {
    if (this.over || p !== this.turn || ![u, angle, power].every(Number.isFinite)) return false;
    const t = p % 2, [sx, sy] = this.place(p, u), sim = simulate(this.coins, sx, sy, angle, power);
    this.coins = this.coins.map(c => sim.rest.find(r => r.id === c.id) || c);
    const pots = sim.potted, foul = pots.some(x => x.id === -1), mine = pots.filter(x => x.c === this.col(t)), queenIn = pots.some(x => x.c === 'q');
    const res = { u, sx, sy, a: angle, p: power, frames: sim.frames, ids: sim.ids, potted: pots, foul, mine: mine.length, back: [] };
    // the queen: pocketed now, it needs one of your own in the same or the next shot
    if (this.cover === t && !queenIn) { if (mine.length && !foul) { this.queen = t; res.covered = true; } else { this.returnCoin('q', res); res.queenBack = true; } this.cover = -1; }
    if (queenIn) { if (mine.length && !foul) { this.queen = t; res.covered = true; } else if (foul) { this.returnCoin('q', res); res.queenBack = true; } else { this.cover = t; res.mustCover = true; } }
    if (foul) { const own = this.coins.find(c => c.in && c.c === this.col(t)); if (own) this.returnCoin(own.c, res, own); res.fine = !!own; }
    this.shots++;
    // a team that pockets its last coin wins once the queen is settled (or nobody can get it any more)
    const done = [0, 1].filter(x => this.left(x) === 0);
    if (done.length) { const w = done.includes(t) ? t : done[0]; if (this.queen < 0 && this.cover < 0 && w === t && !this.coins.find(c => c.c === 'q').in) { /* the queen is still on the board: it goes to the other team */ this.queen = 1 - w; } this.finish(w); res.end = true; this.last = { p, ...res, frames: undefined }; return res; }
    const again = !foul && (mine.length > 0 || res.mustCover);
    if (!again) { this.turn = (p + 1) % this.n; if (this.turn === 0) this.round++; }
    res.again = again; this.last = { p, ...res, frames: undefined };
    if (this.shots >= 150) { const a = this.left(0), b = this.left(1); this.finish(a <= b ? 0 : 1); res.end = true; }
    return res;
  }
  returnCoin(c, res, coin = this.coins.find(x => x.c === c && x.in)) { if (!coin) return; Object.assign(coin, { in: false, ...this.free([.5, .5]) }); res.back.push(coin.id); }
  points(t) { return (this.coins.filter(c => c.c === this.col(1 - t) && !c.in).length) + (this.queen === t ? 3 : 0); }
  finish(t) {
    this.phase = 'over'; this.over = true; this.winners = [...Array(this.n).keys()].filter(p => p % 2 === t); this.winner = this.winners[0]; this.turn = this.winner;
    this.gained = this.points(t) * 10 + 20; this.prize = Math.max(20, this.gained);
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : [{ t: 'shot', u: .5, a: 0, p: .5 }]; }
// candidate shots: placement u and angle to send coin c into a pocket
export function lines(g, p, want) {
  const out = [];
  for (const c of g.coins) { if (c.in || !want.includes(c.c)) continue;
    POCKETS.forEach(([px, py], k) => {
      const tx = px - c.x, ty = py - c.y, td = Math.hypot(tx, ty), gx = c.x - tx / td * (CR + SR), gy = c.y - ty / td * (CR + SR);
      for (const u of [.1, .3, .5, .7, .9]) { const [sx, sy] = g.place(p, u), ax = gx - sx, ay = gy - sy, ad = Math.hypot(ax, ay); if (ad < .05) continue;
        const cut = Math.acos(Math.max(-1, Math.min(1, (ax * tx + ay * ty) / (ad * td)))); if (cut > 1.2) continue;
        const clear = g.coins.every(o => { if (o.in || o.id === c.id) return true; const L = ad, t = Math.max(0, Math.min(1, ((o.x - sx) * ax + (o.y - sy) * ay) / (L * L))); return Math.hypot(sx + ax * t - o.x, sy + ay * t - o.y) > CR + SR; });
        if (clear) out.push({ u, angle: Math.atan2(ay, ax), cut, d: ad + td }); }
    }); }
  return out.sort((a, b) => (a.cut * 1.5 + a.d) - (b.cut * 1.5 + b.d));
}
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn, t = p % 2, col = g.col(t), want = g.cover === t ? [col] : [col, 'q'];
  let best = null, score = -1e9;
  for (const o of lines(g, p, want).slice(0, 6)) for (const pw of [.35, .55]) {
    const [sx, sy] = g.place(p, o.u), s = simulate(g.coins, sx, sy, o.angle + (rnd() - .5) * .01, pw);
    const v = s.potted.filter(x => x.c === col).length * 10 + (s.potted.some(x => x.c === 'q') ? 6 : 0) - s.potted.filter(x => x.c !== col && x.c !== 'q' && x.id !== -1).length * 6 - (s.potted.some(x => x.id === -1) ? 15 : 0);
    if (v > score) { score = v; best = { t: 'shot', u: o.u, a: o.angle, p: pw }; }
  }
  if (!best) { const [sx, sy] = g.place(p, .5); const c = g.coins.filter(c => !c.in && c.c === col).sort((a, b) => Math.hypot(a.x - sx, a.y - sy) - Math.hypot(b.x - sx, b.y - sy))[0] || g.coins.find(c => !c.in); best = { t: 'shot', u: .5, a: c ? Math.atan2(c.y - sy, c.x - sx) : -Math.PI / 2, p: .6 }; }
  best.a += (rnd() - .5) * .05; return best;
}
export function applyMove(g, p, a) { if (!a || a.t !== 'shot') return false; return g.shoot(p, +a.u, +a.a, +a.p); }
export function sanitize(m) { if (String(m?.t) !== 'shot') return null; const u = +m.u, a = +m.a, p = +m.p; if (![u, a, p].every(Number.isFinite)) return null; return { t: 'shot', u: Math.max(0, Math.min(1, Math.round(u * 1000) / 1000)), a: Math.round(a * 1e5) / 1e5, p: Math.max(.05, Math.min(1, Math.round(p * 1000) / 1000)) }; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return 900 + (res?.frames?.length || 100) * 20 + (res?.potted?.length ? 400 : 0); }
export const GAME = { id: 'carrom', min: 2, max: 4, modes: [2, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
