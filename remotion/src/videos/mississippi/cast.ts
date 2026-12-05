// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so townsfolk in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, INK, bodyFront, bodySide, swingKid, soldier, townsfolk, OFFICER, KID, PARENT, fxNote, fxBurst, fxPuff, fxStars, fxCreak, fxRing, fxBlob, fxShadow, fxContact, fxPlank, fxDrum, fxSplash,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import {
  FPS, D0, PARK, BOWL_AT, SHOTS, V3, smooth, clamp01, BridgeState, shipAt, heelDeg,
  QUAKE0, FALLS0, BOATS0, REVERSE0, REVERSE1,
} from "./story";
// The snap: the river runs backwards (27.743 s). The quake starts at QUAKE0 (12.077 s).
export const SNAP = 27.743;
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const SOLDIER = [0, 1, 2, 3].map((v) => soldier(v));
const BARE = [0, 1, 2, 3].map((v) => soldier(v, { hat: null }));
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => townsfolk(v));
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = { 4: [18.58, 22.47], 5: [24.33, 27.74], 6: [27.74], 7: [31.34, 34.84], 8: [47.17] };
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- crowd by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

const exprMarch = (id: number, t: number, i: number, tau: number): { expr: Expr; look: number } => {
  const lau = i % 3 === 0, whi = i % 5 === 1, L = LEAD;
  switch (id) {
    case 1: return { expr: lau ? "laugh" : whi ? "whistle" : "grin", look: 0 };
    case 2: case 3: return { expr: i % 4 === 3 ? "smile_closed" : i % 2 ? "neutral" : "stern", look: 0 };
    case 4: return t < 18.58 - L ? { expr: i % 2 ? "neutral" : "stern", look: 0 } : t < 22.47 - L ? { expr: lau ? "shock" : "nervous", look: 0 } : { expr: "nervous", look: 0 };
    case 5: return { expr: t < 24.33 - L ? "nervous" : "shock", look: 0 };
    case 6: return { expr: "shock", look: 0 };
    case 7: return t < 34.84 - L ? { expr: lau ? "laugh" : "grin", look: 0 } : { expr: "nervous", look: 0 };
    case 8: return { expr: tau < 47.17 - L ? "nervous" : "grin", look: 0 };
    default: return { expr: whi ? "whistle" : "grin", look: 0 };
  }
};

/** the river boatmen (shots 3-5): men on the flatboat deck and on the bank hauling
 *  the lines, looking up as the ground shakes. Expressions turn 0-3 f before the
 *  quake words: grin on the calm river, shock at the shake (12.08 s), nervous as
 *  the banks cave (15.94 s), shock once the falls appear (18.58 s). */
const CREW_N = 14;
const crew = (id: number, t: number, b: BridgeState, cam: CamInfo, out: Stage) => {
  const s = SHOTS[id - 1], tau = s.tau(t), pose = shipAt(tau);
  for (let i = 0; i < CREW_N; i++) {
    const onBoat = i < 8;
    // hero boat rides at z -4 (second boat at +4): on-boat men stand ON its deck
    // (z -4 +/- 1.2, deck top at D0 + 1.7 - sink); bank men stand on the near quay
    // (z -31.5), never in the river
    const lx = onBoat ? -5 + (i / 7) * 10 : -14 + ((i - 8) / 5) * 28;
    const lz = onBoat ? -4 + (i % 2 ? 1.2 : -1.2) : -31.5;
    const x = pose.x + lx, z = lz;
    const y = onBoat ? D0 + 1.7 - Math.min(pose.sink, 2.5) : D0;
    const v = vOf(i), who: Who = { i, o: townsfolk(v), okey: `c${v}` }; // civilian boatmen, not soldiers
    const expr: Expr = tau < 12.08 ? (i % 3 ? "grin" : "smile") : tau < 15.94 ? "shock" : tau < 18.58 ? "nervous" : "shock";
    const view = viewOf(cam, x, z, 0, onBoat ? (lz > -4 ? -1 : 1) : 1); // on the boat: face across the deck; on the bank: face the river
    const fo: FrontOpts = { phase: 0, expr, mode: "stand", look: 0, blink: lidAt(t, i) };
    const so: SideOpts = { phase: 0, expr, mode: "stand", blink: lidAt(t, i) };
    out.places.push(person(cam, who, x, y, z, view, fo, so));
    if (!onBoat) blob(out, x, y, z);
  }
};

/** survivors on the riverbank (shots 6-7): dazed people drifting away from the
 *  river after the quake, some helped along. During the deadpan (shot 7) they keep
 *  walking away from the water. */
const survivors = (id: number, t: number, cam: CamInfo, out: Stage) => {
  const s = SHOTS[id - 1], tau = s.tau(t), pose = shipAt(tau);
  const walking: Expr[] = ["dazed", "shock", "nervous", "dazed"];
  const saved: Expr[] = ["relief", "relief_open", "smile", "pained"];
  for (let i = 0; i < 16; i++) {
    const x0 = pose.x - 8 + (i % 8) * 2.2 + (hh(i, 11) - 0.5) * 0.8;
    const z0 = -4 + (i >> 3) * 3.0 + (hh(i, 12) - 0.5) * 0.8;
    const drift = id === 7 ? (t - 31.34) * 0.35 : 0; // survivors walk away during the deadpan
    const x = x0 - drift * (0.5 + hh(i, 13)), z = z0;
    const expr = (id === 6 ? walking : saved)[i % 4];
    const v = vOf(i + 3), bare = i % 3 === 1;
    const who: Who = { i, o: bare ? BARE[v] : SOLDIER[v], okey: `${bare ? "b" : "s"}${v}` };
    const view = viewOf(cam, x, z, -1, 0); // walking away (-x)
    const fo: FrontOpts = { mode: "stand", expr, blink: lidAt(t, i), look: 0 };
    const so: SideOpts = { mode: "stand", expr, blink: lidAt(t, i) };
    out.places.push(person(cam, who, x, D0, z, view, fo, so));
    blob(out, x, D0, z);
    if (id === 7 && i % 4 === 1) {
      const u = (t * 0.9 + hh(i)) % 1;
      out.fx.push({ key: `stars${q(u, 30)}`, cw: 420, ch: 210, draw: (p) => fxStars(p, q(u, 30)), x, y: D0 + 1.3, z, w: 0.75, h: 0.375 });
    }
  }
};

/** dazed townsfolk sitting on the bank (shots 3, 6, 7, 9): people sitting in the
 *  grass with contact blobs under them, watching the river. */
const sitters = (cam: CamInfo, t: number, out: Stage, spots: [number, number, number][], exprs: (i: number) => Expr, stars: (i: number) => boolean) => {
  spots.forEach(([x, y, z], i) => {
    const bare = i % 3 === 1;
    const v = vOf(i + 3), who: Who = { i, o: bare ? BARE[v] : SOLDIER[v], okey: `${bare ? "b" : "s"}${v}` };
    const expr = exprs(i);
    out.places.push(person(cam, who, x, y, z, { side: false, mirror: false }, { mode: "sit", expr, blink: lidAt(t, i), look: 0 }, {}));
    if (stars(i)) {
      const u = (t * 0.9 + hh(i)) % 1;
      out.fx.push({ key: `stars${q(u, 30)}`, cw: 420, ch: 210, draw: (p) => fxStars(p, q(u, 30)), x, y: y + 1.3, z, w: 0.75, h: 0.375 });
    }
    blob(out, x, y, z, 1.05, 0.8);
  });
};

/** the extras hold still and only cheer on cue: "crossed the Atlantic seventeen times" (14.37 s) and the callback "most famous airship" (66.22 s) */
const CHEER: [number, number][] = []; // nobody cheers in this story: the river running backwards is a disaster, not a show
const townsfolkAt = (cam: CamInfo, t: number, out: Stage) => {
  const spots: [number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const bank = i < 13 ? -1 : 1, k = i % 13, sx = k % 2 ? 1 : -1;
    spots.push([sx * (5.2 + (k >> 1) * 1.7 + hh(i) * 0.6), bank * (31.6 + hh(i, 2) * 3.2)]);
  }
  const on = CHEER.some(([a, b]) => t >= a && t < b);
  spots.forEach(([x, z], i) => {
    const kid = i % 5 === 2, o = kid ? KID : FOLK[i % 6], hop = kid && on ? Math.max(0, Math.sin(t * 7 + i)) * 0.18 : 0;
    const who: Who = { i: i + 200, o, okey: kid ? "kid" : `f${i % 6}` };
    const expr: Expr = (["smile", "grin", "laugh", "smile_closed"] as Expr[])[i % 4];
    const fo: FrontOpts = { mode: "stand", expr, wave: i % 3 === 2 || !on ? undefined : q(Math.sin(t * 9 + i * 1.3), 30), blink: lidAt(t, i + 40) };
    out.places.push(person(cam, who, x, D0 + hop, z, { side: false, mirror: false }, fo, {}, kid ? 0.72 : 1));
    blob(out, x, D0, z, kid ? 0.72 : 1, hop > 0 ? 0.6 : 1);
  });
};

/** sightseers on the bank watching Reelfoot Lake (shot 10, golden). Clustered along the quay
 *  x -12..+10 so they sit inside both callback frames. Facing the lake across the river (+z). */
const tourists = (cam: CamInfo, t: number, out: Stage) => {
  const t0 = 57.2, drift = (t - t0) * 0.12; // slow amble along the quay
  for (let i = 0; i < 18; i++) {
    const x = -16 + (i / 18) * 18 + hh(i, 2) * 1.2 + drift, z = -31.3 - (i % 3) * 1.0;
    const kid = i % 6 === 2, o = kid ? KID : FOLK[i % 6];
    const who: Who = { i: i + 300, o, okey: kid ? "kid" : `f${i % 6}` };
    const expr: Expr = (["smile", "smile_closed", "grin", "laugh"] as Expr[])[i % 4];
    const view = viewOf(cam, x, z, 0, 1); // facing the ship
    const fo: FrontOpts = { mode: "stand", expr, look: 0, blink: lidAt(t, i + 60) };
    const so: SideOpts = { mode: "stand", expr, blink: lidAt(t, i + 60) };
    out.places.push(person(cam, who, x, D0, z, view, fo, so, kid ? 0.72 : 1));
    blob(out, x, D0, z, kid ? 0.72 : 1);
  }
};

// officer hammering the fault sign at the riverbank (shot 9)
export const HITS = [55.70, 56.46, 56.84]; // strikes land 1 f before "fault" 55.73, "watched" 56.49, "today" 56.87
export const SIGN_AT: V3 = [2.25, D0, -30.9];
/** 0 = hammer up, 1 = struck. Reference action timing: 4 f wind-up, held ~7 f at the top, a 1-frame strike on the word */
const hammerK = (t: number) => {
  let k = 1;
  for (const th of HITS) {
    const n = (t - th) * FPS; // frames to contact
    if (n >= -11 && n < -7) k = Math.min(k, 1 - smooth((n + 11) / 4));
    else if (n >= -7 && n < 0) k = 0;
  }
  return k;
};
const officer = (cam: CamInfo, t: number, out: Stage) => {
  const fo: FrontOpts = { mode: "stand", expr: "stern", prop: ["hammer", q(hammerK(t), 30)], blink: lidAt(t, 99), facing: 1 };
  out.places.push(person(cam, { i: 99, o: OFFICER, okey: "off" }, 3.35, D0, -31.55, { side: false, mirror: false }, fo, {}));
  blob(out, 3.35, D0, -31.55, 1.1);
  for (const th of HITS) if (t >= th && t < th + 5 / FPS) {
    const u = (t - th) / (5 / FPS);
    out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: 2.95, y: D0 + 1.55, z: -31.0, w: 0.9, h: 0.9 });
  }
};

/** the bowl analogy (shot 8): a kid on the park lawn shakes a bowl of water — the
 *  water sloshes to the side that drops, like the river. The parent watches from
 *  the side. The bowl is an fx card whose water line tilts as the kid shakes it. */
const bowlDraw = (p: Pen, u: number) => {
  // a real bowl from the front: a U-shaped silhouette (open top) with the water
  // surface across it, sloshing side to side as the kid shakes it
  const tilt = 0.28 * Math.sin(u * Math.PI * 2); // water sloshes side to side
  const arc: [number, number][] = [];
  // half-ellipse: left rim (32,168) -> bottom (150,260) -> right rim (268,168); closes flat across the top
  for (let a = 0; a <= 24; a++) { const t = (a / 24) * Math.PI; arc.push([150 + 118 * Math.cos(t), 168 + 92 * Math.sin(t)]); }
  p.poly(arc, "#7b5ac9", 0); // bowl body: open-top U
  p.poly(arc, null, 10);
  p.ell(150, 168, 108, 20, "#4a7fb5", 0); // water surface
  p.stroke([[48, 168 - tilt * 55], [252, 168 + tilt * 55]], 9, "#9fd4e8");
  p.ell(118, 158, 42, 11, "#cfe8f2", 0); // highlight on the water
};
const bowl = (cam: CamInfo, t: number, out: Stage) => {
  const u = clamp01((t - 47.165) / 3.68); // the kid shakes the bowl through the analogy
  const expr: Expr = u < 0.4 ? "smile" : u < 0.8 ? "grin" : "laugh";
  const kid = person(cam, { i: 78, o: KID, okey: "kid" }, BOWL_AT[0] + 0.55, D0, BOWL_AT[2], { side: false, mirror: false },
    { mode: "stand", expr, blink: lidAt(t, 78), tilt: 0 }, {}, 0.72);
  out.places.push(kid);
  blob(out, BOWL_AT[0] + 0.55, D0, BOWL_AT[2], 0.72);
  // the bowl in the kid's hands, tilting as it is shaken
  out.fx.push({ key: `bowl${q(u, 30)}`, cw: 300, ch: 300, draw: (p) => bowlDraw(p, q(u, 30)),
    x: BOWL_AT[0] + 0.55, y: D0 + 0.62, z: BOWL_AT[2] - 0.1, // in the kid's hands, below the chin
    w: 0.62, h: 0.62, rot: 0.18 * Math.sin(t * 6) });
  // a few drops escaping the bowl as it is shaken
  if (u > 0.2 && u < 0.95) {
    const du = (t * 2.2) % 1;
    out.fx.push({ key: `drops${q(du, 30)}`, cw: 300, ch: 300, draw: (p) => fxSplash(p, q(du, 30)),
      x: BOWL_AT[0] + 0.55 + (du - 0.5) * 0.5, y: D0 + 1.35, z: BOWL_AT[2] - 0.05, w: 0.5, h: 0.5 });
  }
  const parent = person(cam, { i: 77, o: PARENT, okey: "parent" }, BOWL_AT[0] - 0.9, D0, BOWL_AT[2] + 0.8, { side: false, mirror: false },
    { mode: "stand", expr: "grin", blink: lidAt(t, 77) }, {});
  out.places.push(parent);
  blob(out, BOWL_AT[0] - 0.9, D0, BOWL_AT[2] + 0.8);
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, b: BridgeState, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  if (s.crowd === "shore" || s.towns) townsfolkAt(cam, t, out); // towns:true also populates shot 10 (the lake sightseers)
  if (s.crowd === "bank") {
    const spots: [number, number, number][] = [[-7.2, D0, -33.6], [-6.1, D0, -32.1], [-5.0, D0, -34.3], [-4.3, D0, -31.6], [-3.4, D0, -33.2],
      [-2.4, D0, -31.9], [-6.8, D0, -35.4], [-4.1, D0, -35.6], [-1.9, D0, -34.6]];
    const ex: Expr[] = ["dazed", "relief", "smile_closed", "pained"];
    sitters(cam, t, out, spots, (i) => ex[i % 4], (i) => i % 4 === 0);
    if (id === 3) crew(id, t, b, cam, out); // the boat is not empty during the quake
    if (id === 9) officer(cam, t, out); // the fault sign is hammered in shot 9 only
  }
  if (s.crowd === "water") {
    crew(id, t, b, cam, out); // boatmen on the flatboat + bank (shots 4-5)
    survivors(id, t, cam, out); // dazed people on the near bank
  }
  if (s.crowd === "tourists") tourists(cam, t, out);
  if (id === 8) bowl(cam, t, out);
  return out;
};

// ---------------- one-off effects ----------------
export const snapFx = (tau: number, at: V3, out: Stage) => {
  if (tau >= SNAP && tau < SNAP + 0.45) {
    const u = (tau - SNAP) / 0.45;
    out.fx.push({ key: `bigburst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: at[0], y: at[1] + 0.12, z: at[2] - 0.15, w: 1.5, h: 1.5 });
  }
};
export const wreckSmokeFx = (tau: number, out: Stage) => {
  // dust columns rising off the caving banks (shots 3-5): big soft puffs drifting
  // up from the riverbanks from the quake (12.08 s) on.
  const u = (tau - QUAKE0) / 8;
  if (u < 0 || u >= 1) return;
  for (const [x, z, s] of [[-14, -32, 1.2], [-8, 32, 1.0], [-4, -33, 0.9], [-12, 33, 0.8]] as const)
    out.fx.push({ key: `dustpuff${q(u, 30)}`, cw: 600, ch: 600, draw: (p) => fxPuff(p, q(u, 30)), x, y: D0 + 3 * s, z, w: 6 * s, h: 6 * s });
};
export const quakeDustFx = wreckSmokeFx; // same dust, called by world.ts for shots 3-5
export const splashFx = (tau: number, out: Stage) => {
  // spray where the boats are thrown over the falls (shot 4): big splashes on the water
  const u = (tau - FALLS0) / 1.1;
  if (u < 0 || u >= 1) return;
  const bx = shipAt(tau).x;
  for (const [dx, z, s] of [[-6, -4, 1], [2, 4, 0.9], [-2, -8, 0.85], [6, 2, 0.8], [-10, 0, 1.2], [0, -6, 0.6]] as const)
    out.fx.push({ key: `splash${q(u, 30)}`, cw: 800, ch: 800, draw: (p) => fxSplash(p, q(u, 30)), x: bx + dx, y: 2.6 * s, z, w: 7 * s, h: 7 * s });
};
export const creakFx = (t: number, pts: V3[], out: Stage, size = 0.8) =>
  pts.forEach(([x, y, z], i) => {
    const u = q((t * 1.3 + i * 0.37) % 1, 30);
    out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x, y, z, w: size, h: size, rot: i * 0.6 - 0.6 });
  });
export { FPS };
