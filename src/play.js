// What RUNO Carrom shows: coins left for each side, the queen, and the power buttons
import { lines } from './engine.js';
import { aim } from './aim.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), TN = ['সাদা', 'কালো'], TC = ['#f3ead8', '#8a8494'];
const POWER = [['মাঝারি', .5, ''], ['জোরে', .75, 'red'], ['ফুল জোর', 1, 'red'], ['হালকা', .3, 'alt']];
const shot = p => ({ t: 'shot', p, get u() { return aim.u; }, get a() { return aim.a; }, toJSON() { return { t: 'shot', u: aim.u, a: aim.a, p }; } });
export default {
  tapRolls: false,
  badge: (G, p) => bn(G.left(p % 2)),
  made: (G, p) => G.queen === p % 2,
  color: (G, p) => TC[p % 2],
  status(G, p, me, on) { if (on) return 'স্ট্রাইক করছে'; return `${TN[p % 2]} · ${bn(G.left(p % 2))} বাকি`; },
  score(G, name, me) {
    const t = me % 2, q = G.queen >= 0 ? `রানি: ${TN[G.queen]} দলের` : G.cover >= 0 ? `রানি ঢাকতে হবে: ${TN[G.cover]} দল` : 'রানি বোর্ডে';
    return `<b>তুমি ${TN[t]}</b> · তোমার ${bn(G.left(t))}টা বাকি, প্রতিপক্ষের ${bn(G.left(1 - t))}টা<br>${q}` + (G.turn === me && !G.over ? '<br>নিজের দাগে স্ট্রাইকার টেনে সরাও, বোর্ডে ছুঁয়ে নিশানা করো, তারপর জোর বাছো' : '');
  },
  buttons(G, me) { if (G.over || G.turn !== me) return []; return POWER.map(([label, p, cls]) => ({ label, a: shot(p), cls })); },
  auto(G, me) { const t = me % 2, want = G.cover === t ? [G.col(t)] : [G.col(t), 'q'], best = lines(G, me, want)[0]; if (best) { aim.u = best.u; aim.a = best.angle; } else { aim.u = .5; const [sx, sy] = G.place(me, .5); aim.a = Math.atan2(.5 - sy, .5 - sx); } return null; },
  key(G, me, k) { if (k === 'arrowleft') aim.u = Math.max(0, aim.u - .03); else if (k === 'arrowright') aim.u = Math.min(1, aim.u + .03); else if (k === 'arrowup' || k === 'a') aim.a -= .015; else if (k === 'arrowdown' || k === 'd') aim.a += .015; return null; },
  botWait: () => 900,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res?.frames) return; const t = p % 2;
    if (res.potted.length) sfx.special(); else sfx.tick();
    if (res.foul) { ctx.burst('ফাউল!', '#ff5a6e'); ctx.say(p, res.fine ? 'স্ট্রাইকার পকেটে, একটা ঘুঁটি ফেরত' : 'স্ট্রাইকার পকেটে', 'cry'); }
    if (res.covered) { sfx.uno(); ctx.burst('রানি ঢাকা!', '#ff6a6a'); ctx.act(p, 'joy', 1.2); }
    else if (res.mustCover) ctx.say(p, 'রানি! এবার ঢাকতে হবে', 'joy');
    if (res.queenBack) ctx.toast('রানি ঢাকা হয়নি, মাঝে ফেরত গেল');
    if (res.mine && !res.foul) { ctx.say(p, res.mine > 1 ? `${bn(res.mine)}টা পকেটে!` : 'পকেট!', 'joy'); ctx.act(p, 'joy', .6); }
    await ctx.sleep(200);
  },
  end(G) { const rows = [...Array(G.n).keys()].sort((a, b) => (G.winners.includes(b) ? 1 : 0) - (G.winners.includes(a) ? 1 : 0)).map(p => [p, G.winners.includes(p) ? `জয়ী · ${bn(G.points(p % 2))} পয়েন্ট` : `${bn(G.left(p % 2))}টা বাকি`, `${TN[p % 2]}${G.queen === p % 2 ? ' · রানি' : ''}`]); return { rows, goal: 'নিজের সব ঘুঁটি আগে পকেটে' }; },
};
