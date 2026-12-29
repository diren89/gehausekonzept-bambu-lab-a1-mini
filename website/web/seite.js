// 3D-Bühnen und Downloads. Ein Renderer zeichnet für alle Bühnen, jede Bühne zeigt eine Kopie des Bilds.
import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Namen und Explosionswege ---------- */
const NAMEN = {
  ecken_a: 'Ecke', ecken_b: 'Ecke', schienen_x: 'Schiene, Breite', schienen_t: 'Schiene, Tiefe und Höhe', stangen_x: 'Gewindestange M4', stangen_y: 'Gewindestange M4', stangen_z: 'Gewindestange M4',
  muttern: 'Mutter M4', kappen: 'Abdeckkappe', fuesse: 'Fuß', stifte: 'Zylinderstift', klammern: 'Scheibenklammer', blendenklammern: 'Blendenklammer', scharniere: 'Scharnier, Rahmen', anschlag: 'Türanschlag',
  magnete: 'Magnet', magnetdeckel: 'Magnetdeckel', seiten: 'Seitenscheibe', dach: 'Dachplatte', rueckwand: 'Rückwand', blende_links: 'Blende links', blende_mitte: 'Blende mit Hygrometer-Loch', blende_rechts: 'Blende rechts',
  hygrometer: 'Thermo-Hygrometer', filterkasten: 'Filterkasten', luefter: 'Lüfter 120 mm', stutzen: 'Schlauchstutzen', filter: 'Aktivkohlematte', filterdeckel: 'Filterdeckel', gitter: 'Schutzgitter innen',
  fingergitter: 'Fingerschutzgitter', leistenhalter: 'Halter für Steckdosenleiste', leiste: 'Steckdosenleiste, 3-fach', bodenplatte: 'Bodenplatte', verbinder: 'Verbindungsmutter M4', drucker: 'Drucker (vereinfacht)', bett: 'Druckbett (vereinfacht)',
  spulenhalter: 'Spulenhalter', filamentfuehrung: 'Filamentführung', spule: 'Filamentspule', 'tuer.scheibe': 'Türscheibe', 'tuer.baender': 'Scharnier, Tür', 'tuer.griff': 'Türgriff'
};
const STOFF = { 'PETG': 'PETG', 'Clear polycarbonate': 'Polycarbonat, 3 mm', 'Aluminium composite': 'Alu-Verbund, 3 mm', 'Aluminium 6082-T6': 'Aluminium EN AW-6082 T6', 'ABS': 'Kaufteil', 'PBT': 'Kaufteil', 'NdFeB': 'Neodym', '1018 steel': 'Stahl', 'Activated carbon foam': 'Aktivkohle' };
const nameVon = n => NAMEN[n] || (/muttern/.test(n) ? 'Mutter' : 'Schraube');

const MITTE = [250, 295, 295];
// Abluft-Baugruppe: eigene Achse nach hinten, Filter und Deckel seitlich
const ABLUFT = { gitter: [0, -70, 0], filterkasten: [0, 60, 0], filter: [-150, 60, 0], filterdeckel: [-215, 60, 0], deckelschrauben: [-250, 60, 0], luefter: [0, 160, 0], stutzen: [0, 285, 0], abluftmuttern: [0, 215, 0], luefterschrauben: [0, 345, 0], kastenschrauben: [0, -110, 0] };
const weg = {
  dach: [0, 0, 330], dachschrauben: [0, 0, 380], dachmuttern: [0, 0, 250], spulenhalter: [0, 0, 190], filamentfuehrung: [0, 0, 190], spule: [0, 0, 190],
  rueckwand: [0, 170, 0], leiste: [0, 330, 0], leistenhalter: [0, 270, 0], leistenschrauben: [0, 120, 0], leistenmuttern: [0, 240, 0],
  blende_links: [0, -190, 40], blende_mitte: [0, -190, 40], blende_rechts: [0, -190, 40], blendenschrauben: [0, -140, 40], kleinmuttern: [0, -120, 40], hygrometer: [0, -300, 40],
  bodenplatte: [0, 0, -170], bodenschrauben: [0, 0, -230], verbinder: [0, 0, -110], fuesse: [0, 0, -70], drucker: [0, 0, 0], bett: [0, 0, 0]
};
function offset(n, k, c, ex, ab) {
  const a = ABLUFT[n] || (n === 'fingergitter' ? [0, k ? 215 : 110, 0] : null);
  let v = a ? a.map((x, i) => x * Math.max(ab, ex) + (i === 1 ? 170 * ex : 0)) : null;
  if (v) return v;
  if (weg[n]) return weg[n].map(x => x * ex);
  if (n === 'seiten') return [(c[0] < 250 ? -1 : 1) * 230 * ex, 0, 0];
  if (n.startsWith('tuer.')) return [0, -340 * ex, 0];
  return c.map((x, i) => (x - MITTE[i]) * .32 * ex);
}

/* ---------- Szene ---------- */
const szene = new THREE.Scene(), wurzel = new THREE.Group();
wurzel.rotation.x = -Math.PI / 2;                       // Modell: Z oben, Kamera: Y oben
szene.add(wurzel);
const welt = (x, y, z) => new THREE.Vector3(x, z, -y);
const stoffe = {
  petg: new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: .36 }),
  stahl: new THREE.MeshStandardMaterial({ color: 0xc4c8cc, metalness: 1, roughness: .32 }),
  alu: new THREE.MeshStandardMaterial({ color: 0xd4d7db, metalness: .9, roughness: .38 }),
  weiss: new THREE.MeshStandardMaterial({ color: 0xf6f5f1, roughness: .5 }),
  klar: new THREE.MeshPhysicalMaterial({ color: 0xdceff5, roughness: .04, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.2 })
};
const eigene = new Map();
function stoff(p) {
  if (p.mat === 'PETG' && p.name !== 'spule') return stoffe.petg;
  if (p.mat === '1018 steel' || p.mat === 'NdFeB') return stoffe.stahl;
  if (p.mat === 'Aluminium 6082-T6') return stoffe.alu;
  if (p.mat === 'Aluminium composite') return stoffe.weiss;
  if (p.mat === 'Clear polycarbonate') return stoffe.klar;
  if (!eigene.has(p.color)) eigene.set(p.color, new THREE.MeshStandardMaterial({ color: p.color, roughness: .55 }));
  return eigene.get(p.color);
}
const licht = new THREE.DirectionalLight(0xffffff, 1.2); licht.position.set(-600, 1200, 900); szene.add(licht);
const kante = new THREE.DirectionalLight(0xbfd4ff, 1.6); kante.position.set(900, 500, -900); szene.add(kante);

// Weicher Bodenschatten und Zifferblatt (Beispielwerte) als gezeichnete Flächen
function flaeche(b, h, malen, extra) {
  const c = document.createElement('canvas'); c.width = c.height = 512; malen(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, ...extra }));
  m.raycast = () => {}; wurzel.add(m); return m;
}
const schatten = flaeche(1150, 1300, g => { const v = g.createRadialGradient(256, 256, 90, 256, 256, 256); v.addColorStop(0, 'rgba(0,0,0,.42)'); v.addColorStop(.5, 'rgba(0,0,0,.16)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 512, 512); });
schatten.position.set(250, 272, -22);
const blatt = flaeche(44, 44, g => {
  g.translate(256, 256); g.strokeStyle = g.fillStyle = '#1c1c1e'; g.lineCap = 'round'; g.textAlign = 'center';
  for (let i = 0; i <= 40; i++) { const a = (-225 + i * 6.75) * Math.PI / 180, l = i % 10 ? 18 : 36; g.lineWidth = i % 10 ? 4 : 9; g.beginPath(); g.moveTo(Math.cos(a) * 232, Math.sin(a) * 232); g.lineTo(Math.cos(a) * (232 - l), Math.sin(a) * (232 - l)); g.stroke(); }
  g.font = '600 118px sans-serif'; g.fillText('35 %', 0, 10); g.font = '500 62px sans-serif'; g.fillText('26 °C', 0, 100);
}, { toneMapped: false });
blatt.rotation.x = Math.PI / 2;

// Boden: eine gedruckte Fläche aus konzentrischen Bahnen. Das Licht läuft quer zu den Rillen wie auf einer Schallplatte.
// Eine Bahn trägt die Farbe der Filamentspule und wird beim Auftakt „gedruckt“ (u.bahn 0..1).
const boden = new THREE.Mesh(new THREE.CircleGeometry(5200, 96), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { grund: { value: new THREE.Color() }, glanz: { value: new THREE.Color() }, faden: { value: new THREE.Color() }, tiefe: { value: .5 }, bahn: { value: 1 }, weite: { value: 4200 }, da: { value: 1 } },
  vertexShader: 'varying vec2 q; varying vec3 w; void main(){ q = position.xy; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `
    uniform vec3 grund, glanz, faden; uniform float tiefe, bahn, weite, da; varying vec2 q; varying vec3 w;
    const float B = 34.;                                    // Bahnbreite in mm
    void main() {
      float r = length(q), n = r / B, f = fract(n) - .5, px = fwidth(n);
      float scharf = 1. - smoothstep(.1, .38, px);          // weit weg verschwimmen die Rillen, ohne zu flimmern
      vec2 e = q / max(r, 1.);
      vec3 T = normalize(vec3(-e.y, 0., -e.x)), R = vec3(e.x, 0., -e.y), V = normalize(cameraPosition - w);
      vec3 N = normalize(vec3(0., 1., 0.) + R * f * 1.7 * scharf);
      vec3 L = normalize(vec3(-.5, .62, .35)), L2 = normalize(vec3(.75, .4, -.6));
      float h1 = dot(T, normalize(L + V)), h2 = dot(T, normalize(L2 + V));
      float s = pow(max(0., 1. - h1 * h1), 26.) * .55 + pow(max(0., 1. - h2 * h2), 40.) * .4;
      float d = .62 + .5 * max(0., dot(N, L));
      float fuge = 1. - tiefe * scharf * smoothstep(.34, .5, abs(f));
      float ring = floor(n), an = step(20.5, ring) * step(ring, 21.5) * step(atan(q.x, -q.y) / 6.28319 + .5, bahn);
      vec3 c = mix(grund, faden, an) * d * fuge + glanz * s * fuge * (.5 + .5 * N.y) * (1. - an * .5);
      gl_FragColor = vec4(c, da * (1. - smoothstep(weite * .3, weite, r)));
    }`
}));
boden.position.z = -23; boden.renderOrder = -1; boden.raycast = () => {}; wurzel.add(boden);
// Bodenfarben aus den ODSV-Tokens, neu bei jedem Theme-Wechsel
let dunkel = true; const umgebung = {};
// Studio: dunkler Raum mit langen Leuchtflächen, sie zeichnen die schwarzen Kanten nach
function studio() {
  const s = new THREE.Scene(), wand = (b, h, x, y, z, hell) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(hell), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20), new THREE.MeshBasicMaterial({ color: 0x3c414c, side: THREE.BackSide })));
  wand(7, 3, 0, 8, 1, 5); wand(1.2, 9, -8, 2, 3, 9); wand(1, 9, 8, 2, 1, 7); wand(9, .8, 0, 4, -8, 8); wand(6, 1.2, 1, 3, 9, 2.4);
  return s;
}
function bodenFarben() {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), st = getComputedStyle(document.documentElement), u = boden.material.uniforms;
  const lies = (n, ziel) => { c.fillStyle = st.getPropertyValue(n).trim(); c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; ziel.value.setRGB(r / 255, g / 255, b / 255, THREE.LinearSRGBColorSpace); };
  const hell = document.documentElement.dataset.theme === 'light'; dunkel = !hell; szene.environment = hell ? umgebung.hell : umgebung.dunkel;
  lies(hell ? '--odsv-color-surface-3' : '--odsv-color-surface-1', u.grund); lies(hell ? '--odsv-color-surface-1' : '--odsv-color-text-faint', u.glanz);
  u.faden.value.setRGB(.85, .54, .24, THREE.LinearSRGBColorSpace); u.tiefe.value = hell ? .16 : .5;
}

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let gruppen = [], renderer = null;
async function laden(fortschritt) {
  const r = await fetch('daten/modell.json'); if (!r.ok) throw new Error(r.status);
  let text;
  if (r.body) {
    const leser = r.body.getReader(), teile = []; let n = 0;
    for (;;) { const { done, value } = await leser.read(); if (done) break; teile.push(value); n += value.length; fortschritt(n); }
    text = await new Blob(teile).text();
  } else text = await r.text();
  const d = JSON.parse(text);
  const formen = d.shapes.map(s => {
    const g = new THREE.BufferGeometry(), ix = bytes(s.i).buffer;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes(s.p).buffer), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(s.n).buffer), 3, true));
    g.setIndex(new THREE.BufferAttribute(s.w === 4 ? new Uint32Array(ix) : new Uint16Array(ix), 1));
    return { g, c: new THREE.Vector3(...s.c) };
  });
  const zaehler = {};
  gruppen = d.parts.map(p => {
    const f = formen[p.shape], mesh = new THREE.InstancedMesh(f.g, stoff(p), p.m.length);
    mesh.frustumCulled = false;
    if (mesh.material === stoffe.klar) mesh.renderOrder = 2;
    const basis = p.m.map(m => new THREE.Matrix4().fromArray(m));
    const mitten = basis.map(m => f.c.clone().applyMatrix4(m).toArray());
    const start = zaehler[p.name] || 0; zaehler[p.name] = start + p.m.length;
    wurzel.add(mesh);
    return { name: p.name, mat: p.mat, mesh, basis, mitten, start };
  });
  gruppen.forEach(g => { g.anzahl = zaehler[g.name]; g.mesh.userData = g; });
}

const T = new THREE.Matrix4(), R = new THREE.Matrix4(), M = new THREE.Matrix4();
function stellen(z) {
  const tuer = new THREE.Matrix4().makeTranslation(43, 0, 0).multiply(R.makeRotationZ(-z.tuer * Math.PI / 180)).multiply(T.makeTranslation(-43, 0, 0));
  const rolle = new THREE.Matrix4().makeTranslation(140, 0, 469).multiply(new THREE.Matrix4().makeRotationY(z.rolle)).multiply(new THREE.Matrix4().makeTranslation(-140, 0, -469));
  for (const g of gruppen) {
    g.basis.forEach((b, i) => {
      M.copy(b);
      if (g.name.startsWith('tuer.')) M.premultiply(tuer);
      if (g.name === 'spule') M.premultiply(rolle);
      const o = offset(g.name, g.start + i, g.mitten[i], z.ex, z.abluft);
      if (g.name === 'bett') o[1] += z.bett;
      M.elements[12] += o[0]; M.elements[13] += o[1]; M.elements[14] += o[2];
      g.mesh.setMatrixAt(i, M);
    });
    g.mesh.instanceMatrix.needsUpdate = true;
    g.mesh.boundingSphere = null;
  }
  const h = weg.hygrometer; blatt.position.set(250 + h[0] * z.ex, 1.6 + h[1] * z.ex, 521 + h[2] * z.ex);
  schatten.material.opacity = Math.max(0, 1 - z.ex * 1.6); blatt.material.opacity = 1 - z.skelett;
  const s = z.skelett, geist = s > .01;
  for (const m of [stoffe.petg, stoffe.weiss, ...eigene.values()]) {
    if (m.transparent !== geist) { m.transparent = geist; m.depthWrite = !geist; m.needsUpdate = true; }
    m.opacity = 1 - s * .88;
  }
  // Licht: 0 zeigt nur die Kanten, 1 ist voll ausgeleuchtet
  licht.intensity = (dunkel ? 1.25 : 1.7) * z.licht; kante.intensity = dunkel ? 3 : 1.6;
  for (const m of [...Object.values(stoffe), ...eigene.values()]) m.envMapIntensity = (m === stoffe.klar ? 2 : 1) * (.12 + .88 * z.licht);
  stoffe.klar.opacity = .16 * (1 - s * .7);
}

/* ---------- Bühnen ---------- */
// Kamera als Winkel (Grad), Abstand (mm) und Ziel im Modell
const RUHE = { az: -32, el: 14, r: 1750, x: 250, y: 295, z: 280, tuer: 0, ex: 0, abluft: 0, skelett: 0, bett: 0, rolle: 0, bahn: 1, ox: 0, oy: 0, licht: 1 };
const buehnen = [];
class Buehne {
  constructor(el, mehr) {
    Object.assign(this, mehr); this.el = el; this.canvas = document.createElement('canvas'); this.ctx = this.canvas.getContext('2d');
    el.insertBefore(this.canvas, el.firstChild);
    this.kamera = new THREE.PerspectiveCamera(28, 1, 50, 24000);
    this.ist = { ...RUHE }; this.soll = { ...RUHE }; this.sichtbar = false; this.neu = true; this.marken = [];
    this.io = new IntersectionObserver(e => { this.sichtbar = e[0].isIntersecting; this.neu = true; wecken(); }, { rootMargin: '80px' });
    this.io.observe(el);
    this.ro = new ResizeObserver(() => { this.neu = true; wecken(); }); this.ro.observe(el);
    buehnen.push(this);
  }
  ziel(z) { Object.assign(this.soll, z); if (ruhig) Object.assign(this.ist, this.soll); this.neu = true; wecken(); }
  kameraStellen() {
    const z = this.ist, a = z.az * Math.PI / 180, e = z.el * Math.PI / 180, eng = Math.max(1, 1.3 / this.kamera.aspect);
    const p = welt(z.x, z.y, z.z);
    this.kamera.position.set(p.x + Math.sin(a) * Math.cos(e) * z.r * eng, p.y + Math.sin(e) * z.r * eng, p.z + Math.cos(a) * Math.cos(e) * z.r * eng);
    this.kamera.lookAt(p);
  }
  bild(dt, t) {
    let bewegt = false; const f = 1 - Math.exp(-dt * 4.2);
    for (const k in this.soll) { const d = this.soll[k] - this.ist[k]; if (Math.abs(d) > .002 * (k === 'r' ? 100 : 1)) { this.ist[k] += d * f; bewegt = true; } else this.ist[k] = this.soll[k]; }
    if (this.takt) bewegt = this.takt(dt, t) || bewegt;
    if (!bewegt && !this.neu) return false;
    this.neu = false;
    const b = this.el.clientWidth, unten = this.el.clientHeight, oben = this.voll ? this.el.offsetTop : 0, h = unten + oben, dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (b * h || 1)));
    if (!b || !h) return bewegt;
    const w = Math.round(b * dpr), hh = Math.round(h * dpr);
    if (this.voll) { this.canvas.style.top = -oben + 'px'; this.canvas.style.height = h + 'px'; }
    if (this.canvas.width !== w || this.canvas.height !== hh) { this.canvas.width = w; this.canvas.height = hh; }
    const s = renderer.domElement; if (s.width !== w || s.height !== hh) renderer.setSize(w, hh, false);
    this.kamera.aspect = b / unten;
    // Der Boden reicht hinter den Text: Bildausschnitt nach oben verlängern
    // ox und oy schieben das Produkt im Bild zur Seite, damit die Schrift Platz hat
    this.kamera.setViewOffset(b, unten, -this.ist.ox * b, -oben - this.ist.oy * unten, b, h);
    boden.visible = !!this.boden; boden.material.uniforms.da.value = Math.max(0, 1 - this.ist.ex * 3); boden.material.uniforms.bahn.value = this.ist.bahn;
    schatten.visible = blatt.visible = !this.leer; for (const g of gruppen) g.mesh.visible = !this.leer;
    if (!this.frei) this.kameraStellen();
    stellen(this.ist); szene.updateMatrixWorld();
    renderer.render(szene, this.kamera);
    this.ctx.clearRect(0, 0, w, hh); this.ctx.drawImage(s, 0, 0);
    for (const m of this.marken) {
      const v = welt(...m.p).project(this.kamera);
      m.el.style.left = (v.x + 1) / 2 * b + 'px'; m.el.style.top = (1 - v.y) / 2 * h + 'px';
    }
    this.el.classList.add('bereit');
    return bewegt;
  }
}
let laeuft = false, zuletzt = 0;
function wecken() { if (!laeuft && renderer && gruppen.length) { laeuft = true; zuletzt = performance.now(); requestAnimationFrame(schleife); } }
function schleife(t) {
  const dt = Math.min(.05, (t - zuletzt) / 1000); zuletzt = t;
  let an = false;
  for (const b of buehnen) if (b.sichtbar) an = b.bild(dt, t / 1000) || an;
  if (an && !document.hidden) requestAnimationFrame(schleife); else laeuft = false;
}
document.addEventListener('visibilitychange', wecken);

/* ---------- Film ---------- */
// Einstellungen in Scroll-Reihenfolge. ox schiebt das Produkt neben die Schrift (nur auf breiten Schirmen).
const SCHRITTE = {
  fenster: { ...RUHE, az: -40, el: 9, r: 1750, tuer: 88, x: 235, ox: .2 },
  hygro: { ...RUHE, az: -14, el: 5, r: 560, y: 10, z: 530, oy: -.05 },
  spule: { ...RUHE, az: -62, el: 3, r: 1080, x: 160, y: 200, z: 430, ox: -.335 },
  abluft: { ...RUHE, az: -146, el: 15, r: 1900, x: 200, y: 600, z: 390, abluft: 1, ox: .2 },
  strom: { ...RUHE, az: -203, el: 11, r: 1150, x: 330, y: 610, z: 190, ox: -.3 },
  teile: { ...RUHE, az: -392, el: 13, r: 3300, ex: 1, abluft: 1, oy: .13 }
};
const MARKEN = { abluft: [['Filter', [100, 660, 545]], ['Lüfter', [250, 787, 620]], ['Schlauchstutzen', [250, 945, 330]]] };
const weich = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

function film(b) {
  const artikel = $$('[data-step]'), n = artikel.length;
  const marken = Object.entries(MARKEN).flatMap(([k, l]) => l.map(([t, p]) => { const el = document.createElement('span'); el.className = 'odsv-label3d'; el.textContent = t; el.style.transition = 'opacity .3s'; b.el.append(el); return { el, p, k }; }));
  b.marken = marken; let jetzt = '';
  const folgen = () => {
    const H = innerHeight, schmal = innerWidth < 900, orte = artikel.map(a => a.getBoundingClientRect());
    let i = 0; while (i < n - 1 && orte[i + 1].top < H) i++;          // i: die neueste Einstellung im Bild
    const lauf = k => Math.max(0, Math.min(1, -orte[k].top / (orte[k].height - H)));   // Fortschritt, solange der Text steht
    const bild = k => {
      const z = { ...SCHRITTE[artikel[k].dataset.step] }, q = ruhig ? .5 : lauf(k);
      if (artikel[k].dataset.step === 'teile') { const e = ruhig ? 1 : weich(q * 1.5); z.ex = z.abluft = e; z.az = -392 + (q - .6) * 50; z.r = 2150 + 1700 * e; } else z.az += (q - .5) * 9;
      if (schmal) { z.ox = 0; z.oy = -.13; }
      return z;
    };
    let z = bild(i);
    if (i > 0 && orte[i].top > 0) {
      const t = ruhig ? (orte[i].top < H / 2 ? 1 : 0) : weich(1 - orte[i].top / H), v = bild(i - 1);
      for (const k in z) z[k] = v[k] + (z[k] - v[k]) * t;
      if (t < .5) i--;
    }
    delete z.bett; delete z.rolle; b.ziel(z);
    jetzt = artikel[i].dataset.step; marken.forEach(m => { m.el.style.opacity = m.k === jetzt && b.soll.abluft > .9 ? 1 : 0; });
    if (!ruhig) artikel.forEach((a, k) => {
      const s = a.firstElementChild, rein = k ? weich((H * .5 - orte[k].top) / (H * .5)) : weich((H * .7 - orte[k].top) / (H * .5)), raus = weich((orte[k].bottom - H * .62) / (H * .34));
      const o = Math.min(rein, raus); s.style.opacity = o; s.style.filter = o < 1 ? `blur(${((1 - o) * 10).toFixed(1)}px)` : '';
    });
  };
  addEventListener('scroll', folgen, { passive: true }); addEventListener('resize', folgen); folgen();
  Object.assign(b.ist, b.soll);
  b.takt = (dt, t) => {
    if (ruhig) return false;
    if (jetzt === 'fenster') { b.ist.bett = b.soll.bett = Math.sin(t * 1.1) * 70; return true; }
    if (jetzt === 'spule') { b.ist.rolle = b.soll.rolle = b.ist.rolle + dt * .5; return true; }
    return false;
  };
}

// Der Leitsatz wird Wort für Wort heller
function leitsatz() {
  if (ruhig) return;
  const p = $('.manifest-text'); p.innerHTML = p.textContent.split(/ /).map(w => `<span>${w}</span>`).join(' ');
  const w = [...p.children], hell = () => { const q = p.getBoundingClientRect(), t = (innerHeight * .82 - q.top) / (q.height + innerHeight * .3); w.forEach((e, i) => { e.style.opacity = .16 + .84 * weich((t * (w.length + 5) - i) / 5); }); };
  addEventListener('scroll', hell, { passive: true }); hell();
}

/* ---------- Freie Ansicht ---------- */
function freieAnsicht(b) {
  b.frei = true; b.kameraStellen();
  const o = new OrbitControls(b.kamera, b.canvas);
  o.target.copy(welt(250, 295, 280)); o.enableZoom = true; o.enablePan = false; o.minDistance = 500; o.maxDistance = 4200; o.enableDamping = false;
  b.canvas.style.touchAction = 'pan-y';
  // Mausrad scrollt die Seite, gezoomt wird mit den Tasten oder zwei Fingern
  b.canvas.addEventListener('wheel', e => e.stopImmediatePropagation(), { capture: true });
  o.addEventListener('change', () => { b.neu = true; wecken(); });
  const kugel = new THREE.Spherical(), v = new THREE.Vector3(); let fahrt = null;
  const eng = () => Math.max(1, 1.3 / (b.el.clientWidth / b.el.clientHeight));
  const fahre = (az, el, r) => {
    kugel.setFromVector3(v.copy(b.kamera.position).sub(o.target));
    const th = az * Math.PI / 180; let d = (th - kugel.theta) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    fahrt = { theta: kugel.theta + d, phi: (90 - el) * Math.PI / 180, r }; if (ruhig) schritt(1); b.neu = true; wecken();
  };
  const schritt = f => {
    if (!fahrt) return;
    kugel.setFromVector3(v.copy(b.kamera.position).sub(o.target));
    let d = fahrt.theta - kugel.theta; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    kugel.theta += d * f; kugel.phi += (fahrt.phi - kugel.phi) * f; kugel.radius += (fahrt.r - kugel.radius) * f;
    b.kamera.position.setFromSpherical(kugel).add(o.target); b.kamera.lookAt(o.target);
    if (Math.abs(d) < .002 && Math.abs(fahrt.phi - kugel.phi) < .002 && Math.abs(fahrt.r - kugel.radius) < 1) fahrt = null;
  };
  b.takt = dt => { if (!fahrt) return false; schritt(1 - Math.exp(-dt * 5)); return true; };
  o.addEventListener('start', () => { fahrt = null; });

  const BLICK = { schraeg: [-32, 14], vorn: [0, 4], seite: [-90, 4], hinten: [150, 14] };
  let modus = 'zu', blick = 'schraeg';
  const weite = () => (modus === 'zerlegt' ? 3150 : modus === 'offen' ? 2350 : 1850) * eng();
  $('#blick').addEventListener('odsv:change', e => { blick = e.detail.value; fahre(...BLICK[blick], weite()); });
  $('#modus').addEventListener('odsv:change', e => {
    modus = e.detail.value;
    b.ziel({ tuer: modus === 'offen' ? 100 : 0, ex: modus === 'zerlegt' ? 1 : 0, abluft: modus === 'zerlegt' ? 1 : 0, skelett: modus === 'skelett' ? 1 : 0 });
    o.maxDistance = 9000; fahre(...BLICK[blick], weite());
  });
  const zoom = f => { kugel.setFromVector3(v.copy(b.kamera.position).sub(o.target)); fahrt = { theta: kugel.theta, phi: kugel.phi, r: Math.min(8000, Math.max(500, (fahrt ? fahrt.r : kugel.radius) * f)) }; if (ruhig) schritt(1); b.neu = true; wecken(); };
  $('#zoom-ein').onclick = () => zoom(.78); $('#zoom-aus').onclick = () => zoom(1.28);
  b.el.addEventListener('keydown', e => {
    if (e.target !== b.el) return;
    const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    if (d) { kugel.setFromVector3(v.copy(b.kamera.position).sub(o.target)); fahre(kugel.theta * 180 / Math.PI + d[0], Math.max(-10, Math.min(85, 90 - kugel.phi * 180 / Math.PI + d[1])), kugel.radius); e.preventDefault(); }
    else if (e.key === '+') zoom(.78); else if (e.key === '-') zoom(1.28);
  });
  // Antippen nennt das Teil
  let ab = null; const strahl = new THREE.Raycaster(), maus = new THREE.Vector2(), feld = $('#teil');
  b.canvas.addEventListener('pointerdown', e => { ab = [e.clientX, e.clientY]; });
  b.canvas.addEventListener('pointerup', e => {
    if (!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 6) return;
    const q = b.canvas.getBoundingClientRect(); maus.set((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2);
    stellen(b.ist); szene.updateMatrixWorld(); strahl.setFromCamera(maus, b.kamera);
    const treffer = strahl.intersectObjects(gruppen.map(g => g.mesh), false)[0];
    feld.hidden = !treffer; if (!treffer) return;
    const g = treffer.object.userData, m = g.name === 'drucker' || g.name === 'bett' ? '' : STOFF[g.mat] || '';
    feld.textContent = [nameVon(g.name), m, g.anzahl > 1 ? g.anzahl + ' Stück' : ''].filter(Boolean).join(' · ');
  });
  fahre(-32, 14, weite()); schritt(1); o.update();
}

/* ---------- Start ---------- */
async function start3d() {
  const orte = $$('[data-stage]'), info = document.createElement('p');
  info.className = 'odsv-stage__loading'; info.textContent = '3D-Modell lädt'; $('.hero .buehne').append(info);
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .72; renderer.setPixelRatio(1);
    const pm = new THREE.PMREMGenerator(renderer); umgebung.hell = pm.fromScene(new RoomEnvironment(renderer), .03).texture; umgebung.dunkel = pm.fromScene(studio(), .02).texture;
    await laden(n => { info.textContent = `3D-Modell lädt, ${(n / 1e6).toFixed(1).replace('.', ',')} von 1,1 MB`; });
    info.remove();
    bodenFarben();
    const art = { hero: { boden: true, voll: true }, tour: { boden: true }, frei: { boden: true }, ende: { boden: true, leer: true, voll: true } };
    const [hero, tour, frei, ende] = orte.map(e => new Buehne(e, art[e.dataset.stage]));
    new MutationObserver(() => { bodenFarben(); buehnen.forEach(b => { b.neu = true; }); wecken(); }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
    // Auftakt: Das Gehäuse setzt sich zusammen, danach dreht es sich leicht mit dem Scrollen
    if (!ruhig && scrollY < 200) hero.ist = { ...RUHE, ex: .55, abluft: .55, az: -120, el: 5, r: 2300, bahn: 0, licht: 0 };
    const kopf = $('.hero-text'), lage = $('.hero');
    const drehen = () => {
      const t = ruhig ? 0 : Math.max(0, Math.min(1, scrollY / (lage.offsetHeight - innerHeight))), w = weich(t);
      hero.ziel({ az: -32 + w * 32, el: 13 - w * 9, r: 1560 - w * 560, z: 290 + w * 20, tuer: 0, oy: -.24 * w, bahn: 1 });
      if (!ruhig) { kopf.style.opacity = 1 - weich(t * 2.4); kopf.style.transform = `scale(${1 - w * .12})`; kopf.style.visibility = t > .6 ? 'hidden' : ''; }
    };
    addEventListener('scroll', drehen, { passive: true }); drehen();
    // Schluss: die leere Druckfläche, die Bahn wird mit dem Scrollen fertig
    const fertig = () => { const q = ende.el.getBoundingClientRect(), t = ruhig ? 1 : Math.max(0, Math.min(1, (innerHeight - q.top) / q.height)); ende.ziel({ az: -60 + t * 50, el: 17, r: 2100, z: 60, bahn: t }); };
    addEventListener('scroll', fertig, { passive: true }); fertig();
    film(tour); freieAnsicht(frei);
    wecken();
  } catch (e) {
    console.warn('3D nicht verfügbar:', e.message); info.textContent = '3D-Ansicht hier nicht verfügbar, Standbild';
  }
}

/* ---------- Downloads ---------- */
const DXF = $$('[data-datei]').map(e => e.dataset.datei);
const melden = t => { $('#meldung').textContent = t; };
const speicher = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
speicher.then(d => { if (!d) $$('[data-dxf]').forEach(b => { b.textContent = 'DXF laden'; b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^DXF-Text der (.*) kopieren$/, '$1 als DXF laden')); }); });
async function sichern(filename, data) {
  const d = await speicher;
  if (!d) {                                             // außerhalb von Claude: Download des Browsers
    const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000); melden(`${filename} wird geladen.`); return;
  }
  try { await d.save({ filename, data }); melden(`${filename} wurde gespeichert.`); }
  catch (e) { melden(e.code === 'declined' ? 'Download abgebrochen.' : e.code === 'rate_limited' ? 'Es ist noch eine Abfrage offen. Versuch es gleich noch einmal.' : e.code === 'host_unavailable' ? 'Diese App kann nicht speichern. Öffne die Seite im Browser.' : 'Das Speichern hat nicht geklappt. Nutze „DXF kopieren“.'); }
}
const holen = async p => { const r = await fetch(p); if (!r.ok) throw new Error(p); return new Uint8Array(await r.arrayBuffer()); };
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
// ZIP ohne Kompression: lokale Köpfe, Verzeichnis, Ende
export function zip(dateien) {
  const aus = [], verz = []; let pos = 0;
  const kopf = (sig, felder) => { const d = new DataView(new ArrayBuffer(felder.reduce((s, f) => s + f[0], 4))); d.setUint32(0, sig, true); let p = 4; for (const [n, v] of felder) { n === 2 ? d.setUint16(p, v, true) : d.setUint32(p, v, true); p += n; } return new Uint8Array(d.buffer); };
  const TAG = ((2026 - 1980) << 9) | (12 << 5) | 29;
  for (const [name, b] of dateien) {
    const n = new TextEncoder().encode(name), gem = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, TAG], [4, crc(b)], [4, b.length], [4, b.length], [2, n.length], [2, 0]];
    verz.push(kopf(0x02014b50, [[2, 20], ...gem, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), n);
    const k = kopf(0x04034b50, gem); aus.push(k, n, b); pos += k.length + n.length + b.length;
  }
  const groesse = verz.reduce((s, x) => s + x.length, 0);
  return new Blob([...aus, ...verz, kopf(0x06054b50, [[2, 0], [2, 0], [2, dateien.length], [2, dateien.length], [4, groesse], [4, pos], [2, 0]])], { type: 'application/zip' });
}
export async function paketBauen() {
  const d = await Promise.all(DXF.map(async f => [f + '.dxf', await holen(`daten/${f}.dxf.txt`)]));
  d.push(['plattenzeichnungen.pdf', await holen('daten/plattenzeichnungen.pdf')]);
  return zip(d);
}
$('#paket').onclick = async () => { try { await sichern('schnittdateien-gehaeuse-a1-mini.zip', await paketBauen()); } catch { melden('Die Dateien konnten nicht geladen werden. Lade die Seite neu.'); } };
export function svgBauen(karte) {
  const q = karte.querySelector('.plan'), { w, h } = q.dataset;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" fill="none" stroke="#000" stroke-width="0.1">${q.innerHTML}</svg>`;
}
$$('[data-datei]').forEach(k => {
  const f = k.dataset.datei;
  k.querySelector('[data-svg]').onclick = () => sichern(f + '.svg', svgBauen(k));
  const b = k.querySelector('[data-dxf]'); let text = null;
  const vor = () => { text ||= holen(`daten/${f}.dxf.txt`).then(x => new TextDecoder().decode(x)); return text; };
  b.addEventListener('pointerenter', () => { vor().catch(() => { text = null; }); });
  b.onclick = async () => { if (!await speicher) { try { await sichern(f + '.dxf', await vor()); } catch { melden('Die Datei konnte nicht geladen werden. Lade die Seite neu.'); } return; } try { await navigator.clipboard.writeText(await vor()); b.textContent = 'Kopiert'; melden(`DXF-Text von ${f} ist in der Zwischenablage.`); } catch { b.textContent = 'Nicht kopiert'; melden('Kopieren wurde vom Browser blockiert. Versuch es noch einmal.'); } setTimeout(() => { b.textContent = 'DXF kopieren'; }, 1800); };
});

leitsatz(); start3d();
window.__seite = { buehnen, wecken };
