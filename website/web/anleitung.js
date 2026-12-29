// Bauschritte in 3D: zeigt je Schritt die Baugruppe, neue Teile orange und auf ihrem Einbauweg.
import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const $ = s => document.querySelector(s), artikel = [...document.querySelectorAll('[data-schritt]')];
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Erledigt-Haken, bleiben auf diesem Gerät gespeichert ---------- */
const haken = [...document.querySelectorAll('[data-fertig]')], KEY = 'gehaeuse-a1-mini-schritte';
let fertig = new Set(); try { fertig = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* ohne Speicher */ }
const stand = () => { $('#stand').textContent = fertig.size ? `${fertig.size} von ${haken.length} Schritten erledigt` : ''; };
haken.forEach(h => { h.checked = fertig.has(h.dataset.fertig); h.onchange = () => { fertig[h.checked ? 'add' : 'delete'](h.dataset.fertig); try { localStorage.setItem(KEY, JSON.stringify([...fertig])); } catch { /* nur für diesen Besuch */ } stand(); }; });
stand();

/* ---------- 3D ---------- */
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const welt = v => new THREE.Vector3(v.x, v.z, -v.y);
const RICHTUNG = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] };

async function start() {
  const feld = $('#bau3d'), renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const holen = async p => { const r = await fetch(p); if (!r.ok) throw new Error(p); return r.json(); };
  const [modell, schritte] = await Promise.all([holen('daten/modell.json'), holen('daten/schritte.json')]);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .8;
  const szene = new THREE.Scene(), wurzel = new THREE.Group(); wurzel.rotation.x = -Math.PI / 2; szene.add(wurzel);
  szene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(renderer), .03).texture;
  const licht = new THREE.DirectionalLight(0xffffff, 1.6); szene.add(licht);
  const kamera = new THREE.PerspectiveCamera(28, 1, 10, 9000);

  const stoff = (o, klar) => new THREE.MeshStandardMaterial({ roughness: .5, ...o, ...(klar ? { transparent: true, opacity: klar, side: THREE.DoubleSide, depthWrite: false } : {}) });
  const neuStoff = stoff({ color: 0xe8842a }), neuKlar = stoff({ color: 0xe8842a }, .38), cache = new Map();
  const material = p => {
    const k = p.mat + p.color; if (cache.has(k)) return cache.get(k);
    const m = p.mat === 'Clear polycarbonate' ? stoff({ color: 0xdceff5, roughness: .05 }, .2) : p.mat === 'PETG' && p.name !== 'spule' ? stoff({ color: 0x303035 }) : p.mat === '1018 steel' || p.mat === 'NdFeB' ? stoff({ color: 0xc4c8cc, metalness: .9, roughness: .35 }) : stoff({ color: p.color });
    cache.set(k, m); return m;
  };
  const formen = modell.shapes.map(s => {
    const g = new THREE.BufferGeometry(), ix = bytes(s.i).buffer;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes(s.p).buffer), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(s.n).buffer), 3, true));
    g.setIndex(new THREE.BufferAttribute(s.w === 4 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); g.computeBoundingBox(); return g;
  });
  const teile = new Map();                                // "ecken_a[0]" -> { gruppe, matrix, kasten }
  const gruppen = modell.parts.map(p => {
    const geo = formen[p.shape], klar = p.mat === 'Clear polycarbonate', n = p.m.length;
    const alt = new THREE.InstancedMesh(geo, material(p), n), neu = new THREE.InstancedMesh(geo, klar ? neuKlar : neuStoff, n);
    for (const m of [alt, neu]) { m.frustumCulled = false; m.count = 0; if (klar) m.renderOrder = 2; wurzel.add(m); }
    const g = { alt, neu };
    p.m.forEach((m, i) => { const matrix = new THREE.Matrix4().fromArray(m); teile.set(n > 1 ? `${p.name}[${i}]` : p.name, { g, matrix, kasten: geo.boundingBox.clone().applyMatrix4(matrix) }); });
    return g;
  });
  for (const s of schritte) for (const a of s.zeigen) if (!teile.has(a)) throw new Error('Teil fehlt: ' + a);

  let jetzt = -1, beginn = 0, fahrt = null, laeuft = false; const M = new THREE.Matrix4(), v = new THREE.Vector3();
  const griff = new OrbitControls(kamera, renderer.domElement); griff.enablePan = false; griff.enableZoom = false;
  renderer.domElement.style.touchAction = 'pan-y';
  griff.addEventListener('start', () => { fahrt = null; }); griff.addEventListener('change', () => wecken());
  feld.insertBefore(renderer.domElement, feld.firstChild);

  const DAUER = 900, dauer = s => DAUER + (s.neu.length > 40 ? 0 : Math.min(1800, s.neu.length * 90));
  function stellen(t) {
    const s = schritte[jetzt], neu = new Map(s.neu.map(([a, r], i) => [a, [r, i]])), n = s.neu.length > 40 ? 1 : s.neu.length;
    for (const g of gruppen) g.alt.count = g.neu.count = 0;
    for (const a of s.zeigen) {
      const p = teile.get(a), x = neu.get(a), mesh = x ? p.g.neu : p.g.alt; M.copy(p.matrix);
      if (x && x[0] && !ruhig) {
        const ab = n > 1 ? x[1] / (n - 1) * (dauer(s) - DAUER) : 0, q = 1 - Math.min(1, Math.max(0, (t - ab) / DAUER)), w = q * q * q * 170;
        RICHTUNG[x[0]].forEach((d, i) => { M.elements[12 + i] += d * w; });
      }
      mesh.setMatrixAt(mesh.count++, M); mesh.instanceMatrix.needsUpdate = true;
    }
  }
  function ziel() {
    const s = schritte[jetzt], k = new THREE.Box3(); s.zeigen.forEach(a => k.union(teile.get(a).kasten));
    const mitte = welt(k.getCenter(new THREE.Vector3())), radius = k.getSize(new THREE.Vector3()).length() / 2;
    const a = s.az * Math.PI / 180, e = s.el * Math.PI / 180, r = Math.max(170, radius * 1.12) / Math.sin(14 * Math.PI / 180) / Math.min(1, kamera.aspect);
    return { mitte, r, theta: a, phi: Math.PI / 2 - e };
  }
  function zeigen(i, sofort) {
    if (i === jetzt) return; jetzt = i; beginn = performance.now(); fahrt = ziel();
    if (sofort || ruhig) { griff.target.copy(fahrt.mitte); kamera.position.setFromSpherical(new THREE.Spherical(fahrt.r, fahrt.phi, fahrt.theta)).add(fahrt.mitte); fahrt = null; }
    wecken();
  }
  const kugel = new THREE.Spherical();
  function bild(zeit) {
    const f = .1, t = zeit - beginn;
    if (fahrt) {
      kugel.setFromVector3(v.copy(kamera.position).sub(griff.target)); let d = (fahrt.theta - kugel.theta) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      kugel.theta += d * f; kugel.phi += (fahrt.phi - kugel.phi) * f; kugel.radius += (fahrt.r - kugel.radius) * f; griff.target.lerp(fahrt.mitte, f);
      kamera.position.setFromSpherical(kugel).add(griff.target);
      if (Math.abs(d) < .003 && Math.abs(fahrt.r - kugel.radius) < 2) fahrt = null;
    }
    kamera.lookAt(griff.target); licht.position.copy(kamera.position).sub(griff.target).add(v.set(-300, 900, 0));
    stellen(t); renderer.render(szene, kamera);
    if (fahrt || t < dauer(schritte[jetzt]) + 60) requestAnimationFrame(bild); else laeuft = false;
  }
  function wecken() { if (!laeuft) { laeuft = true; requestAnimationFrame(bild); } }
  function groesse() { const b = feld.clientWidth, h = feld.clientHeight; if (!b || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(b, h, false); kamera.aspect = b / h; kamera.updateProjectionMatrix(); wecken(); }
  const waehlen = sofort => {
    const linie = innerHeight * (innerWidth < 900 ? .7 : .5); let i = 0;
    artikel.forEach((a, k) => { if (a.getBoundingClientRect().top < linie) i = k; }); zeigen(i, sofort === true);
  };
  jetzt = -1; kamera.aspect = feld.clientWidth / feld.clientHeight; waehlen(true); groesse(); new ResizeObserver(groesse).observe(feld);
  addEventListener('scroll', waehlen, { passive: true }); addEventListener('resize', waehlen);
  $('#nochmal').onclick = () => { beginn = performance.now(); fahrt = ziel(); wecken(); };
  if (ruhig) $('#nochmal').hidden = true;
  $('#lade').remove(); feld.classList.add('bereit');
}
start().catch(e => { console.warn('3D nicht verfügbar:', e.message); $('#lade').textContent = '3D-Ansicht hier nicht verfügbar'; $('#nochmal').hidden = true; });
