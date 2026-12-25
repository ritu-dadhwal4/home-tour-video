/* Home tour engine: reads window.HOUSE (house.js), builds the home in 3D, plans a camera walk, draws every frame on #out. Units: feet. */
(function () {
'use strict';
const T = THREE, H = window.HOUSE, q = new URLSearchParams(location.search);
const STYLE = q.get('style') || H.style || 'realistic', EVE = (q.get('time') || H.time || 'day') === 'evening';
const FORMAT = q.get('format') || H.format || '9:16', FPS = 30;
const [W, HT] = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], 'half': [960, 1080] }[FORMAT] || [1080, 1920];
const WH = H.height || 9.5, WT = .22, warnings = [];
const warn = m => { if (!warnings.includes(m)) warnings.push(m); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- looks ---------- */
const LOOK = {
  realistic: { ao: 1.05, edge: 0, sat: 1.06, expo: EVE ? 1.12 : 1.24, vig: .2, tint: EVE ? [1.01, .995, .975] : [1.01, 1, .985] },
  cartoon: { ao: .35, edge: 1, sat: 1.08, expo: 1, vig: .08, tint: [1, 1, 1], ink: [.12, .09, .2] },
  game: { ao: .8, edge: .55, sat: 1.22, expo: 1.02, vig: .3, tint: [1.02, .99, .98], ink: [.1, .06, .08] },
  clay: { ao: 1.35, edge: 0, sat: 1, expo: 1.12, vig: .12, tint: [1.02, 1, .97] },
}[STYLE];
if (!LOOK) throw new Error('Unknown style "' + STYLE + '". Use realistic, cartoon, game or clay.');
const TOON = STYLE === 'cartoon', GAME = STYLE === 'game', CLAY = STYLE === 'clay', DUSK = EVE || GAME;

/* ---------- renderer ---------- */
const R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setSize(W, HT, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, W / HT, .12, 900); cam.rotation.order = 'YXZ';
const out = document.getElementById('out'); out.width = W; out.height = HT; const ctx = out.getContext('2d');

/* ---------- colour + materials ---------- */
const hsl = c => { const o = {}; new T.Color(c).getHSL(o, T.SRGBColorSpace); return o; };
const shift = (c, dl) => { const o = hsl(c); return '#' + new T.Color().setHSL(o.h, o.s, clamp(o.l + dl, 0, 1), T.SRGBColorSpace).getHexString(); };
const dark = (c, a) => shift(c, -a), light = (c, a) => shift(c, a);
const styled = c => { const o = hsl(c);
  if (CLAY) { const k = new T.Color().setHSL(.08, .45, .86 + .08 * (o.l - .5), T.SRGBColorSpace); return k.lerp(new T.Color(c), .5); }
  if (TOON) return new T.Color().setHSL(o.h, clamp(o.s * 1.08 + (o.s > .06 ? .03 : 0), 0, 1), clamp(o.l * 1.03 + .02, 0, .96), T.SRGBColorSpace);
  return new T.Color(c); };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tx = (feet, w, h, f, srgb = true) => { const t = new T.CanvasTexture(cvs(w, h, f)); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / feet[0], 1 / feet[1]); return t; };
const plain = TOON || CLAY;
const TEX = {
  wood: () => tx([6, 4], 1024, 768, (g, w, h) => { for (let r = 0; r < 8; r++) { let x = -rnd() * 500; while (x < w) { const L = 380 + rnd() * 330, v = 205 + rnd() * 45; g.fillStyle = `rgb(${v},${v * .98},${v * .95})`; g.fillRect(x, r * h / 8, L, h / 8); if (!plain) for (let k = 0; k < 16; k++) { g.strokeStyle = `rgba(70,40,15,${.03 + rnd() * .09})`; g.lineWidth = .6 + rnd() * 1.8; const y = (r + rnd()) * h / 8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L / 3, y + rnd() * 9 - 4, x + L * .66, y + rnd() * 9 - 4, x + L, y); g.stroke(); } g.fillStyle = 'rgba(40,20,8,.5)'; g.fillRect(x, r * h / 8, 1.6, h / 8); x += L; } g.fillStyle = 'rgba(40,20,8,.45)'; g.fillRect(0, r * h / 8, w, 1.6); } }),
  grain: () => tx([3, 1.2], 512, 256, (g, w, h) => { g.fillStyle = '#f0ece6'; g.fillRect(0, 0, w, h); if (!plain) for (let i = 0; i < 110; i++) { g.strokeStyle = `rgba(60,34,12,${.015 + rnd() * .05})`; g.lineWidth = .5 + rnd() * 1.6; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w / 3, y + rnd() * 14 - 7, w * .66, y + rnd() * 14 - 7, w, y); g.stroke(); } }),
  tile: () => tx([4, 4], 512, 512, (g, w) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 238 + rnd() * 12; g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect(i * 256, j * 256, 256, 256); } g.strokeStyle = 'rgba(110,105,98,.6)'; g.lineWidth = 3; for (const p of [0, 256, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); } }),
  marble: () => tx([8, 8], 1024, 1024, (g, w) => { g.fillStyle = '#f7f5f1'; g.fillRect(0, 0, w, w); if (!plain) for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(125,118,110,${.05 + rnd() * .16})`; g.lineWidth = .6 + rnd() * 3.5; let x = rnd() * w, y = rnd() * w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { const a = x + rnd() * 260 - 70, b = y + rnd() * 260 - 70; g.quadraticCurveTo(x + rnd() * 120 - 60, y + rnd() * 120 - 60, a, b); x = a; y = b; } g.stroke(); } g.strokeStyle = 'rgba(130,125,118,.4)'; g.lineWidth = 2.5; for (const p of [0, 512, 1024]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); } }),
  fabric: () => tx([.34, .34], 128, 128, (g, w) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, w); if (!plain) for (let i = 0; i < 128; i += 4) { g.fillStyle = `rgba(0,0,0,${.015 + rnd() * .03})`; g.fillRect(i, 0, 2, w); g.fillRect(0, i, w, 2); } }),
  carpet: () => tx([3, 3], 256, 256, (g, w) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, w); if (!plain) for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},.09)`; g.fillRect(rnd() * w, rnd() * w, 2, 2); } }),
  grass: () => tx([6, 6], 512, 512, (g, w) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(${rnd() > .5 ? '255,255,255' : '20,50,0'},.16)`; const x = rnd() * w, y = rnd() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 4 - 2, y - 8); g.stroke(); } }),
};
const texCache = {}, tex = n => texCache[n] || (texCache[n] = TEX[n]());
const toonRamp = (() => { const d = new Uint8Array([120, 185, 255]); const t = new T.DataTexture(d, 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
const mats = {};
function mat(c, o = {}) {
  const k = c + JSON.stringify(o); if (mats[k]) return mats[k];
  const color = styled(c), p = { color, map: o.tex ? tex(o.tex) : null };
  let m;
  if (o.glow) { m = new T.MeshBasicMaterial({ color: color.multiplyScalar(o.glow * (DUSK ? 1.5 : 1.05)) }); }
  else if (TOON) m = new T.MeshToonMaterial(Object.assign(p, { gradientMap: toonRamp }));
  else m = new T.MeshStandardMaterial(Object.assign(p, { roughness: CLAY ? .95 : (o.rough ?? .8), metalness: CLAY ? 0 : (o.metal || 0), envMapIntensity: DUSK ? .55 : .72 }));
  return mats[k] = m;
}

/* ---------- geometry helpers ---------- */
function rbox(w, h, d, r) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const n = r > .03 ? 7 : 3, tall = h > w * 1.1 && h > 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv, v = new T.Vector3(), e = new T.Vector3(), b = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const fn = new T.Vector3().fromBufferAttribute(N, i); e.copy(v).normalize(); // rounded corner direction
    const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
    const X = s[0] * b[0] + e.x * r, Y = s[1] * b[1] + e.y * r, Z = s[2] * b[2] + e.z * r; p.setXYZ(i, X, Y, Z); N.setXYZ(i, e.x, e.y, e.z);
    if (Math.abs(fn.y) > .5) uv.setXY(i, X, Z); else { const k = Math.abs(fn.x) > .5 ? Z : X; tall ? uv.setXY(i, Y, k) : uv.setXY(i, k, Y); } }
  return g;
}
const add = (g, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial; g.add(o); return o; };
/* flat-sided box with uv in feet, for walls and floors */
function fbox(g, w, h, d, x, y, z, m) { const b = new T.BoxGeometry(w, h, d), p = b.attributes.position, n = b.attributes.normal, uv = b.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Y = p.getY(i) + y + h / 2, Z = p.getZ(i) + z; if (Math.abs(n.getY(i)) > .5) uv.setXY(i, X, Z); else if (Math.abs(n.getX(i)) > .5) uv.setXY(i, Z, Y); else uv.setXY(i, X, Y); } return add(g, b, m, x, y + h / 2, z); }
const glassM = new T.MeshPhysicalMaterial({ color: CLAY ? '#ffffff' : '#cfe4ec', transparent: true, opacity: .14, roughness: .05, metalness: 0, envMapIntensity: .8, depthWrite: false });
const noNormal = [];
const glass = (g, w, h, d, x, y, z) => { const o = add(g, new T.BoxGeometry(w, h, d), glassM, x, y + h / 2, z); o.castShadow = o.receiveShadow = false; noNormal.push(o); return o; };
const K = {
  mat, dark, light, glass, spin: [], decor: H.decor !== false,
  B: (g, w, h, d, x, y, z, c, o = {}, r = .04) => add(g, rbox(w, h, d, r), mat(c, o), x, y + h / 2, z),
  C: (g, rt, rb, h, x, y, z, c, o = {}) => add(g, new T.CylinderGeometry(rt, rb, h, 28), mat(c, o), x, y + h / 2, z),
  S: (g, r, x, y, z, c, o = {}) => add(g, new T.SphereGeometry(r, 18, 12), mat(c, o), x, y, z),
  P: (g, w, h, x, y, z, kind) => { const t = new T.CanvasTexture(kind === 'screen' ? screenArt(w, h) : wallArt(w, h)); t.colorSpace = T.SRGBColorSpace; const o = add(g, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, color: kind === 'screen' ? '#cfd6dd' : (DUSK ? '#c9bba8' : '#dedede') }), x, y, z); return o; },
};
K.glow = 1;
const screenArt = (w, h) => cvs(256, Math.round(256 * h / w), (g, a, b) => { const l = g.createLinearGradient(0, 0, a, b); l.addColorStop(0, '#16324a'); l.addColorStop(.55, '#2f6f7d'); l.addColorStop(1, '#e0a36a'); g.fillStyle = l; g.fillRect(0, 0, a, b); g.fillStyle = 'rgba(8,18,28,.75)'; g.beginPath(); g.moveTo(0, b); for (let x = 0; x <= a; x += 16) g.lineTo(x, b * .72 - Math.abs(Math.sin(x * .03)) * b * .25); g.lineTo(a, b); g.fill(); });
const wallArt = (w, h) => cvs(256, Math.round(256 * h / w), (g, a, b) => { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, a, b); const c = ['#c9775a', '#2f5d62', '#e0b04c', '#8a9a80', '#d8b9a0']; for (let i = 0; i < 5; i++) { g.fillStyle = c[Math.floor(rnd() * 5)]; g.globalAlpha = .85; g.beginPath(); g.ellipse(a * (.2 + rnd() * .6), b * (.25 + rnd() * .55), a * (.1 + rnd() * .17), b * (.12 + rnd() * .22), rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; });

/* ---------- read the plan ---------- */
const rooms = H.rooms.map(r => Object.assign({ furniture: [] }, r)), byId = Object.fromEntries(rooms.map(r => [r.id, r]));
const isOut = r => /balcony|terrace|garden|porch|patio/.test(r.type || r.id);
const FLOORS = { wood: ['wood', '#b98a5c', .42], tile: ['tile', '#e6e1d8', .3], marble: ['marble', '#f0ebe2', .16], carpet: ['carpet', '#b9ab98', 1], terracotta: ['tile', '#bd6f4c', .7], grass: ['grass', '#6f9a4a', 1], concrete: ['carpet', '#a9a6a0', .8] };
for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) { const a = rooms[i], b = rooms[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oz = Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z); if (ox > .3 && oz > .3) warn(`Rooms "${a.id}" and "${b.id}" overlap by ${ox.toFixed(1)} x ${oz.toFixed(1)} ft.`); }
const OPDEF = { door: [2.9, 0, 7], main: [3.5, 0, 7.2], arch: [4, 0, 7.6], open: [6, 0, 8.6], glassdoor: [6, 0, 7.4], window: [4, 2.9, 4.2] };
const sideLine = (r, s) => s === 'N' ? r.z : s === 'S' ? r.z + r.d : s === 'W' ? r.x : r.x + r.w, horiz = s => s === 'N' || s === 'S';
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' }, INW = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };
const openings = (H.openings || []).map(o => {
  const r = byId[o.room]; if (!r) { warn(`An opening names room "${o.room}", which does not exist.`); return null; }
  if (!OPDEF[o.type]) { warn(`Unknown opening type "${o.type}".`); return null; }
  const [dw, ds, dh] = OPDEF[o.type], hz = horiz(o.side), len = hz ? r.w : r.d, width = Math.min(o.width || dw, len - .5), at = clamp(o.at ?? len / 2, width / 2 + .22, len - width / 2 - .22);
  const u = (hz ? r.x : r.z) + at, p = { ...o, r, hz, u, a: u - width / 2, b: u + width / 2, width, sill: o.sill ?? ds, h: Math.min(o.height || dh, WH - .4 - (o.sill ?? ds)), line: sideLine(r, o.side) };
  p.other = rooms.find(k => k !== r && Math.abs(sideLine(k, OPP[o.side]) - p.line) < .7 && (hz ? k.x : k.z) < p.b - .5 && (hz ? k.x + k.w : k.z + k.d) > p.a + .5);
  p.pass = o.type !== 'window';
  if (p.pass && o.type !== 'main' && !p.other) warn(`The ${o.type} on the ${o.side} side of "${o.room}" does not lead into another room.`);
  if (o.type === 'window' && p.other && !isOut(p.other)) warn(`The window on the ${o.side} side of "${o.room}" opens into "${p.other.id}".`);
  return p;
}).filter(Boolean);
const mainDoor = openings.find(o => o.type === 'main');
if (mainDoor && mainDoor.other) warn(`The main door on side ${mainDoor.side} of "${mainDoor.room}" opens into "${mainDoor.other.id}". Put it on an outside wall.`);
if (!mainDoor) warn('No main door (type "main"), so the tour starts inside the first room.');
const minX = Math.min(...rooms.map(r => r.x)), maxX = Math.max(...rooms.map(r => r.x + r.w)), minZ = Math.min(...rooms.map(r => r.z)), maxZ = Math.max(...rooms.map(r => r.z + r.d)), CX = (minX + maxX) / 2, CZ = (minZ + maxZ) / 2, SPAN = Math.max(maxX - minX, maxZ - minZ);

/* ---------- build ---------- */
const ceil = new T.Group(), hang = new T.Group(), outside = new T.Group(), base = new T.Group(); scene.add(ceil, hang, outside, base);
const TRIM = H.trim || '#f3efe8', FRAME = H.windowFrame || '#3c3a3a', EXT = H.exterior || '#e4dccf';
let mainLeaf = null;
const lights = [];
function wallRun(r, s) {
  const hz = horiz(s), a0 = hz ? r.x : r.z, a1 = a0 + (hz ? r.w : r.d), line = sideLine(r, s), n = INW[s], off = line + (hz ? n[1] : n[0]) * WT / 2;
  const accent = r.accentWall && r.accentWall.side === s, col = accent ? r.accentWall.color : (r.wall || '#efe8dc'), bath = /bath|toilet|wash/.test(r.type || r.id);
  const m = mat(col, bath ? { tex: 'tile', rough: .28 } : { rough: .92 }), skirt = mat(r.trim || TRIM, { rough: .5 });
  const put = (a, b, y, h) => { if (b - a < .02 || h < .02) return; hz ? fbox(scene, b - a, h, WT, (a + b) / 2, y, off, m) : fbox(scene, WT, h, b - a, off, y, (a + b) / 2, m);
    if (y === 0 && !bath && !isOut(r)) { const k = off + (hz ? n[1] : n[0]) * (WT / 2 + .03); hz ? fbox(scene, b - a, .32, .06, (a + b) / 2, 0, k, skirt) : fbox(scene, .06, .32, b - a, k, 0, (a + b) / 2, skirt); } };
  const rail = (r.railing || []).includes(s) || (isOut(r) && !r.railing && !rooms.some(k => k !== r && Math.abs(sideLine(k, OPP[s]) - line) < .7 && (hz ? k.x : k.z) < a1 - .3 && (hz ? k.x + k.w : k.z + k.d) > a0 + .3));
  if (rail) { const L = a1 - a0, mm = mat('#2c2d30', { rough: .4, metal: .7 }); const bar = (u, y, w, h) => hz ? fbox(scene, w, h, .1, u, y, off, mm) : fbox(scene, .1, h, w, off, y, u, mm); bar((a0 + a1) / 2, 3.4, L, .12); bar((a0 + a1) / 2, .25, L, .08); for (let u = a0 + .1; u < a1; u += .42) bar(u, .25, .05, 3.2); return; }
  const hs = openings.filter(o => o.hz === hz && Math.abs(o.line - line) < .7 && o.a < a1 && o.b > a0 && (o.r === r || o.other === r)).map(o => ({ a: Math.max(a0, o.a), b: Math.min(a1, o.b), y: o.sill, h: o.h })).sort((x, y) => x.a - y.a);
  let c = a0; for (const o of hs) { put(c, o.a, 0, WH); put(o.a, o.b, 0, o.y); put(o.a, o.b, o.y + o.h, WH - o.y - o.h); c = Math.max(c, o.b); } put(c, a1, 0, WH);
}
for (const r of rooms) {
  const f = FLOORS[r.floor] || FLOORS[isOut(r) ? 'terracotta' : 'tile'];
  fbox(scene, r.w, .3, r.d, r.x + r.w / 2, -.3, r.z + r.d / 2, mat(r.floorColor || f[1], { tex: f[0], rough: f[2] }));
  for (const s of 'NSEW') wallRun(r, s);
  if (!/garden|terrace/.test(r.type || r.id)) {
    fbox(ceil, r.w, .25, r.d, r.x + r.w / 2, WH, r.z + r.d / 2, mat(r.ceiling || '#f7f5f0', { rough: .95 }));
    if (!isOut(r)) { const nx = Math.max(1, Math.round(r.w / 6)), nz = Math.max(1, Math.round(r.d / 6)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = r.x + r.w * (i + .5) / nx, z = r.z + r.d * (j + .5) / nz; add(ceil, new T.CylinderGeometry(.24, .24, .05, 20), mat('#fff1d6', { glow: 1.6 }), x, WH - .02, z); }
      const L = new T.PointLight(DUSK ? '#ffe2bf' : '#fff3e0', (DUSK ? 58 : 34) * clamp(Math.sqrt(r.w * r.d) / 11, .55, 1.6) * (TOON ? .7 : 1), Math.max(r.w, r.d) * 1.05 + 3, 1.55); L.position.set(r.x + r.w / 2, WH - 1.6, r.z + r.d / 2); scene.add(L); lights.push(L); }
  }
}
for (const o of openings) {
  const g = new T.Group(); g.position.set(o.hz ? o.u : o.line, 0, o.hz ? o.line : o.u); const inw = INW[o.side]; g.rotation.y = Math.atan2(inw[0], inw[1]); scene.add(g); // local +z points into the room that owns it
  const w = o.width, y = o.sill, h = o.h, dp = o.other ? .62 : .5, zc = o.other ? 0 : .06;
  const fm = mat(o.frame ? o.frame : o.type === 'window' || o.type === 'glassdoor' ? FRAME : o.type === 'main' ? '#5a3a26' : TRIM, { rough: .45 });
  if (o.type !== 'open') { for (const s of [-1, 1]) fbox(g, .18, h, dp, s * (w / 2 - .05), y, zc, fm); fbox(g, w + .08, .18, dp, 0, y + h - .1, zc, fm); if (o.type === 'window') fbox(g, w + .3, .14, dp + .25, 0, y - .07, zc, mat(TRIM, { rough: .4 })); }
  if (o.type === 'window' || o.type === 'glassdoor') { glass(g, w - .2, h - .2, .04, 0, y + .05, .05); const n = Math.max(2, Math.round(w / 2.4)); for (let i = 1; i < n; i++) if (o.type === 'window' || Math.abs(i / n - .5) > .3) fbox(g, .1, h, .12, -w / 2 + i * w / n, y, .05, fm); }
  if (o.type === 'door' || o.type === 'main') { const lw = w - .28, pv = new T.Group(), hg = new T.Group(), a0 = o.hz ? o.r.x : o.r.z, L0 = o.hz ? o.r.w : o.r.d, lowNear = o.u - a0 < a0 + L0 - o.u, ax = o.hz ? inw[1] : -inw[0], hs = (lowNear ? -1 : 1) * ax; /* hs: which local side carries the hinge */ hg.scale.x = -hs; hg.position.z = .1; g.add(hg); hg.add(pv); pv.position.x = -lw / 2; o.leaf = { u: o.u + (lowNear ? -1 : 1) * lw / 2, len: lw }; const c = o.color || (o.type === 'main' ? '#7a4a2c' : '#efe9df'); K.B(pv, lw, h - .15, .14, lw / 2, .03, 0, c, { tex: 'grain', rough: .5 }, .02); if (o.capsules) { const cw = (lw - .3) / 6, ch = (h - .5) / 6; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) K.B(pv, cw - .07, ch - .08, .2, .15 + cw * (i + .5), .2 + ch * j, 0, light(c, .02), { rough: .5 }, .09); } else for (const yy of [.5, 3.6]) K.B(pv, lw - .7, yy < 1 ? 2.6 : h - 4.4, .19, lw / 2, yy, 0, light(c, .05), { tex: 'grain', rough: .5 }, .03); for (const z of [-.16, .16]) K.B(pv, .5, .09, .09, lw - .45, 3.25, z, '#c9a66b', { rough: .25, metal: .9 }, .03); if (o.type === 'main') { mainLeaf = pv; K.B(pv, .1, 1.7, .12, lw - .28, 2.6, -.15, '#c9a66b', { rough: .25, metal: .9 }, .03); } else pv.rotation.y = -1.62; }
  const curtain = o.curtain === false ? null : (o.curtain || o.r.curtain || '#e9dfcf');
  if ((o.type === 'window' || o.type === 'glassdoor') && curtain && !/kitchen|bath|toilet|wash/.test(o.r.type || o.r.id)) { const top = Math.min(WH - .5, y + h + .7), full = o.type === 'glassdoor' || w >= 4, ch = full ? top - .12 : h + 1.1, cw = Math.min(1.5, w * .26); K.C(g, .05, .05, w + 1.6, 0, 0, 0, '#c9a66b', { rough: .3, metal: .8 }).rotation.z = Math.PI / 2; g.children[g.children.length - 1].position.set(0, top, .55); for (const s of [-1, 1]) { const p = new T.PlaneGeometry(cw, ch, 48, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin((a.getX(i) / cw + .5) * Math.PI * 9) * .11); p.computeVertexNormals(); const base = mat(curtain, { tex: 'fabric', rough: .95 }), m = base.clone(); m.side = T.DoubleSide; add(g, p, m, s * (w / 2 + .25 - cw * .15), top - ch / 2 - .04, .55); } }
}

const DEF = window.makeFurniture(K), obstacles = [], placed = [];
for (const o of openings) if (o.leaf) { const n = INW[o.side], d = o.hz ? n[1] : n[0], a = o.line, b = o.line + d * o.leaf.len, lo = Math.min(a, b), hi = Math.max(a, b), u = o.leaf.u; obstacles.push({ x0: o.hz ? u - .1 : lo, x1: o.hz ? u + .1 : hi, z0: o.hz ? lo : u - .1, z1: o.hz ? hi : u + .1, h: 7, item: 'open door', r: o.r, leaf: 1 }); }
const NAMES = Object.keys(DEF);
function lParts(x, z, w, d, rot, flip, h, r) { const c = Math.cos(rot), s = Math.sin(rot), k = flip ? -1 : 1; return [[-w / 2, w / 2, -d / 2, -d / 2 + 3], [w / 2 - 2.6, w / 2, -d / 2 + 3, d / 2]].map(([a, b, e, f]) => { const p = [[a * k, e], [b * k, f]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); return { x0: Math.min(p[0][0], p[1][0]), x1: Math.max(p[0][0], p[1][0]), z0: Math.min(p[0][1], p[1][1]), z1: Math.max(p[0][1], p[1][1]), h, item: 'l_sofa', r, own: x + '|' + z }; }); }
for (const r of rooms) for (const f of r.furniture) {
  const d = DEF[f.item]; if (!d) { warn(`"${f.item}" in "${r.id}" is not in the furniture list, so it was skipped.`); continue; }
  const fl = d[5] || {}, w = f.w || d[0], h = f.h || d[1], dd = f.d || d[2]; let x, z, rot;
  if (f.wall) { const s = f.wall, hz = horiz(s), at = f.at ?? (hz ? r.w : r.d) / 2, gap = WT + (f.gap ?? (fl.wall ? 0 : .08)); rot = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 }[s]; x = hz ? r.x + at : s === 'W' ? r.x + gap + dd / 2 : r.x + r.w - gap - dd / 2; z = hz ? (s === 'N' ? r.z + gap + dd / 2 : r.z + r.d - gap - dd / 2) : r.z + at; }
  else { x = r.x + (f.x ?? r.w / 2); z = r.z + (f.z ?? r.d / 2); rot = (f.rot || 0) * Math.PI / 180; }
  const turned = Math.abs(Math.sin(rot)) > .7, bw = turned ? dd : w, bd = turned ? w : dd;
  if (!fl.ceil) { const over = Math.max(r.x - (x - bw / 2), x + bw / 2 - r.x - r.w, r.z - (z - bd / 2), z + bd / 2 - r.z - r.d); if (over > .15) { warn(`${f.item} in "${r.id}" sticks ${over.toFixed(1)} ft through a wall. Move it or make it smaller.`); x = clamp(x, r.x + WT + bw / 2, Math.max(r.x + WT + bw / 2, r.x + r.w - WT - bw / 2)); z = clamp(z, r.z + WT + bd / 2, Math.max(r.z + WT + bd / 2, r.z + r.d - WT - bd / 2)); } }
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; if (f.flip) g.scale.x = -1; d[4](g, w, h, dd, f.color || d[3], f, f.y ?? (fl.ceil ? WH : fl.wall || 0)); (fl.ceil ? hang : scene).add(g);
  const box = { x0: x - bw / 2, x1: x + bw / 2, z0: z - bd / 2, z1: z + bd / 2, h, item: f.item, r }; if (!fl.ceil) placed.push({ ...box, x, z, flat: fl.flat, wall: fl.wall });
  if (!fl.wall && !fl.ceil && !fl.flat) for (const box of f.item === 'l_sofa' ? lParts(x, z, w, dd, rot, f.flip, h, r) : [{ x0: x - bw / 2, x1: x + bw / 2, z0: z - bd / 2, z1: z + bd / 2, h, item: f.item, r }]) { for (const o of obstacles) if (o.r === r && !(o.leaf && h < 1) && !(o.own && o.own === box.own)) { const ox = Math.min(o.x1, box.x1) - Math.max(o.x0, box.x0), oz = Math.min(o.z1, box.z1) - Math.max(o.z0, box.z0); if (ox > (o.leaf ? .12 : .35) && oz > .35) warn(o.leaf ? `${f.item} in "${r.id}" is in the way of an open door leaf.` : `${f.item} and ${o.item} overlap in "${r.id}".`); }
    for (const o of openings) if (o.pass) { const a = o.hz ? [box.x0, box.x1, box.z0, box.z1] : [box.z0, box.z1, box.x0, box.x1]; if (a[0] < o.b - .5 && a[1] > o.a + .5 && a[2] < o.line + 1.2 && a[3] > o.line - 1.2) warn(`${f.item} in "${r.id}" blocks the ${o.type} on side ${o.side} of "${o.r.id}".`); }
    const pd = fl.pad || 0; obstacles.push({ ...box, x0: box.x0 - pd * (turned ? 1 : .3), x1: box.x1 + pd * (turned ? 1 : .3), z0: box.z0 - pd * (turned ? .3 : 1), z1: box.z1 + pd * (turned ? .3 : 1) }); }
}

/* outside world */
const floorNo = H.floorNumber || 0, GY = -.35 - floorNo * 10.5;
const skyTex = (() => { const c = cvs(2048, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h * .54), S = GAME ? ['#3d4f9a', '#e87a5d', '#ffc067'] : EVE ? ['#27365f', '#a5688a', '#f5b27a'] : TOON ? ['#3fa7ec', '#8fd6fb', '#e8f8ff'] : CLAY ? ['#efe3d3', '#f4eadd', '#f8f1e7'] : ['#4f8fcf', '#a5cdec', '#eaf3f7']; l.addColorStop(0, S[0]); l.addColorStop(.62, S[1]); l.addColorStop(1, S[2]); g.fillStyle = l; g.fillRect(0, 0, w, h); if (!CLAY) for (let i = 0; i < 26; i++) { const x = rnd() * w, y = h * (.2 + rnd() * .25), s = 25 + rnd() * 60; for (let k = 0; k < 7; k++) { const X = x + (k - 3) * s * .5, Y = y + Math.abs(3 - k) * s * .07, q = s * (.8 - Math.abs(k - 3) * .13); if (TOON) g.fillStyle = '#ffffff'; else { const c = DUSK ? '255,214,184' : '255,255,255', e = g.createRadialGradient(X, Y, 0, X, Y, q); e.addColorStop(0, `rgba(${c},.42)`); e.addColorStop(1, `rgba(${c},0)`); g.fillStyle = e; } g.save(); g.translate(0, Y * .5); g.scale(1, .5); g.beginPath(); g.arc(X, Y, q, 0, 7); g.fill(); g.restore(); } } }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; return t; })();
const studio = (() => { const S = { realistic: EVE ? ['#2b2f3f', '#6b5a5c'] : ['#b9cbd4', '#f7f3ec'], cartoon: ['#58c4f0', '#c8f0ff'], game: ['#39407c', '#f0895f'], clay: ['#ecdccb', '#f8f0e6'] }[STYLE]; const t = new T.CanvasTexture(cvs(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, S[0]); l.addColorStop(1, S[1]); g.fillStyle = l; g.fillRect(0, 0, w, h); })); t.colorSpace = T.SRGBColorSpace; return t; })();
fbox(outside, 900, .1, 900, CX, GY - .1, CZ, mat(CLAY ? '#e9dccb' : TOON ? '#7fc35a' : '#8d9c72', { tex: 'grass', rough: 1 }));
for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, d = SPAN * .8 + 22 + rnd() * 130, x = CX + Math.cos(a) * d, z = CZ + Math.sin(a) * d; if (i % 3 === 0 && d > SPAN + 60) { const h = 18 + rnd() * 60, w = 16 + rnd() * 18, c = ['#d9cfc0', '#c4b6a4', '#b9c0c4', '#d8b99a'][i % 4]; fbox(outside, w, h, w, x, GY, z, mat(c)); for (let y = 5; y < h - 4; y += 9) fbox(outside, w + .2, 3.2, w + .2, x, GY + y, z, mat(DUSK && i % 2 ? '#e9b56a' : '#5d6f7c', {})); }
  else if (GAME) { const h = 16 + rnd() * 10; K.C(outside, .4, .7, h, x, GY, z, '#7a5a3f'); for (let k = 0; k < 8; k++) { const p = K.B(outside, 7, .15, 1.2, x + Math.cos(k * .785) * 3, GY + h - .4, z + Math.sin(k * .785) * 3, '#4f7f3f', {}, .05); p.rotation.set(0, -k * .785, -.35); } }
  else { const h = 7 + rnd() * 8; K.C(outside, .4, .6, h, x, GY, z, '#7a5a3f'); for (let k = 0; k < 4; k++) K.S(outside, 3 + rnd() * 2, x + rnd() * 4 - 2, GY + h + rnd() * 4, z + rnd() * 4 - 2, k % 2 ? '#5d8a45' : '#74a055'); } }
fbox(base, maxX - minX + 5, .8, maxZ - minZ + 5, CX, -1.15, CZ, mat(CLAY ? '#d9a88a' : TOON ? '#ffd166' : '#d8cfc1', { rough: .8 }));
if (mainDoor) { const n = INW[mainDoor.side], g = new T.Group(); g.position.set(mainDoor.hz ? mainDoor.u : mainDoor.line, 0, mainDoor.hz ? mainDoor.line : mainDoor.u); g.rotation.y = Math.atan2(n[0], n[1]); outside.add(g); fbox(g, 11, .3, 9, 0, -.33, -4.6, mat('#d9d2c5', { tex: 'tile', rough: .5 })); const deco = H.entrance === 'decorated'; if (deco) DEF.door_mat[4](g.add(new T.Group()).children.at(-1), 2.8, .06, 1.5, '#8a6a4a'); if (deco) g.children.at(-1).position.z = -1.3; if (deco) for (const s of [-1, 1]) { const p = new T.Group(); p.position.set(s * (mainDoor.width / 2 + 1.3), 0, -1.2); g.add(p); DEF.plant[4](p, 1.5, 3.6, 1.5, '#5f8a4c'); K.B(g, .35, .9, .35, s * (mainDoor.width / 2 + .7), 5.6, -.35, '#ffe0a8', { glow: 1.6 }, .05); } fbox(g, 11, WH + .5, .1, 0, 0, -.06, mat(EXT, { rough: .95 })); const wall = g.children.at(-1); wall.visible = false; const e = mat(EXT, { rough: .95 }), w = mainDoor.width / 2; for (const s of [-1, 1]) fbox(g, 5.5 - w, WH + .4, .1, s * (w + (5.5 - w) / 2), 0, -.06, e); fbox(g, w * 2, WH + .4 - mainDoor.h, .1, 0, mainDoor.h, -.06, e); const L = new T.PointLight('#ffd9a8', DUSK ? 45 : 12, 16, 1.5); L.position.set(0, 7.5, -3); g.add(L); }

scene.fog = new T.Fog(CLAY ? '#f8f1e7' : GAME ? '#ffc067' : EVE ? '#f5b27a' : TOON ? '#e8f8ff' : '#e3edf0', 130, 420);

/* lights */
{ const e = new T.Scene(); e.background = new T.Color(CLAY ? '#d9d2c8' : DUSK ? '#6b6069' : '#a9a6a0'); const pan = (x, y, z, s, c, i) => { const m = new T.Mesh(new T.SphereGeometry(s, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); }; pan(0, 9, 0, 3.5, DUSK ? '#ffe3c4' : '#ffffff', 5); pan(9, 3, 3, 2.6, DUSK ? '#ff9c66' : '#e8f3ff', 5); pan(-8, 2, -5, 2, '#fff0dc', 2.4); if (!TOON) scene.environment = new T.PMREMGenerator(R).fromScene(e, .06).texture; }
scene.add(new T.HemisphereLight(DUSK ? '#ffe6d2' : '#ffffff', DUSK ? '#6d5560' : '#c9b8a4', TOON ? (EVE ? 1.5 : 2.1) : CLAY ? .75 : DUSK ? .32 : .5));
const sun = new T.DirectionalLight(GAME ? '#ffb070' : EVE ? '#ff9d66' : '#fff1da', TOON ? 1.5 : CLAY ? 2 : DUSK ? 2.6 : 3.4); { const a = (H.sunAngle ?? 215) * Math.PI / 180, el = DUSK ? .52 : .8; sun.position.set(CX + Math.cos(a) * 80, 80 * el, CZ + Math.sin(a) * 80); sun.target.position.set(CX, 0, CZ); scene.add(sun, sun.target); sun.castShadow = true; const c = sun.shadow.camera, s = SPAN * .8 + 6; c.left = c.bottom = -s; c.right = c.top = s; c.near = 5; c.far = 240; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 4; }

/* ---------- post: ambient occlusion, ink lines, grading ---------- */
const rtC = new T.WebGLRenderTarget(W, HT, { type: T.HalfFloatType, samples: 4 }), rtN = new T.WebGLRenderTarget(W, HT, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); rtN.depthTexture = new T.DepthTexture(W, HT, T.UnsignedIntType);
const rtA = new T.WebGLRenderTarget(W, HT), rtB = new T.WebGLRenderTarget(W, HT), nm = new T.MeshNormalMaterial({ side: T.DoubleSide });
const fs = new T.Scene(), fc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); fs.add(quad); quad.frustumCulled = false;
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const common = 'varying vec2 v;uniform sampler2D tN,tD;uniform vec2 res;uniform mat4 P,Pi;vec3 pos(vec2 u){float d=texture2D(tD,u).x;vec4 p=Pi*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}vec3 nor(vec2 u){return normalize(texture2D(tN,u).xyz*2.-1.);}';
const U = { tN: { value: rtN.texture }, tD: { value: rtN.depthTexture }, res: { value: new T.Vector2(W, HT) }, P: { value: cam.projectionMatrix }, Pi: { value: cam.projectionMatrixInverse } };
const aoM = new T.ShaderMaterial({ uniforms: { ...U, rad: { value: 1.5 } }, vertexShader: VS, fragmentShader: common + `uniform float rad;float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){if(texture2D(tD,v).x>.99999){gl_FragColor=vec4(1.);return;}vec3 p=pos(v),n=nor(v);float a0=h(gl_FragCoord.xy)*6.2831,occ=0.;vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);
for(int i=0;i<24;i++){float f=(float(i)+.5)/24.,a=a0+float(i)*2.39996,r=sqrt(f),zz=sqrt(1.-f*.92);vec3 s=(t*cos(a)*r+b*sin(a)*r+n*zz)*rad*mix(.12,1.,fract(f*7.31+a0*.159));vec3 q=p+n*.03+s;vec4 c=P*vec4(q,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;float z=pos(u).z;occ+=step(q.z+.04,z)*smoothstep(0.,1.,rad/max(abs(p.z-z),.001));}
gl_FragColor=vec4(vec3(1.-occ/24.),1.);}` });
const blM = new T.ShaderMaterial({ uniforms: { ...U, tA: { value: null }, dir: { value: new T.Vector2() } }, vertexShader: VS, fragmentShader: common + `uniform sampler2D tA;uniform vec2 dir;void main(){float z=pos(v).z,s=0.,w=0.;vec3 n=nor(v);for(int i=-5;i<=5;i++){vec2 u=v+dir*float(i)/res;float k=exp(-float(i*i)/14.)*exp(-abs(pos(u).z-z)*4.)*pow(max(dot(nor(u),n),0.),6.)+1e-5;s+=texture2D(tA,u).x*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}` });
const coM = new T.ShaderMaterial({ uniforms: { ...U, tC: { value: rtC.texture }, tA: { value: rtA.texture }, ao: { value: LOOK.ao }, edge: { value: LOOK.edge }, sat: { value: LOOK.sat }, vig: { value: LOOK.vig }, expo: { value: LOOK.expo }, tint: { value: new T.Vector3(...LOOK.tint) }, ink: { value: new T.Vector3(...(LOOK.ink || [0, 0, 0])) }, film: { value: TOON ? 0 : 1 } }, vertexShader: VS, fragmentShader: common + `uniform sampler2D tC,tA;uniform float ao,edge,sat,vig,expo,film;uniform vec3 tint,ink;
vec3 aces(vec3 x){x*=.82;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(tC,v).rgb;float A=texture2D(tA,v).x;c*=mix(vec3(1.),mix(vec3(.12,.08,.06),vec3(1.),pow(A,1.5)),min(ao,1.));if(ao>1.)c*=mix(1.,A,ao-1.);
c*=expo*tint;c=film>.5?aces(c):clamp(c,0.,1.);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,sat);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
if(edge>0.){vec2 e=1.6/res;float z=pos(v).z;vec3 n=nor(v);float g=0.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(e.x,0.):i==1?vec2(0.,e.y):i==2?vec2(-e.x,0.):vec2(0.,-e.y);float zz=pos(v+o).z;g=max(g,smoothstep(.05,.11,abs(zz-z)/max(1.,-z*.35)));g=max(g,smoothstep(.35,.7,1.-dot(nor(v+o),n)));}g*=smoothstep(220.,60.,-z);c=mix(c,ink,g*edge);}
vec2 d=v-.5;c*=1.-vig*smoothstep(.25,.85,length(d)*1.25);gl_FragColor=vec4(c,1.);}` });
const pass = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(fs, fc); };
function draw(aerial) {
  ceil.visible = !aerial; hang.visible = !aerial; outside.visible = !aerial; base.visible = aerial;
  const bg = aerial ? studio : skyTex; scene.background = bg; scene.backgroundIntensity = 1;
  aoM.uniforms.rad.value = aerial ? 2.6 : 1.5;
  R.setRenderTarget(rtC); R.setClearColor(0, 1); R.render(scene, cam);
  scene.background = null; for (const o of noNormal) o.visible = false; scene.overrideMaterial = nm; R.shadowMap.autoUpdate = false; R.setRenderTarget(rtN); R.setClearColor('#8080ff', 1); R.render(scene, cam); scene.overrideMaterial = null; R.shadowMap.autoUpdate = true; for (const o of noNormal) o.visible = true;
  pass(aoM, rtA); blM.uniforms.tA.value = rtA.texture; blM.uniforms.dir.value.set(1.6, 0); pass(blM, rtB); blM.uniforms.tA.value = rtB.texture; blM.uniforms.dir.value.set(0, 1.6); pass(blM, rtA); pass(coM, null);
}

/* ---------- walkable grid + path ---------- */
const CS = .25, gx0 = minX - 12, gz0 = minZ - 12, NX = Math.ceil((maxX - minX + 24) / CS), NZ = Math.ceil((maxZ - minZ + 24) / CS);
function makeGrid(level) {
  const g = new Uint8Array(NX * NZ), rad = .85;
  const fill = (x0, x1, z0, z1, v) => { for (let j = Math.max(0, Math.ceil((z0 - gz0) / CS)); j <= Math.min(NZ - 1, Math.floor((z1 - gz0) / CS)); j++) for (let i = Math.max(0, Math.ceil((x0 - gx0) / CS)); i <= Math.min(NX - 1, Math.floor((x1 - gx0) / CS)); i++) g[j * NX + i] = v; };
  for (const r of rooms) fill(r.x + WT + rad, r.x + r.w - WT - rad, r.z + WT + rad, r.z + r.d - WT - rad, 1);
  if (level < 2) for (const o of obstacles) if (level === 0 || o.h > 3.3) fill(o.x0 - rad, o.x1 + rad, o.z0 - rad, o.z1 + rad, 0);
  for (const o of openings) if (o.pass) { const m = Math.min(.75, o.width / 2 - .3), L = 1.5; o.hz ? fill(o.a + m, o.b - m, o.line - L, o.line + L, 1) : fill(o.line - L, o.line + L, o.a + m, o.b - m, 1); }
  if (mainDoor) { const n = INW[mainDoor.side], d = 9, x = mainDoor.hz ? mainDoor.u : mainDoor.line, z = mainDoor.hz ? mainDoor.line : mainDoor.u; fill(x - (n[0] ? (n[0] > 0 ? d : 0) : .9), x + (n[0] ? (n[0] > 0 ? 0 : d) : .9), z - (n[1] ? (n[1] > 0 ? d : 0) : .9), z + (n[1] ? (n[1] > 0 ? 0 : d) : .9), 1); }
  return g;
}
const grids = [0, 1, 2].map(makeGrid), cell = p => [clamp(Math.round((p[0] - gx0) / CS), 0, NX - 1), clamp(Math.round((p[1] - gz0) / CS), 0, NZ - 1)], pt = k => [gx0 + (k % NX) * CS, gz0 + Math.floor(k / NX) * CS];
function snap(g, p, r) { let best = -1, bd = 1e9; const [ci, cj] = cell(p); for (let j = Math.max(0, cj - 48); j < Math.min(NZ, cj + 48); j++) for (let i = Math.max(0, ci - 48); i < Math.min(NX, ci + 48); i++) if (g[j * NX + i]) { const w = pt(j * NX + i); if (r && !inRoom(r, w)) continue; const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = j * NX + i; } } return best; }
const inRoom = (r, p, m = 0) => p[0] > r.x + m && p[0] < r.x + r.w - m && p[1] > r.z + m && p[1] < r.z + r.d - m;
function astar(g, a, b) {
  const D = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), heap = [], bx = b % NX, bz = Math.floor(b / NX), hh = k => Math.hypot(k % NX - bx, Math.floor(k / NX) - bz);
  const push = (k, f) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let l = 2 * i + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  D[a] = 0; push(a, hh(a)); while (heap.length) { const [, k] = pop(); if (k === b) break; const i = k % NX, j = Math.floor(k / NX); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const n = (j + dj) * NX + i + di; if (i + di < 0 || i + di >= NX || !g[n]) continue; const c = D[k] + Math.hypot(di, dj); if (c < D[n] - 1e-4) { D[n] = c; from[n] = k; push(n, c + hh(n)); } } }
  if (D[b] > 1e8) return null; const o = []; for (let k = b; k !== -1; k = from[k]) o.push(pt(k)); return o.reverse();
}
const clear = (g, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12); for (let i = 0; i <= n; i++) { const [x, z] = cell([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); if (!g[z * NX + x]) return false; } return true; };
function route(a, b, rb) {
  for (let L = 0; L < 3; L++) { const g = grids[L], s = snap(g, a), e = snap(g, b, rb); if (s < 0 || e < 0) continue; const p = astar(g, s, e); if (!p) continue; if (L === 2 && rb) warn(`Furniture blocks the way into "${rb.id}", so the camera passes through some of it. Move it away from the door.`);
    const o = [p[0]]; let i = 0; while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !clear(g, p[i], p[j])) j--; o.push(p[j]); i = j; } const d = []; for (let k = 0; k < o.length - 1; k++) { const n = Math.max(1, Math.round(Math.hypot(o[k + 1][0] - o[k][0], o[k + 1][1] - o[k][1]) / .1)); for (let m = 0; m < n; m++) d.push([lerp(o[k][0], o[k + 1][0], m / n), lerp(o[k][1], o[k + 1][1], m / n)]); } d.push(o.at(-1)); return d; } return null;
}

/* ---------- shot list ---------- */
const VF = FORMAT === '9:16' ? 82 : FORMAT === 'half' ? 70 : FORMAT === '1:1' ? 66 : 56, HFOV = 2 * Math.atan(Math.tan(VF * Math.PI / 360) * W / HT), EYE = 4.9;
const yawTo = (a, b) => Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
function viewpoint(r, entry) {
  if (r.view) { const w = p => p && [r.x + p[0], r.z + p[1]]; return { v: [r.x + r.view.x, r.z + r.view.z], look: r.view.from && r.view.to ? { from: w(r.view.from), to: w(r.view.to) } : w(r.view.look) }; }
  let best = null, bs = -1e9; const dg = Math.hypot(r.w, r.d);
  for (let L = 0; L < 3 && !best; L++) for (let j = 0; j < NZ; j += 2) for (let i = 0; i < NX; i += 2) { const k = j * NX + i; if (!grids[L][k]) continue; const p = pt(k); if (!inRoom(r, p, WT + .8)) continue; const de = Math.hypot(p[0] - entry[0], p[1] - entry[1]); if (de > Math.max(4.5, dg * .62)) continue; const P = panorama(r, p), y = yawTo(entry, p), turn = de < 1 ? 0 : Math.min(Math.abs(wrap(y - P.A)), Math.abs(wrap(y - P.B))), s = P.score - .07 * de - 1.8 * turn; if (s > bs) { bs = s; best = p; } }
  return { v: best || [r.x + r.w / 2, r.z + r.d / 2] };
}
/* how far you can see from v in each direction, and the best stretch to pan across */
const NR = 48, RS = Math.PI * 2 / NR;
function sight(r, v, yaw) { const dx = -Math.sin(yaw), dz = -Math.cos(yaw); let t = Math.min(dx > 0 ? (r.x + r.w - v[0]) / dx : dx < 0 ? (r.x - v[0]) / dx : 99, dz > 0 ? (r.z + r.d - v[1]) / dz : dz < 0 ? (r.z - v[1]) / dz : 99);
  for (const o of obstacles) if (o.r === r && o.h > 4.4) { const a = [(o.x0 - v[0]) / dx, (o.x1 - v[0]) / dx], b = [(o.z0 - v[1]) / dz, (o.z1 - v[1]) / dz], lo = Math.max(Math.min(...a), Math.min(...b)), hi = Math.min(Math.max(...a), Math.max(...b)); if (hi > Math.max(lo, 0) && lo < t) t = Math.max(0, lo); } return t; }
const parts = p => { const w = p.x1 - p.x0, d = p.z1 - p.z0, L = Math.max(w, d), n = p.wall ? 1 : Math.max(1, Math.round(L / 2.6)); return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, a = w >= d; return a ? { ...p, x0: p.x0 + w * i / n, x1: p.x0 + w * (i + 1) / n, x: p.x0 + w * t } : { ...p, z0: p.z0 + d * i / n, z1: p.z0 + d * (i + 1) / n, z: p.z0 + d * t }; }); };
function panorama(r, v, fixed) {
  const d = [], q = []; for (let i = 0; i < NR; i++) d.push(sight(r, v, i * RS)); const its = placed.filter(p => p.r === r && !p.flat);
  const gain = new Array(NR).fill(0); for (const p0 of its) for (const p of parts(p0)) { const a = yawTo(v, [p.x, p.z]), D = Math.hypot(p.x - v[0], p.z - v[1]); if (sight(r, v, a) < D - Math.max(p.x1 - p.x0, p.z1 - p.z0) / 2 - .6) continue; const i = ((Math.round(a / RS) % NR) + NR) % NR; gain[i] += Math.min(3, Math.sqrt((p.x1 - p.x0) * (p.z1 - p.z0)) * .55 + (p.wall ? .4 : 0)) * (D < 1.8 ? .1 : D < 3 ? .5 : p.h > 4.4 && !p.wall && D < 6 ? .25 : 1); }
  const hw = Math.max(1, Math.round(HFOV / 2 / RS)); for (let i = 0; i < NR; i++) { let s = 0, m = 99; for (let j = -hw; j <= hw; j++) { const e = (i + j + NR) % NR; s += Math.min(d[e], 14) / (2 * hw + 1) + gain[e]; m = Math.min(m, d[e]); } q.push(s - Math.max(0, 4 - m) * 1.5); }
  let c = 0; if (fixed) c = ((Math.round(yawTo(v, fixed) / RS) % NR) + NR) % NR; else for (let i = 1; i < NR; i++) if (q[i] > q[c]) c = i;
  let lo = 0, hi = 0; const lim = fixed ? 3 : 9, sw = Math.max(1, Math.round(hw * .6)), seen = i => { for (let j = -sw; j <= sw; j++) if (gain[(i + j + NR * 2) % NR] > .35) return true; return false; }, ok = i => q[(c + i + NR * 2) % NR] > q[c] * .7 && (seen(c + i) || !its.length); for (;;) { const a = hi < lim && ok(hi + 1), b = lo > -lim && ok(lo - 1); if (hi - lo >= 13 || (!a && !b)) break; if (a && (!b || q[(c + hi + 1) % NR] >= q[(c + lo - 1 + NR) % NR])) hi++; else lo--; }
  let s = 0; for (let i = lo; i <= hi; i++) s += q[(c + i + NR) % NR]; return { score: s / (hi - lo + 1) + (hi - lo) * .22, A: (c + lo - (hi === lo ? .8 : 0)) * RS, B: (c + hi + (hi === lo ? .8 : 0)) * RS };
}
function sweep(r, v, look, inYaw) { if (look && look.from) { const a = yawTo(v, look.from); return [a, a + wrap(yawTo(v, look.to) - a)]; } const { A, B } = panorama(r, v, look); return Math.abs(wrap(inYaw - A)) < Math.abs(wrap(inYaw - B)) ? [A, B] : [B, A]; }
const tour = (H.tour || rooms.map(r => r.id)).filter(id => byId[id] || warn(`The tour names "${id}", which is not a room.`)).map(id => byId[id]);
const linked = (a, b) => openings.some(o => o.pass && ((o.r === a && o.other === b) || (o.r === b && o.other === a)));
function plan(rate) {
  const F = [], cuts = [], DT = 1 / FPS; let pos, yaw, prev = null, start;
  const V = 4.3 * rate, put = (room, extra) => F.push({ x: pos[0], z: pos[1], yaw, room, ...extra });
  if (mainDoor) { const n = INW[mainDoor.side], c = [mainDoor.hz ? mainDoor.u : mainDoor.line, mainDoor.hz ? mainDoor.line : mainDoor.u]; start = [c[0] - n[0] * 7, c[1] - n[1] * 7]; pos = start.slice(); yaw = yawTo(start, c); for (let i = 0; i < FPS * 1.5 / rate; i++) { pos = [start[0] + n[0] * i * DT * .5 * rate, start[1] + n[1] * i * DT * .5 * rate]; put(null, { door: ss((i * DT * rate - .35) / 1.15) }); } }
  for (const r of tour) {
    const c0 = [r.x + r.w / 2, r.z + r.d / 2]; let probe = pos ? route(pos, c0, r) : null, entry = c0;
    if (pos && !probe) warn(`There is no doorway route into "${r.id}". Add a door, arch or open side.`);
    if (probe) { const i = probe.findIndex(p => inRoom(r, p, .2)); if (i >= 0) entry = probe[i]; } else { const o = openings.find(o => o.pass && (o.r === r || o.other === r)); if (o) entry = [o.hz ? o.u : o.line, o.hz ? o.line : o.u]; }
    const vp = viewpoint(r, entry); let path = pos ? route(pos, vp.v, r) : null, cut = !path;
    if (path) { let len = path.length * .1, k = path.findIndex(p => inRoom(r, p)); if (prev && (!linked(prev, r) || len > 24)) { path = path.slice(Math.max(0, k - 45)); cut = true; } }
    if (!path) path = [vp.v];
    if (cut && F.length) { cuts.push(F.length); }
    if (cut) { pos = path[0].slice(); const a = path[Math.min(path.length - 1, 30)]; yaw = path.length > 1 ? yawTo(pos, a) : sweep(r, vp.v, vp.look, 0)[0]; }
    const inK = path.findIndex(p => inRoom(r, p)), BL = clamp((path.length - Math.max(0, inK)) * .1 + 1.5, 3, 13), end = path.at(-1); let s = 0, v = cut ? V * .6 : 0; const n = path.length - 1; const sw = sweep(r, end, vp.look, n > 5 ? yawTo(path[Math.max(0, n - 20)], end) : yaw); let guard = 0;
    while (s < n * .1 - .02 && guard++ < 1200) { const rem = n * .1 - s, ah = path[Math.min(n, Math.round((s + 3.2) / .1))]; let want = rem > 1 ? yawTo(pos, ah) : sw[0]; if (rem < BL) want = yaw + wrap(wrap(sw[0] - yaw) * ss(1 - (rem - .5) / (BL - .5)) + wrap(want - yaw) * (1 - ss(1 - (rem - .5) / (BL - .5)))); const er = wrap(want - yaw), mx = 1.25 * rate * DT; yaw += clamp(er * .12, -mx, mx); const tv = V * clamp(1.15 - Math.abs(er) / 1.5, .12, 1) * clamp(rem / 2.2 + .15, .15, 1); v += clamp(tv - v, -V * DT * 1.6, V * DT * 1.6); s += v * DT; const f = clamp(s / .1, 0, n), i = Math.min(n - 1, Math.floor(f)); pos = [lerp(path[i][0], path[i + 1][0], f - i), lerp(path[i][1], path[i + 1][1], f - i)]; put(r); }
    const y0 = yaw, d1 = wrap(sw[0] - y0), t1 = Math.abs(d1) / (.9 * rate), d2 = sw[1] - sw[0], t2 = Math.max(2.2 / rate, Math.abs(d2) / (.42 * rate)), p0 = pos.slice(), fw = [-Math.sin(sw[0] + d2 / 2), -Math.cos(sw[0] + d2 / 2)]; const can = clear(grids[1], p0, [p0[0] + fw[0], p0[1] + fw[1]]) ? .9 : 0;
    for (let t = 0; t < t1; t += DT) { yaw = y0 + d1 * ss(t / t1); put(r); }
    for (let t = 0; t < t2; t += DT) { const k = ss(t / t2); yaw = y0 + d1 + d2 * k; pos = [p0[0] + fw[0] * can * k, p0[1] + fw[1] * can * k]; put(r); }
    prev = r;
  }
  const seg = [0, ...cuts, F.length]; for (let k = 0; k < seg.length - 1; k++) { const a = seg[k], b = seg[k + 1]; for (let i = a + 1; i < b; i++) F[i].yaw = F[i - 1].yaw + wrap(F[i].yaw - F[i - 1].yaw); for (const [key, sg] of [['yaw', 9], ['x', 7], ['z', 7]]) { const src = []; for (let i = a; i < b; i++) src.push(F[i][key]); for (let i = a; i < b; i++) { let s = 0, w = 0; for (let j = -sg * 2; j <= sg * 2; j++) { const q = clamp(i - a + j, 0, b - a - 1), g = Math.exp(-j * j / (2 * sg * sg / 2)); s += src[q] * g; w += g; } F[i][key] = s / w; } }
    for (let i = a; i < b; i++) { if (k > 0) F[i].fade = Math.max(F[i].fade || 0, 1 - (i - a) / 9); if (k < seg.length - 2) F[i].fade = Math.max(F[i].fade || 0, 1 - (b - 1 - i) / 9); } }
  return F;
}
const INTRO = Math.round(FPS * (CLAY ? 5.5 : 4)), OUTRO = Math.round(FPS * 4.5);
let frames = plan(1); const goal = +(q.get('duration') || H.duration || 0); if (goal) { const natural = frames.length / FPS, r = clamp(natural / Math.max(8, goal - (INTRO + OUTRO) / FPS), .75, 1.7); frames = plan(r); if (r === 1.7) warn(`${goal}s is too short for ${tour.length} rooms. Visit fewer rooms, or allow about ${Math.round((frames.length + INTRO + OUTRO) / FPS)}s.`); }
const TOTAL = INTRO + frames.length + OUTRO, runs = []; frames.forEach((f, i) => { const l = runs.at(-1); if (!l || l.room !== f.room) runs.push({ room: f.room, a: i, b: i }); else l.b = i; });

/* ---------- words on screen ---------- */
const FONT = '"Avenir Next","Segoe UI","Nirmala UI","Noto Sans",system-ui,sans-serif', V9 = FORMAT === '9:16', U0 = Math.min(W, HT) / 1080;
const EST = H.estimated !== false, NOTE = H.note || (EST ? '3D artist’s impression · sizes and layout approximate' : '3D artist’s impression');
const say = (s, x, y, size, o = {}) => { if (!s) return; ctx.font = `${o.italic ? 'italic ' : ''}${o.weight || 600} ${size * U0}px ${FONT}`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic'; let z = size; while (ctx.measureText(s).width > (o.max || W * .84) && z > 18) { z -= 2; ctx.font = `${o.italic ? 'italic ' : ''}${o.weight || 600} ${z * U0}px ${FONT}`; } if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.sw * U0; ctx.strokeStyle = o.stroke; ctx.strokeText(s, x, y); } else if (o.shadow !== false) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16 * U0; } ctx.fillStyle = o.color || '#fff'; ctx.fillText(s, x, y); ctx.shadowBlur = 0; };
const pill = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const THEME = { realistic: { ink: '#fff' }, cartoon: { ink: '#fff', stroke: '#241a3d', sw: 14 }, game: { ink: '#fff', italic: true, weight: 800, stroke: '#1b1016', sw: 9 }, clay: { ink: '#5b3d2e', shadow: false } }[STYLE];
const opt = o => ({ color: THEME.ink, italic: THEME.italic, stroke: THEME.stroke, sw: THEME.sw, shadow: THEME.shadow, weight: THEME.weight, ...o });
const sizeText = r => r.showSize === false || (!r.size && EST) ? '' : r.size || `${+r.w.toFixed(1)} × ${+r.d.toFixed(1)} ft`;
function shade(from, a) { if (CLAY) return; const g = ctx.createLinearGradient(0, from ? HT : 0, 0, from ? HT * .5 : HT * .42); g.addColorStop(0, `rgba(10,8,14,${a})`); g.addColorStop(1, 'rgba(10,8,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HT); }
function overlay(i) {
  const M = W * .07;
  if (i < INTRO || i >= INTRO + frames.length) {
    const end = i >= INTRO, j = end ? i - INTRO - frames.length : i, L = end ? OUTRO : INTRO, a = ss(j / 14) * (end ? 1 : ss((L - j) / 8)); shade(0, .42); shade(1, end ? .6 : .16); ctx.globalAlpha = a;
    const ty = V9 ? HT * .17 : HT * .16;
    if (!end) { if (GAME) say('NEW MISSION', W / 2, ty - 78 * U0, 40, opt({ align: 'center', color: '#ffd23f' })); say(H.title || 'Home tour', W / 2, ty, V9 ? 84 : 76, opt({ align: 'center', weight: 700 })); say(H.subtitle, W / 2, ty + 66 * U0, 42, opt({ align: 'center', weight: 500, sw: 8 })); }
    else { say(GAME ? 'HOME FOUND' : H.title, W / 2, ty, V9 ? 84 : 72, opt({ align: 'center', weight: 700, ...(GAME ? { color: '#ffd23f' } : {}) })); say(H.price || H.subtitle, W / 2, ty + 72 * U0, 50, opt({ align: 'center', sw: 9 })); const y = V9 ? HT * .74 : HT * .82; if (H.contact) { const c = [].concat(H.contact); say(c[0], W / 2, y, 58, opt({ align: 'center', weight: 700 })); say(c[1], W / 2, y + 70 * U0, 54, opt({ align: 'center', sw: 9 })); } }
    ctx.globalAlpha = 1;
  } else {
    const k = i - INTRO, f = frames[k], run = runs.find(r => k >= r.a && k <= r.b);
    if (f.room && run) { const a = ss((k - run.a - 8) / 12) * ss((run.b - k) / 8), y = V9 ? HT * .765 : HT * .87, nm = f.room.name || f.room.id, sz = sizeText(f.room); shade(1, .32); ctx.globalAlpha = a; const dx = (1 - a) * -30 * U0;
      if (GAME) { say(nm, W - M, HT * (V9 ? .735 : .84), 76, opt({ align: 'right', max: W * .55 })); say(sz, W - M, HT * (V9 ? .735 : .84) + 58 * U0, 42, opt({ align: 'right', color: '#ffd23f' })); }
      else if (CLAY) { ctx.font = `700 ${62 * U0}px ${FONT}`; const w = Math.max(ctx.measureText(nm).width, 200 * U0) + 80 * U0; pill(M + dx, y - 78 * U0, w, (sz ? 160 : 112) * U0, 28 * U0, 'rgba(255,250,243,.92)'); say(nm, M + 40 * U0 + dx, y, 62, opt({ weight: 700 })); say(sz, M + 40 * U0 + dx, y + 54 * U0, 38, opt({ weight: 500 })); }
      else { say(nm, M + dx, y, 72, opt({ weight: 700 })); say(sz, M + dx, y + 58 * U0, 42, opt({ weight: 500, sw: 8 })); } ctx.globalAlpha = 1; }
    if (GAME) hud(f, k);
  }
  say(NOTE, V9 ? M : W / 2, HT * (V9 ? .845 : .965), 30, { align: V9 ? 'left' : 'center', weight: 500, color: CLAY ? 'rgba(91,61,46,.85)' : 'rgba(255,255,255,.86)', shadow: !CLAY });
}
function hud(f, k) {
  const r = 135 * U0, cx = W * .07 + r, cy = (V9 ? HT * .735 : HT * .82) - r * .15, s = r / 13; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = 'rgba(28,32,40,.82)'; ctx.fill(); ctx.clip(); ctx.translate(cx, cy); ctx.rotate(f.yaw); ctx.scale(s, s); ctx.translate(-f.x, -f.z);
  for (const q of rooms) { ctx.fillStyle = q === f.room ? '#ffd23f' : '#8b95a3'; ctx.fillRect(q.x, q.z, q.w, q.d); ctx.strokeStyle = '#1c2028'; ctx.lineWidth = .4; ctx.strokeRect(q.x, q.z, q.w, q.d); } ctx.fillStyle = '#e8edf2'; for (const o of openings) if (o.pass) o.hz ? ctx.fillRect(o.a, o.line - .35, o.width, .7) : ctx.fillRect(o.line - .35, o.a, .7, o.width); ctx.restore();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 * U0; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.save(); ctx.translate(cx, cy); ctx.scale(U0, U0); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1c2028'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(17, 18); ctx.lineTo(0, 8); ctx.lineTo(-17, 18); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  const n = f.room ? tour.indexOf(f.room) + 1 : 0, y = HT * (V9 ? .125 : .1); say(n ? `Rooms explored ${n}/${tour.length}` : 'Go inside the house', W * .07, y, 42, opt({ color: '#ffd23f' })); pill(W * .07, y + 22 * U0, 330 * U0, 14 * U0, 7 * U0, 'rgba(0,0,0,.55)'); pill(W * .07, y + 22 * U0, 330 * U0 * Math.max(.03, k / frames.length), 14 * U0, 7 * U0, '#67d38a');
}

/* ---------- frame ---------- */
function setAerial(t, end) { const a = (H.aerialAngle ?? 35) * Math.PI / 180 + (end ? .9 : 0) + t * .13, fov = V9 ? 44 : 34; cam.fov = fov; cam.updateProjectionMatrix(); const hf = Math.tan(fov * Math.PI / 360) * Math.min(1, W / HT), dist = Math.hypot(maxX - minX, maxZ - minZ) / 2 / hf * (1.02 - (end ? 0 : t * .012)), el = V9 ? 1.02 : .88; cam.position.set(CX + Math.cos(a) * dist * Math.cos(el), dist * Math.sin(el), CZ + Math.sin(a) * dist * Math.cos(el)); cam.lookAt(CX, V9 ? 0 : 1, CZ); }
/* front door shuts once the camera is well inside; rooms may set view.pitch to look lower */
const shutAt = (() => { if (!mainDoor) return 0; const n = INW[mainDoor.side], c = mainDoor.hz ? mainDoor.u : mainDoor.line; const i = frames.findIndex(f => f.room && (mainDoor.hz ? (f.z - mainDoor.line) * n[1] : (f.x - mainDoor.line) * n[0]) > mainDoor.width + 1); return i < 0 ? 1e9 : i; })();
const pitchAt = k => { const d = V9 ? -.13 : -.07; let s = 0; for (let j = -24; j <= 24; j++) { const f = frames[clamp(k + j, 0, frames.length - 1)]; s += f.room && f.room.view && f.room.view.pitch != null ? f.room.view.pitch : d; } return s / 49; };
function frame(i, clean) {
  i = clamp(Math.round(i), 0, TOTAL - 1); const k = i - INTRO, aerial = k < 0 || k >= frames.length; let fade = 0;
  for (const s of K.spin) s.rotation.y = i * .16;
  if (aerial) { setAerial(i / FPS, k >= 0); if (mainLeaf) mainLeaf.rotation.y = 0; if (k < 0) fade = Math.max(1 - i / 8, 1 + (k + 1) / 9); else fade = 1 - (k - frames.length) / 9; }
  else { const f = frames[k]; cam.fov = VF; cam.updateProjectionMatrix(); cam.position.set(f.x, EYE + Math.sin(i * .11) * .018, f.z); cam.rotation.set(pitchAt(k), f.yaw, 0); if (mainLeaf) mainLeaf.rotation.y = -1.62 * (f.door ?? 1 - ss((k - shutAt) / 25)); fade = Math.max(f.fade || 0, 1 - k / 9, 1 - (frames.length - 1 - k) / 9); }
  cam.updateMatrixWorld(); draw(aerial); ctx.globalAlpha = 1; ctx.drawImage(R.domElement, 0, 0); if (!clean) { if (fade > 0) { ctx.globalAlpha = clamp(fade, 0, 1); ctx.fillStyle = CLAY || TOON ? '#fff8ef' : '#0c0b10'; ctx.fillRect(0, 0, W, HT); ctx.globalAlpha = 1; } if (FORMAT !== 'half') overlay(i); }
}
function planImage(size = 900) { return cvs(size, size, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); const s = size * .88 / SPAN, X = x => size / 2 + (x - CX) * s, Z = z => size / 2 + (z - CZ) * s; g.textAlign = 'center'; for (const r of rooms) { g.fillStyle = '#f1ece2'; g.fillRect(X(r.x), Z(r.z), r.w * s, r.d * s); g.strokeStyle = '#222'; g.lineWidth = 5; g.strokeRect(X(r.x), Z(r.z), r.w * s, r.d * s); } for (const p of placed) { g.fillStyle = p.flat ? 'rgba(200,170,120,.3)' : 'rgba(110,140,150,.45)'; g.fillRect(X(p.x0), Z(p.z0), (p.x1 - p.x0) * s, (p.z1 - p.z0) * s); g.fillStyle = '#345'; g.font = '11px sans-serif'; if (!p.flat) g.fillText(p.item, X(p.x), Z(p.z) + 4); } for (const o of openings) { g.fillStyle = { window: '#3a9ad9', main: '#d9482b' }[o.type] || '#3fae5a'; o.hz ? g.fillRect(X(o.a), Z(o.line) - 5, o.width * s, 10) : g.fillRect(X(o.line) - 5, Z(o.a), 10, o.width * s); } g.strokeStyle = 'rgba(217,72,43,.75)'; g.lineWidth = 2; g.beginPath(); frames.forEach((f, i) => f.fade > .95 || !i ? g.moveTo(X(f.x), Z(f.z)) : g.lineTo(X(f.x), Z(f.z))); g.stroke(); g.fillStyle = '#111'; g.font = 'bold 19px sans-serif'; for (const r of rooms) g.fillText(r.name || r.id, X(r.x + r.w / 2), Z(r.z) + 26); g.font = '14px sans-serif'; g.fillText('N ↑   red line = camera, green = doors, blue = windows', size / 2, size - 14); }); }
/* contact sheet: plan, aerial, then start and end of the look-around in each room */
function sheet() {
  const shots = [Math.round(INTRO * .6)]; if (mainDoor) shots.push(INTRO + 12); for (const r of runs) if (r.room) { const n = r.b - r.a; shots.push(r.a + INTRO + Math.round(n * .5), r.a + INTRO + Math.round(n * .74), r.a + INTRO + Math.round(n * .96)); }
  const tw = V9 ? 324 : 480, th = Math.round(tw * HT / W), cols = V9 ? 6 : 4, rows = Math.ceil((shots.length + 1) / cols); return cvs(cols * tw, rows * th, (g) => { g.fillStyle = '#222'; g.fillRect(0, 0, 9999, 9999); const p = planImage(), s = Math.min(tw, th); g.drawImage(p, (tw - s) / 2, (th - s) / 2, s, s); shots.forEach((i, n) => { frame(i); const c = n + 1; g.drawImage(out, (c % cols) * tw, Math.floor(c / cols) * th, tw - 4, th - 4); }); });
}
window.TOUR = { W, H: HT, FPS, TOTAL, STYLE, seconds: +(TOTAL / FPS).toFixed(1), warnings, items: NAMES, frame, sheet: () => sheet().toDataURL('image/jpeg', .9), plan: () => planImage(1200).toDataURL('image/png'), jpg: i => { frame(i); return out.toDataURL('image/jpeg', .93).slice(23); } };
})();
