// Mississippi River Ran Backwards timeline — adapted from the Hindenburg story.ts camera grammar.
// Shot boundaries RE-TIMED 2026-12-05 to voice/words.json (256 words,
// 68.073 s, 23 sentences, TTS speed 143, same estimated-timing method as
// Vasa): cuts land on the last word of the outgoing sentence, 0-3 f before
// the next sentence where the crossfade allows. TOTAL 2043 f = 68.1 s at 30 fps.
// Beats (words.json sentence starts, seconds): hook 0-3.99, setting
// 3.99-12.08, quake 12.08-18.58, falls 18.58-24.33, snap 24.33-31.34,
// deadpan 31.34-38.49, explanation 38.49-47.17, bowl analogy 47.17-50.84,
// consequence 50.84-57.17, callback 57.17-68.07.
// Boundaries (f): 120, 362, 557, 730, 940, 1155, 1415, 1525, 1715.
// Every visual reaction lands 0-3 frames before its word (LEAD in cast.ts).
// Caveat (from SCRIPT.md): the "river ran backwards" claim is kept to the
// boatmen's reports — NASA/USGS note it may have been an illusion from
// earthquake waves travelling upstream. The script does not present the
// illusion theory as settled either way.
export const FPS = 30;
export const TOTAL = 2043;
export const D0 = 0.0; // river surface (m)
export const PARK: V3 = [70, D0, -75]; // analogy lawn (kept from the bridge world)
export const BOWL_AT: V3 = [74, D0, -68]; // bowl-analogy spot: open lawn, clear of the swing frame, sand pit and park bushes
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- river / quake physics (tau = story time in seconds) ----------------
// The Mississippi flows +x (south, to the Gulf) until the quake blocks it.
// Kept names from the Vasa template so world.ts / cast.ts contracts survive
// the rename:
//   shipX = boat position along the river, heelDeg = ground tilt during the
//   quake, sinkY = land sinking (the bowl), pitchDeg = river tilt as the
//   downhill changes direction.
export const QUAKE0 = 12.077, REVERSE0 = 24.328, REVERSE1 = 27.743; // ground shook / river blocked / river fully reversed
export const FALLS0 = 18.58, BOATS0 = 22.468, LAKE0 = 57.171; // waterfalls appear / boats thrown / Reelfoot Lake fills
export const boatX = (tau: number) => lin([[-10, -30], [REVERSE0, 20], [31.342, 5], [70, 5]], tau);
export const heelDeg = (tau: number) =>
  lin([[0, 0], [QUAKE0, 0], [15.939, 6], [REVERSE0, 9], [31.342, 4], [38.486, 0], [70, 0]], tau);
// heel keyed to words.json: ground shook 12.08 s, banks caved 15.94 s, river
// blocked 24.33 s, tilt eases as the deadpan starts 31.34 s.
export const sinkY = (tau: number) => 3 * smooth((tau - 40.32) / 3.088); // land sinks (the bowl) 40.32-43.41 s
export const pitchDeg = (tau: number) => 4 * smooth((tau - REVERSE0) / (REVERSE1 - REVERSE0)); // downhill changes direction as the river reverses
export type ShipPose = { x: number; heel: number; sink: number; pitch: number };
export const shipAt = (tau: number): ShipPose => ({
  x: boatX(tau), heel: (heelDeg(tau) * Math.PI) / 180, sink: sinkY(tau), pitch: (pitchDeg(tau) * Math.PI) / 180,
});
// Flow direction: +1 = south to the Gulf, -1 = backwards, north. Reverses
// 24.33-27.74 s, stays reversed through the snap/deadpan, settles after.
export const flowAt = (tau: number) => (tau < REVERSE0 ? 1 : tau < REVERSE1 ? 1 - 2 * smooth((tau - REVERSE0) / (REVERSE1 - REVERSE0)) : tau < 47.165 ? -1 : 0);
// Quake shake amplitude: 0 before 12.08 s, peaks ~16-24 s, gone by ~38.5 s.
export const shakeAt = (tau: number) => (tau < QUAKE0 ? 0 : smooth((tau - QUAKE0) / 4) * (1 - smooth((tau - 28) / 10.5)));
// Dam land rises 12.08-24.33 s (blocks the river); lake fills 57.17-68.07 s.
export const riseAt = (tau: number) => smooth((tau - QUAKE0) / (REVERSE0 - QUAKE0));
export const lakeAt = (tau: number) => smooth((tau - LAKE0) / (68.073 - LAKE0));
// Quake front: 0 = still, 1 = full shaking (12.08 s -> 27.74 s). Same
// contract name as the Hindenburg fireAt() so world.ts / cast.ts keep working.
export const fireAt = (tau: number) => smooth((tau - QUAKE0) / (REVERSE1 - QUAKE0));

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "shore" | "crew" | "water" | "bank" | "tourists" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 120, light: "day", crowd: "shore", tau: (t) => 26 + t * 1.1, towns: true }, // hook: flash-forward, river flowing backwards (tau 26: reversed, whirlpools)
  { id: 2, a: 120, b: 362, light: "day", crowd: "shore", tau: (t) => t, towns: true },   // setting: New Madrid 1812, the river south to the Gulf
  { id: 3, a: 362, b: 557, light: "day", crowd: "bank", tau: (t) => t },                  // quake: ground shook, banks caved, islands disappeared
  { id: 4, a: 557, b: 730, light: "day", crowd: "water", tau: (t) => t },                 // falls: brown water, whirlpools, waterfalls, boats thrown
  { id: 5, a: 730, b: 940, light: "day", crowd: "water", tau: (t) => t },                 // snap: river blocked, flows the wrong way, backwards for hours
  { id: 6, a: 940, b: 1155, light: "day", crowd: "bank", tau: (t) => t },                 // deadpan: small town, destroyed, ~1000 believed dead
  { id: 7, a: 1155, b: 1415, light: "day", crowd: "bank", tau: (t) => t },                // explanation: ground moved, dam and bowl, downhill changed
  { id: 8, a: 1415, b: 1525, light: "golden", crowd: "none", tau: (t) => t },             // bowl analogy: shaking a bowl of water
  { id: 9, a: 1525, b: 1715, light: "day", crowd: "bank", tau: (t) => t },                // consequence: quakes far from the ocean, fault watched today
  { id: 10, a: 1715, b: TOTAL, light: "golden", crowd: "tourists", tau: (t) => t, towns: true }, // callback: Reelfoot Lake, trees rising out of the water
];
/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 2: 8, 6: 6, 8: 8, 9: 8, 10: 8 };
export const FLASH_AT = 120;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** world.ts / cast.ts read this per shot+frame (kept name BridgeState so the
 *  template's world/cast contracts survive the rename). */
export type BridgeState = ShipPose & { sunk: boolean };
export const bridgeState = (id: number, t: number): BridgeState => {
  const tau = SHOTS[id - 1].tau(t);
  const p = shipAt(tau);
  if (id === 10) return { x: 5, heel: 0, sink: 0, pitch: 0, sunk: false }; // callback: Reelfoot Lake in a golden light, boat at rest
  if (id === 8 || id === 9) return { x: 5, heel: 0, sink: 3, pitch: 0, sunk: true }; // park / town: boat off-screen, river settled
  return { ...p, sunk: tau >= REVERSE1 };
};
export const vasaState = bridgeState;

// ---------------- camera ----------------
// Same grammar as the bridge template: smootherstep glides 18-40 f, cuts on big
// jumps, holds creep (push-in 0.15-0.35 %/f, ~0.6 %/f punch), rolls 4-4.6 deg,
// impact kicks decaying over 7 f. Boat position is tracked via shipAt(tau).
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const SX = (id: number, f: number) => shipAt(SHOTS[id - 1].tau(T(f))).x;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// shot 1 (hook, flash-forward reversed river): wide over the river, water running the wrong way.
const S1a = (f: number) => dolly([-60, 22, -55], [0, 2, 0], pushK(f, 0, 0.0025), { fov: 48 });
const S1b = (f: number) => dolly([-68, 18, -62], [0, 0, 0], pushK(f, 40, 0.001), { fov: 44, roll: -0.04 });
// shot 2 (New Madrid aerial): zoom pushes over the town and the river flowing south.
const S2a = (f: number) => zoom([28, 24, -48], [-10, 2, 0], 44, pushK(f, 120, 0.002));
const S2b = (f: number) => zoom([16, 14, -40], [-8, 2, 0], 42, pushK(f, 220, 0.002));
const S2c = (f: number) => zoom([6, 8, -32], [-4, 2, 0], 40, pushK(f, 300, 0.0015, 0.006, 35));
// shot 3 (quake / banks cave CU): far enough back to span the bank (y 3) down to the water (y 0).
const S3a = (f: number) => { const x = SX(3, f); return dolly([x - 30, 14, -38], [x, 2, 0], pushK(f, 362, 0.0025), { fov: 42 }); };
const S3b = (f: number) => { const x = SX(3, f); return dolly([x - 20, 8, -26], [x, 3, 0], pushK(f, 430, 0.002), { fov: 38 }); };
// shot 4 (waterfalls / boats thrown): side view, closer as the water turns brown.
const S4a = (f: number) => { const x = SX(4, f); return dolly([x - 22, 10, -26], [x, 1, 0], pushK(f, 557, 0.002)); };
const S4b = (f: number) => { const x = SX(4, f); return dolly([x - 15, 6, -19], [x, 1, 0], pushK(f, 620, 0.0015, 0.006, 30), { fov: 38, roll: -0.035 }); };
// shot 5 (snap, river reversed): lower and closer, roll as the flow turns.
const S5a = (f: number) => { const x = SX(5, f); return dolly([x - 19, 10, -23], [x, 1, 0], pushK(f, 730, 0.002), { fov: 40 }); };
const S5b = (f: number) => { const x = SX(5, f); return dolly([x - 12, 5, -16], [x, 1, 0], pushK(f, 800, 0.002), { fov: 36, roll: 0.04 }); };
// shot 6 (deadpan, destroyed town): aerial down to ground level.
const S6a = (f: number) => { const x = SX(6, f); return dolly([x - 16, 26, -36], [x, 3, 0], pushK(f, 940, 0.0025), { fov: 42 }); };
const S6b = (f: number) => { const x = SX(6, f); return dolly([x - 20, 3, -26], [x, 2, 0], pushK(f, 1020, 0.002), { fov: 44, roll: -0.04 }); };
// shot 7 (explanation, dam and bowl): low, at face height of the people on the bank.
const S7a = (f: number) => { const x = SX(7, f); return dolly([x - 20, 4, -26], [x, 3, 0], pushK(f, 1155, 0.0018), { fov: 40, roll: -0.03 }); };
// second key: the dam itself, from high upriver — a ridge of earth right across
// the river (x 22) with the water in front of it and the boat stopped before it.
// The first key (boat + bank, low) never shows it; this one must, so the camera
// stays far back and high instead of pressing against the ridge.
const S7b = (f: number) => dolly([-8, 14, -38], [18, 1, 0], pushK(f, 1260, 0.0018), { fov: 46, roll: 0.04 });
// shot 8 (bowl analogy): park, kid shaking a bowl of water — same lawn as the bridge swing.
const S8a = (f: number) => dolly([BOWL_AT[0] + 0.55, D0 + 1.4, BOWL_AT[2] - 5.5], [BOWL_AT[0] + 0.55, D0 + 1.75, BOWL_AT[2]], pushK(f, 1415, 0.001), { fov: 40 });
const S8b = (f: number) => dolly([BOWL_AT[0] - 1.2, D0 + 1.7, BOWL_AT[2] - 6.5], [BOWL_AT[0] + 0.4, D0 + 1.95, BOWL_AT[2]], pushK(f, 1470, 0.0015), { fov: 42 });
// shot 9 (consequence): scientists at the riverbank, then the fault sign.
const S9a = (f: number) => dolly([-4.7, D0 + 1.5, -40.4], [-4.6, D0 + 0.85, -33], pushK(f, 1525, 0.002), { fov: 42 });
const S9b = (f: number) => zoom([1.3, D0 + 1.6, -36.6], [2.9, D0 + 1.3, -31.2], 42, pushK(f, 1580, 0.0025, 0.004, 24));
// shot 10 (callback, golden): wide over Reelfoot Lake, trees rising out of the water.
const S10a = (f: number) => zoom([30, 20, -48], [-10, 2, 0], 40, pushK(f, 1715, 0.0016));
const S10b = (f: number) => dolly([-2, D0 + 8, -42], [-10, 2, 0], pushK(f, 1900, 0.0025), { fov: 40 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 40, dur: 37, s: S1b },
  ],
  2: [
    { f: 120, s: S2a },
    { f: 220, dur: 18, s: S2b },
    { f: 300, dur: 18, s: S2c },
  ],
  3: [
    { f: 362, s: S3a },
    { f: 430, dur: 30, s: S3b },
  ],
  4: [
    { f: 557, s: S4a },
    { f: 620, dur: 20, s: S4b },
    { f: 650, dur: 20, s: rolled(S4b, 0.035) },
  ],
  5: [
    { f: 730, s: S5a },
    { f: 800, dur: 18, s: S5b },
  ],
  6: [
    { f: 940, s: S6a },
    { f: 1020, cut: true, s: S6b },
  ],
  7: [
    { f: 1155, s: S7a },
    { f: 1260, dur: 18, s: S7b },
  ],
  8: [
    { f: 1415, s: S8a },
    { f: 1470, dur: 28, s: S8b },
  ],
  9: [
    { f: 1525, s: S9a },
    { f: 1580, cut: true, s: S9b },
  ],
  10: [
    { f: 1715, s: S10a },
    { f: 1900, cut: true, s: S10b },
  ],
};

// impact kicks: ground shook + banks caved + falls + boats thrown + river reversed; flip sign
// every frame, decay over 7 f. Times in story seconds from words.json:
// shook 12.08, banks "in." 15.94, falls "river." 22.47, boats "falls." 24.33, reverse "way." 27.74.
const KICKS: [number, number][] = [[12.077, 0.8], [15.939, 0.8], [22.468, 0.6], [24.328, 1], [27.743, 1.6]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field + foreground framing ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const riverEyes = (id: number) => (f: number): V3 => [SX(id, f), 1, 0];
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: riverEyes(1) },
  { f: 40, dur: 37, cInf: 10, focus: riverEyes(1) },
  { f: 120, cInf: 0 }, // New Madrid aerial (establishing)
  { f: 362, cInf: 14, focus: riverEyes(3) }, // banks cave CU
  { f: 557, cInf: 10, focus: riverEyes(4) },
  { f: 730, cInf: 12, focus: riverEyes(5) },
  { f: 940, cInf: 0 }, // destroyed town: aerial + ground level kept readable
  { f: 1155, cInf: 16, focus: (f) => [SX(7, f), 3, 0] }, // people on the bank
  { f: 1415, cInf: 7 }, // bowl: focus = look (kid + bowl)
  { f: 1525, cInf: 8 }, // riverbank, scientists
  { f: 1580, cInf: 12, focus: () => [3.35, D0 + 1.6, -31.55] }, // fault sign
  { f: 1715, cInf: 0 }, // callback wide, kept sharp
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 1525, b: 1580, kit: "cart", pos: [-3.8, D0, -38.0], s: 0.85, yaw: 0.6 },
];
