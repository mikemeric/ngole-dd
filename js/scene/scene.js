// Scène 3D du territoire fictif de Ngolè : terrain issu de la géométrie des plans, objets, instruments, soleil, crue, saisons.
import * as THREE from '../../vendor/three.module.min.js';
import { OrbitControls } from '../../vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from '../../vendor/CSS2DRenderer.js';
import { RoomEnvironment } from '../../vendor/RoomEnvironment.js';
import * as T from '../case/terrain.js';
import { TEMOINS } from '../case/data.js';

const CX = 320, CY = 220;
const C = { foret: 0x0e251f, lat: 0xb04821, latC: 0xd98a64, soleil: 0xf2b33d, feuille: 0x5e9e4b, ciel: 0x438bca, encre: 0x1d2b26, clair: 0xf6f6f2, sable: 0xefe9df };

export class Scene3D {
  constructor(canvas, host, opts = {}) {
    this.canvas = canvas; this.host = host; this.ex = 1; this.listeners = {}; this.dirty = true; this.anim = new Set(); this.picks = [];
    this.quality = opts.quality || 'moyen';
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.quality !== 'bas', powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbfd8e6);
    this.scene.fog = new THREE.Fog(0xbfd8e6, 500, 1400);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.5, 3000);
    this.camera.position.set(-160, 260, 420);
    this.labels = new CSS2DRenderer(); this.labels.domElement.className = 'labels3d'; host.appendChild(this.labels.domElement);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.12; this.controls.maxPolarAngle = Math.PI * 0.47; this.controls.minDistance = 12; this.controls.maxDistance = 900;
    this.controls.target.set(0, 0, 0); this.controls.addEventListener('change', () => (this.dirty = true));
    this.hemi = new THREE.HemisphereLight(0xdfefff, 0x6b5a3a, 1.1); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2dc, 2.4); this.sun.target.position.set(0, 0, 0); this.scene.add(this.sun, this.sun.target);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.tools = new THREE.Group(); this.scene.add(this.tools);
    this.applyQuality(this.quality, true);
    this.build();
    this.setSun(10, 0);
    this._bindPointer();
    this.resize(); new ResizeObserver(() => this.resize()).observe(host);
    this.fps = { n: 0, t: performance.now(), v: 60 };
    const loop = () => { requestAnimationFrame(loop); this.frame(); };
    loop();
  }
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, d) { (this.listeners[ev] || []).forEach((f) => f(d)); }
  w(x, y, dz = 0) { return new THREE.Vector3(x - CX, (T.z(x, y) + dz) * this.ex, -(y - CY)); }
  toCase(v) { return [v.x + CX, -v.z + CY]; }

  applyQuality(q, first) {
    this.quality = q;
    const pr = q === 'bas' ? 1 : q === 'moyen' ? Math.min(1.5, devicePixelRatio) : Math.min(2, devicePixelRatio);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = q !== 'bas'; this.renderer.shadowMap.type = q === 'haut' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sun.castShadow = q !== 'bas';
    const s = q === 'haut' ? 2048 : 1024; this.sun.shadow.mapSize.set(s, s); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.4;
    if (q === 'haut' && !this.envDone) { const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.35; this.envDone = true; }
    if (q !== 'haut' && this.scene.environment) { this.scene.environment = null; this.envDone = false; }
    this.renderer.shadowMap.needsUpdate = true; this.dirty = true;
    if (!first) this.emit('quality', q);
  }

  // ------------------------------------------------------------------ construction
  build() {
    this.root.clear(); this.picks = [];
    this.buildTerrain(); this.buildWater(); this.buildRoads(); this.buildZones(); this.buildBuildings(); this.buildTrees(); this.buildTraces(); this.buildEmprises(); this.buildPeople(); this.buildLabels();
    this.dirty = true;
  }
  colorAt(x, y) {
    const zz = T.z(x, y), d = y - T.ym(x);
    const c = new THREE.Color();
    if (d < 6 && d > -6) c.set(0x6f8f5a);
    else if (zz < 3.2) c.set(0x5f8f45).lerp(new THREE.Color(0x7aa257), Math.min(1, (zz - 1) / 2));
    else c.set(0x7d9a52).lerp(new THREE.Color(0x9a9a5c), Math.min(1, (zz - 3) / 9));
    if (T.pointInPoly([x, y], T.GIC)) c.set(0x4f7d33);
    if (Math.abs(y - T.PISTE_Y) < T.PISTE_W / 2 + 0.5 || (Math.abs(x - T.CHEMIN_X) < 2.2 && y > 205 && y < T.PISTE_Y)) c.set(this.rainy ? 0x8a4a2a : C.lat);
    const n = (Math.sin(x * 0.31) * Math.cos(y * 0.27) + Math.sin(x * 0.07 + y * 0.05)) * 0.03; c.offsetHSL(0, 0, n);
    return c;
  }
  buildTerrain() {
    const st = this.quality === 'bas' ? 5 : this.quality === 'moyen' ? 3 : 2;
    const { x0, x1, y0, y1 } = T.BOUNDS; const nx = Math.round((x1 - x0) / st), ny = Math.round((y1 - y0) / st);
    const pos = new Float32Array((nx + 1) * (ny + 1) * 3), col = new Float32Array((nx + 1) * (ny + 1) * 3), idx = [];
    let k = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * st, y = y0 + j * st; const zz = T.z(x, y);
      pos[k] = x - CX; pos[k + 1] = zz * this.ex; pos[k + 2] = -(y - CY); const c = this.colorAt(x, y); col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; k += 3;
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    this.terrain = new THREE.Mesh(g, m); this.terrain.receiveShadow = true; this.terrain.userData = { kind: 'terrain' }; this.root.add(this.terrain);
    this.contours = this.makeContours(1); this.root.add(this.contours); this.contours.visible = !!this.showContours;
    // socle
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 6, y1 - y0), new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 1 }));
    skirt.position.set((x0 + x1) / 2 - CX, -3.05, -((y0 + y1) / 2 - CY)); this.root.add(skirt);
  }
  makeContours(eq) {
    const st = 2, { x0, x1, y0, y1 } = T.BOUNDS, nx = Math.round((x1 - x0) / st), ny = Math.round((y1 - y0) / st);
    const Z = []; for (let j = 0; j <= ny; j++) { Z.push([]); for (let i = 0; i <= nx; i++) Z[j].push(T.z(x0 + i * st, y0 + j * st)); }
    const thin = [], bold = [];
    for (let lv = Math.ceil(0.5 / eq) * eq; lv < 15; lv += eq) {
      const arr = Math.abs(lv / 5 - Math.round(lv / 5)) < 1e-6 ? bold : thin;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const v = [Z[j][i], Z[j][i + 1], Z[j + 1][i + 1], Z[j + 1][i]], p = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const pts = [];
        for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a - lv) * (b - lv) < 0) { const t = (lv - a) / (b - a); const pa = p[e], pb = p[(e + 1) % 4]; pts.push([x0 + (pa[0] + t * (pb[0] - pa[0])) * st, y0 + (pa[1] + t * (pb[1] - pa[1])) * st]); } }
        if (pts.length >= 2) for (let q = 0; q + 1 < pts.length; q += 2) { for (const pp of [pts[q], pts[q + 1]]) arr.push(pp[0] - CX, (lv + 0.06) * this.ex, -(pp[1] - CY)); }
      }
    }
    const grp = new THREE.Group();
    const mk = (a, c, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o })); };
    grp.add(mk(thin, 0x3b2a1a, 0.45), mk(bold, 0x2a1a0e, 0.85)); grp.userData.eq = eq;
    return grp;
  }
  setContours(on, eq = 1) {
    this.showContours = on;
    if (on && this.contours.userData.eq !== eq) { this.root.remove(this.contours); this.contours = this.makeContours(eq); this.root.add(this.contours); }
    this.contours.visible = on; this.dirty = true;
  }
  ribbon(pts, w, color, dz = 0.08, opts = {}) {
    const pos = [], idx = [];
    const P = [];
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const L = Math.hypot(bx - ax, by - ay); const n = Math.max(1, Math.ceil(L / 3)); for (let k = 0; k < n; k++) P.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]); }
    P.push(pts[pts.length - 1]);
    P.forEach((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(i - 1, 0)]; let dx = q[0] - r[0], dy = q[1] - r[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const nx = -dy * w / 2, ny = dx * w / 2;
      for (const s of [-1, 1]) { const x = p[0] + s * nx, y = p[1] + s * ny; pos.push(x - CX, (opts.flat !== undefined ? opts.flat : T.z(x, y) + dz) * this.ex + (opts.flat !== undefined ? 0 : 0), -(y - CY)); } });
    for (let i = 0; i < P.length - 1; i++) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    if (P.length > 1) { const ux = pos[3] - pos[0], uz = pos[5] - pos[2], vx = pos[6] - pos[0], vz = pos[8] - pos[2]; if (uz * vx - ux * vz > 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.9, metalness: 0, transparent: !!opts.opacity, opacity: opts.opacity ?? 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.receiveShadow = true; return m;
  }
  buildWater() {
    const pts = []; for (let x = T.BOUNDS.x0; x <= T.BOUNDS.x1; x += 4) pts.push([x, T.ym(x)]);
    this.river = this.ribbon(pts, 5, 0x3f7fa8, 0.12, { rough: 0.2 }); this.river.material.metalness = 0.1; this.root.add(this.river);
    const fg = new THREE.PlaneGeometry(T.BOUNDS.x1 - T.BOUNDS.x0, 170); fg.rotateX(-Math.PI / 2);
    this.flood = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x4a86b8, transparent: true, opacity: 0.55, roughness: 0.15 }));
    this.flood.position.set((T.BOUNDS.x0 + T.BOUNDS.x1) / 2 - CX, 0, -(55 - CY)); this.flood.visible = false; this.root.add(this.flood);
  }
  setFlood(level) { // level = cote absolue (m) ou null
    if (level == null) this.flood.visible = false; else { this.flood.visible = true; this.flood.position.y = level * this.ex; }
    this.dirty = true;
  }
  buildRoads() {
    this.piste = this.ribbon([[T.BOUNDS.x0, T.PISTE_Y], [T.BOUNDS.x1, T.PISTE_Y]], T.PISTE_W, C.lat, 0.1); this.root.add(this.piste);
    this.chemin = this.ribbon([[T.CHEMIN_X, T.PISTE_Y], [T.CHEMIN_X, 214]], 4, 0xb8643c, 0.1); this.root.add(this.chemin);
    this.sentier = this.ribbon(T.SENTIER, 1.6, 0xc49a6c, 0.1); this.root.add(this.sentier);
  }
  setSeason(rainy) {
    this.rainy = rainy;
    this.sentier.material.color.set(rainy ? 0x5a3a22 : 0xc49a6c);
    this.scene.background.set(rainy ? 0x9aa8b0 : 0xbfd8e6); this.scene.fog.color.set(rainy ? 0x9aa8b0 : 0xbfd8e6);
    this.hemi.intensity = rainy ? 0.8 : 1.1; this.sun.intensity = rainy ? 0.9 : 2.4;
    this.river.scale.set(1, 1, 1); this.flagSentier.visible = rainy; this.dirty = true;
  }
  buildZones() {
    // planches maraîchères du GIC
    const beds = new THREE.Group();
    for (let y = 54; y < 91; y += 3.2) { const b = new THREE.Mesh(new THREE.BoxGeometry(46, 0.25, 1.8), new THREE.MeshStandardMaterial({ color: 0x3f6b28, roughness: 1 })); const p = this.w(487, y, 0.12); b.position.copy(p); b.receiveShadow = true; beds.add(b); }
    this.beds = beds; this.root.add(beds);
    const outline = (poly, color, dz = 0.2) => { const pts = poly.concat([poly[0]]).map((p) => this.w(p[0], p[1], dz)); const g = new THREE.BufferGeometry().setFromPoints(pts); return new THREE.Line(g, new THREE.LineDashedMaterial({ color, dashSize: 2, gapSize: 1.2 })); };
    const gic = outline(T.GIC, 0x2d4d1d); gic.computeLineDistances(); this.root.add(gic);
    const eb = outline(T.EBONGUE, 0x6a4a18); eb.computeLineDistances(); this.root.add(eb);
    // panneau « sentier impraticable »
    const f = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2), new THREE.MeshStandardMaterial({ color: 0x333333 })); pole.position.y = 1; f.add(pole);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0xe63946 })); pl.position.y = 2.1; f.add(pl);
    f.position.copy(this.w(472, 160)); f.visible = false; this.flagSentier = f; this.root.add(f);
  }
  house(x, y, w, d, h, wall, roof, rot = 0) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wall, roughness: 0.9 })); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, Math.max(w, d) * 0.74, h * 0.55, 4, 1), new THREE.MeshStandardMaterial({ color: roof, roughness: 0.6, metalness: 0.3 })); r.rotation.y = Math.PI / 4; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); r.position.y = h + h * 0.27; r.castShadow = true; g.add(r);
    g.position.copy(this.w(x, y)); g.rotation.y = rot; return g;
  }
  buildBuildings() {
    this.csi = this.house(T.CSI[0] - 12, T.CSI[1] + 2, 16, 9, 3.6, 0xf3efe6, 0x7c8b91); this.csi.userData = { kind: 'bat', id: 'CSI' }; this.root.add(this.csi); this.picks.push(this.csi);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 0.1), new THREE.MeshBasicMaterial({ color: 0xd62828 })); cross.position.set(0, 2.6, 4.56); this.csi.add(cross); const c2 = cross.clone(); c2.rotation.z = Math.PI / 2; this.csi.add(c2);
    this.csiWin = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0xffd27a, emissiveIntensity: 0 })); this.csiWin.position.set(0, 1.8, -4.56); this.csi.add(this.csiWin);
    this.atelier = new THREE.Group(); const roof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 9), new THREE.MeshStandardMaterial({ color: 0x8d9aa0, metalness: 0.4, roughness: 0.5 })); roof.position.y = 3.4; roof.castShadow = true; this.atelier.add(roof);
    for (const [px, pz] of [[-6.5, -4], [6.5, -4], [-6.5, 4], [6.5, 4]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.4), new THREE.MeshStandardMaterial({ color: 0x6b4a2a })); p.position.set(px, 1.7, pz); this.atelier.add(p); }
    this.rapeuse = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1), new THREE.MeshStandardMaterial({ color: 0x2b6cb0, emissive: 0x000000 })); this.rapeuse.position.set(-3, 0.55, 0); this.rapeuse.castShadow = true; this.atelier.add(this.rapeuse);
    const sech = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 2.4), new THREE.MeshStandardMaterial({ color: 0x9c6b3c })); sech.position.set(3, 0.4, 0); this.atelier.add(sech);
    this.atelier.position.copy(this.w(T.ATELIER[0] + 10, T.ATELIER[1] - 3)); this.atelier.userData = { kind: 'bat', id: 'ATELIER' }; this.root.add(this.atelier); this.picks.push(this.atelier);
    // groupe électrogène du CSI + fumée
    this.groupe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1), new THREE.MeshStandardMaterial({ color: 0xd4a017 })); this.groupe.position.copy(this.w(T.CSI[0] - 2, T.CSI[1] - 6, 0.6)); this.groupe.castShadow = true; this.root.add(this.groupe);
    this.smoke = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), new THREE.MeshBasicMaterial({ color: 0x555555, transparent: true, opacity: 0.5 })); this.smoke.position.copy(this.groupe.position).add(new THREE.Vector3(0, 1.6, 0)); this.smoke.visible = false; this.root.add(this.smoke);
    this.coffret = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xb0b8bc, metalness: 0.5, roughness: 0.4 })); this.coffret.position.copy(this.w(...T.COFFRET, 0.8)); this.coffret.castShadow = true; this.coffret.userData = { kind: 'pt', id: 'coffret' }; this.root.add(this.coffret); this.picks.push(this.coffret);
    const rn = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); rn.position.copy(this.w(...T.RN, 0.45)); rn.userData = { kind: 'pt', id: 'RN' }; this.root.add(rn); this.picks.push(rn);
    // habitat dispersé (instancié)
    const r = mulberry(7), houses = [];
    for (let n = 0; n < 60 && houses.length < 34; n++) { const x = 400 + r() * 240, y = 225 + r() * 120; if (Math.hypot(x - T.CSI[0], y - T.CSI[1]) < 22 || Math.hypot(x - T.ATELIER[0], y - T.ATELIER[1]) < 20 || Math.abs(x - T.CHEMIN_X) < 8 || Math.hypot(x - T.RN[0], y - T.RN[1]) < 6 || Math.abs(y - T.PISTE_Y) < 10) continue; houses.push([x, y, r()]); }
    for (let n = 0; n < 12; n++) { const x = 150 + r() * 220, y = 372 + r() * 70; if (x < 120) continue; houses.push([x, y, r()]); }
    const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 2.8, 5), new THREE.MeshStandardMaterial({ color: 0xcfb896, roughness: 0.95 }), houses.length);
    const roofM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.01, 4.6, 1.6, 4), new THREE.MeshStandardMaterial({ color: 0x8a949a, metalness: 0.35, roughness: 0.55 }), houses.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
    houses.forEach(([x, y, a], i) => { const p = this.w(x, y); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a * Math.PI); m4.compose(p.clone().add(new THREE.Vector3(0, 1.4, 0)), q, s1); wall.setMatrixAt(i, m4); const q2 = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4)); m4.compose(p.clone().add(new THREE.Vector3(0, 3.6, 0)), q2, new THREE.Vector3(1, 1, 0.8)); roofM.setMatrixAt(i, m4); });
    wall.castShadow = roofM.castShadow = true; wall.receiveShadow = true; this.root.add(wall, roofM);
  }
  tree(x, y, h, kind) {
    const g = new THREE.Group(); const trunkH = kind === 'palmier' ? h * 0.85 : h * 0.4;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(kind === 'fromager' ? 0.9 : 0.3, kind === 'fromager' ? 1.6 : 0.45, trunkH, 7), new THREE.MeshStandardMaterial({ color: kind === 'fromager' ? 0x9a9a8a : 0x5b4126 })); t.position.y = trunkH / 2; t.castShadow = true; g.add(t);
    if (kind === 'palmier') { for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 4.5, 4), new THREE.MeshStandardMaterial({ color: 0x3f7a2a })); f.position.set(Math.cos(k) * 1.6, trunkH + 0.2, Math.sin(k) * 1.6); f.rotation.set(Math.sin(k) * 1.3, 0, -Math.cos(k) * 1.3); f.castShadow = true; g.add(f); } }
    else { const cr = new THREE.Mesh(new THREE.SphereGeometry(kind === 'fromager' ? h * 0.32 : h * 0.33, 10, 8), new THREE.MeshStandardMaterial({ color: kind === 'fromager' ? 0x4f7b39 : 0x2f6b2a, roughness: 0.9 })); cr.scale.y = 0.75; cr.position.y = h - h * 0.3; cr.castShadow = true; g.add(cr); }
    g.position.copy(this.w(x, y)); return g;
  }
  buildTrees() {
    this.keyTrees = {};
    for (const t of T.TREES) { const g = this.tree(t.p[0], t.p[1], t.h, t.id); g.userData = { kind: 'tree', id: t.id }; this.root.add(g); this.picks.push(g); this.keyTrees[t.id] = g; }
    // forêt et bananiers, instanciés
    const r = mulberry(3), P = [];
    const free = (x, y) => !(T.pointInPoly([x, y], T.GIC) || Math.abs(y - T.PISTE_Y) < 9 || (x > 30 && x < 80 && y > 360 && y < 405) || (x > 465 && x < 510 && y > 55 && y < 95) || Math.abs(y - T.ym(x)) < 6 || (x > 380 && x < 650 && y > 190 && y < 350) || T.pointInPoly([x, y], T.EBONGUE) || (Math.abs(x - T.CHEMIN_X) < 8 && y > 200 && y < 365) || (x > 100 && x < 380 && y > 365 && y < 450));
    const n = this.quality === 'bas' ? 220 : 520;
    for (let k = 0; k < n * 3 && P.length < n; k++) { const x = T.BOUNDS.x0 + 4 + r() * (T.BOUNDS.x1 - T.BOUNDS.x0 - 8), y = T.BOUNDS.y0 + 4 + r() * (T.BOUNDS.y1 - T.BOUNDS.y0 - 8); if (free(x, y) && !(x > 300 && x < 560 && y > 60 && y < 200 && r() < 0.6)) P.push([x, y, 6 + r() * 9]); }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 1, 5), new THREE.MeshStandardMaterial({ color: 0x5b4126 }), P.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x2f5f27, roughness: 0.9, flatShading: true }), P.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    P.forEach(([x, y, h], i) => { const p = this.w(x, y); m4.compose(p.clone().add(new THREE.Vector3(0, h * 0.2, 0)), q, new THREE.Vector3(1, h * 0.4, 1)); trunk.setMatrixAt(i, m4); m4.compose(p.clone().add(new THREE.Vector3(0, h * 0.62, 0)), q, new THREE.Vector3(h * 0.3, h * 0.27, h * 0.3)); crown.setMatrixAt(i, m4); crown.setColorAt(i, col.setHSL(0.27 + r() * 0.06, 0.45, 0.22 + r() * 0.1)); });
    trunk.castShadow = crown.castShadow = true; this.root.add(trunk, crown);
    // bananeraie de M. Ebongué
    const B = []; for (let k = 0; k < 900 && B.length < 140; k++) { const x = 300 + r() * 220, y = T.EB_YBOT + r() * (T.EB_YTOP - T.EB_YBOT); if (T.pointInPoly([x, y], T.EBONGUE)) B.push([x, y]); }
    const ban = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 4, 5), new THREE.MeshStandardMaterial({ color: 0x6aa23a, flatShading: true }), B.length);
    B.forEach(([x, y], i) => { m4.compose(this.w(x, y, 2), q, new THREE.Vector3(1, 1, 1)); ban.setMatrixAt(i, m4); }); ban.castShadow = true; this.root.add(ban);
    // touffes de la friche (site B)
    const F = []; for (let k = 0; k < 160; k++) { const x = 22 + r() * 80, y = 368 + r() * 40; if (!(x > 38 && x < 64 && y > 370 && y < 396)) F.push([x, y]); }
    const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.6, 1.2, 4), new THREE.MeshStandardMaterial({ color: 0xa3a25a }), F.length);
    F.forEach(([x, y], i) => { m4.compose(this.w(x, y, 0.5), q, new THREE.Vector3(1, 1, 1)); tuft.setMatrixAt(i, m4); }); this.root.add(tuft);
  }
  tube(pts, color, r = 0.35, dz = 0.35) {
    const P = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 4)); for (let k = 0; k < n; k++) P.push(this.w(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, dz)); }
    P.push(this.w(...pts[pts.length - 1], dz));
    const curve = new THREE.CurvePath(); for (let i = 0; i < P.length - 1; i++) curve.add(new THREE.LineCurve3(P[i], P[i + 1]));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, P.length * 2, r, 5, false), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.5 }));
    return m;
  }
  buildTraces() {
    this.traces = {};
    const defs = { A: [T.TRACE_A, 0x438bca], B1: [T.TRACE_B1, 0xf2b33d], B2: [T.TRACE_B2, 0xd98a64], CSI: [T.DEPART_CSI, 0xffffff], AT: [T.DEPART_ATELIER, 0xffffff] };
    for (const [k, [pts, c]] of Object.entries(defs)) {
      const g = new THREE.Group(); g.add(this.tube(pts, c, k.length > 2 ? 0.2 : 0.35));
      for (const p of pts) { const pk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.6, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })); pk.position.copy(this.w(p[0], p[1], 0.8)); pk.userData = { kind: 'picket', trace: k, p }; g.add(pk); this.picks.push(pk); }
      g.userData = { trace: k }; this.traces[k] = g; this.root.add(g);
    }
  }
  showTraces(list) { for (const [k, g] of Object.entries(this.traces)) g.visible = list.includes(k) || k === 'CSI' || k === 'AT'; this.dirty = true; }
  buildEmprises() {
    this.emp = {};
    for (const [k, rect] of [['A', T.A_EMP], ['B', T.B_EMP]]) {
      const g = new THREE.Group();
      const pts = rect.concat([rect[0]]).map((p) => this.w(p[0], p[1], 0.25));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff })));
      const pv = new THREE.Group(); const mod = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.06, 1.13), new THREE.MeshStandardMaterial({ color: 0x1b2f4a, metalness: 0.6, roughness: 0.25 }), 44);
      const [x0, y0] = rect[0]; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (10 * Math.PI) / 180), s = new THREE.Vector3(1, 1, 1);
      let i = 0; for (let row = 0; row < 4; row++) for (let c = 0; c < 11; c++) { const x = x0 + 4 + c * 1.18 * 1.2, y = y0 + 4 + row * 3.2; const p = this.w(x, y, 1.0); m4.compose(p, q, s); mod.setMatrixAt(i++, m4); }
      mod.castShadow = true; mod.receiveShadow = true; pv.add(mod);
      const local = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3), new THREE.MeshStandardMaterial({ color: 0xe8e2d4 })); local.position.copy(this.w(x0 + 18, y0 + 19, 1.3)); local.castShadow = true; pv.add(local); g.userData.local = local;
      pv.visible = false; g.add(pv); g.userData.pv = pv;
      g.userData.kind = 'emprise'; g.userData.id = k; this.emp[k] = g; this.root.add(g);
    }
  }
  showPV(site) { for (const k of ['A', 'B']) this.emp[k].userData.pv.visible = site === k || site === 'AB'; this.dirty = true; }
  raiseLocalA(h) { const l = this.emp.A.userData.local; l.position.y = (T.z(T.A_X0 + 18, T.A_Y0 + 19) + 1.3 + h) * this.ex; this.dirty = true; }
  shiftEmpriseB(dx) { this.emp.B.position.x = dx; this.dirty = true; }
  buildPeople() {
    this.people = {};
    for (const t of TEMOINS) {
      const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.3, 10), new THREE.MeshStandardMaterial({ color: t.c })); body.position.y = 0.65; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: 0x5a3a26 })); head.position.y = 1.6; g.add(head);
      g.scale.setScalar(2.2); g.position.copy(this.w(...t.p)); g.userData = { kind: 'temoin', id: t.id }; body.castShadow = true;
      const el = document.createElement('button'); el.className = 'bubble'; el.textContent = '💬'; el.title = t.nom; el.setAttribute('aria-label', 'Écouter : ' + t.nom); el.addEventListener('click', (e) => { e.stopPropagation(); this.emit('pick', { kind: 'temoin', id: t.id }); });
      const lab = new CSS2DObject(el); lab.position.set(0, 2.4, 0); g.add(lab); g.userData.bubble = el;
      this.root.add(g); this.picks.push(g); this.people[t.id] = g;
    }
  }
  markMet(id, met) { const b = this.people[id]?.userData.bubble; if (b) b.classList.toggle('met', !!met); }
  buildLabels() {
    this.labelObjs = [];
    const L = [['Site A', 487, 74, 3, 'lab-site'], ['Site B', 51, 384, 3, 'lab-site'], ['CSI', T.CSI[0] - 12, T.CSI[1] + 2, 7], ['Atelier', T.ATELIER[0] + 10, T.ATELIER[1] - 3, 6], ['Coffret', ...T.COFFRET, 3],
      ['Marigot', 300, T.ym(300), 2, 'lab-water'], ['Piste communale', 250, T.PISTE_Y, 2], ['Bananeraie de M. Ebongué', 400, (T.EB_YTOP + T.EB_YBOT) / 2, 5], ['Parcelle du GIC des maraîchères', 487, 52, 2.5],
      ['Manguier', ...T.MANGUIER, 11], ['Fromager', ...T.KAPOKIER, 21], ['Borne RN', ...T.RN, 2], ['Sentier', 471, 150, 2]];
    for (const [t, x, y, dz, cls] of L) { const el = document.createElement('div'); el.className = 'lab3d ' + (cls || ''); el.textContent = t; const o = new CSS2DObject(el); o.position.copy(this.w(x, y, dz)); this.root.add(o); this.labelObjs.push(o); }
  }
  setLabels(on) { this.labelObjs.forEach((o) => (o.visible = on)); this.dirty = true; }

  // ------------------------------------------------------------------ soleil, heure
  setSun(alphaDeg, azDeg) { // hauteur α et azimut (0 = est, 180 = ouest)
    this.alpha = alphaDeg; const a = (alphaDeg * Math.PI) / 180, az = (azDeg * Math.PI) / 180;
    const dir = new THREE.Vector3(Math.cos(a) * Math.cos(az), Math.sin(a), -Math.cos(a) * Math.sin(az) * 0.25).normalize();
    this.sunDir = dir; this.updateShadowBox(); this.dirty = true; this.renderer.shadowMap.needsUpdate = true;
  }
  updateShadowBox() {
    const t = this.controls.target, R = Math.min(260, Math.max(60, this.camera.position.distanceTo(t) * 0.6));
    this.sun.position.copy(t).addScaledVector(this.sunDir, 600); this.sun.target.position.copy(t); this.sun.target.updateMatrixWorld();
    const c = this.sun.shadow.camera; c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 100; c.far = 1200; c.updateProjectionMatrix();
  }
  setHour(h, powered) { // ambiance de la journée (séance 2)
    const day = h >= 6 && h < 18; const alpha = day ? Math.max(4, 70 * Math.sin((Math.PI * (h - 6)) / 12)) : 0;
    this.setSun(day ? alpha : 10, h < 12 ? 10 : 170);
    this.sun.intensity = day ? 2.4 : 0.35; this.sun.color.set(day ? 0xfff2dc : 0x9bb4e0); this.hemi.intensity = day ? 1.1 : 0.55;
    const night = new THREE.Color(0x1c2c44), dayc = new THREE.Color(this.rainy ? 0x9aa8b0 : 0xbfd8e6); const k = day ? Math.min(1, alpha / 15) : 0;
    this.scene.background.copy(night).lerp(dayc, k); this.scene.fog.color.copy(this.scene.background);
    this.csiWin.material.emissiveIntensity = powered.csiLight ? 2.2 : 0; this.smoke.visible = !!powered.groupe; this.rapeuse.material.emissive.set(powered.rapeuse ? 0x2255aa : 0x000000);
    this.dirty = true;
  }
  resetDay() { this.sun.color.set(0xfff2dc); this.sun.intensity = this.rainy ? 0.9 : 2.4; this.hemi.intensity = this.rainy ? 0.8 : 1.1; this.scene.background.set(this.rainy ? 0x9aa8b0 : 0xbfd8e6); this.scene.fog.color.copy(this.scene.background); this.csiWin.material.emissiveIntensity = 0; this.smoke.visible = false; this.setSun(this.alpha ?? 45, 20); }

  // ------------------------------------------------------------------ caméra
  focus(name) {
    const F = { ensemble: [[335, 200], 650, 0.8], A: [[490, 90], 110, 0.75], B: [[60, 380], 110, 0.75], village: [[520, 230], 160, 0.85], traces: [[330, 260], 330, 0.95], bas: [[470, 70], 150, 0.6], csi: [[495, 205], 120, 1.05] };
    const [p, dist, pol] = F[name] || F.ensemble; const tgt = this.w(p[0], p[1]);
    const asp = this.camera.aspect, far = Math.max(1, 1.2 / asp);
    const pos = tgt.clone().add(new THREE.Vector3(0.15, Math.cos(pol) * 1.1, Math.sin(pol)).normalize().multiplyScalar(dist * far));
    this.tween(this.camera.position.clone(), pos, this.controls.target.clone(), tgt);
  }
  tween(p0, p1, t0, t1, ms = 700) { const s = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - s) / ms), e = k * k * (3 - 2 * k); this.camera.position.lerpVectors(p0, p1, e); this.controls.target.lerpVectors(t0, t1, e); this.dirty = true; if (k < 1) this.anim.add(f); else this.anim.delete(f); }; this.anim.add(f); }
  setExaggeration(ex) { this.ex = ex; const keep = [this.showContours, this.rainy]; this.build(); this.setContours(!!keep[0], this.contours.userData.eq); if (keep[1]) this.setSeason(true); this.emit('rebuilt'); }

  // ------------------------------------------------------------------ pointeur et instruments
  _bindPointer() {
    const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let down = null;
    this.canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) { down = null; return; } down = null;
      const r = this.canvas.getBoundingClientRect(); v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v, this.camera);
      const hitObj = ray.intersectObjects(this.picks.filter((o) => isVisible(o)), true)[0];
      const hitT = ray.intersectObject(this.terrain)[0];
      let ud = null; if (hitObj) { let o = hitObj.object; while (o && !o.userData.kind) o = o.parent; ud = o?.userData; }
      const pt = hitT ? this.toCase(hitT.point) : null;
      if (ud && ud.kind === 'picket') this.emit('pick', { kind: 'picket', trace: ud.trace, p: ud.p, point: ud.p });
      else if (ud && (!hitT || hitObj.distance <= hitT.distance + 1)) this.emit('pick', { ...ud, point: pt });
      else if (pt) this.emit('pick', { kind: 'terrain', point: pt });
    });
  }
  clearTools() { this.tools.clear(); this.dirty = true; }
  marker(p, color = 0xf2b33d, text) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), new THREE.MeshBasicMaterial({ color })); m.position.copy(this.w(p[0], p[1], 0.7)); this.tools.add(m);
    if (text) { const el = document.createElement('div'); el.className = 'lab3d lab-mes'; el.textContent = text; const o = new CSS2DObject(el); o.position.set(0, 2.2, 0); m.add(o); }
    this.dirty = true; return m;
  }
  polyline(pts, color = 0xf2b33d) { const P = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3)); for (let k = 0; k <= n; k++) P.push(this.w(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, 0.6)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), new THREE.LineBasicMaterial({ color, linewidth: 2 })); this.tools.add(l); this.dirty = true; return l; }
  rect(center, w, h, rot = 0, color = 0xf2b33d) { const c = Math.cos(rot), s = Math.sin(rot); const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]].map(([a, b]) => [center[0] + a * c - b * s, center[1] + a * s + b * c]); return this.polyline(pts, color); }
  shadowLine(tree, alphaDeg, azDeg) { const o = tree.h / Math.tan((alphaDeg * Math.PI) / 180); const az = (azDeg * Math.PI) / 180; const end = [tree.p[0] - Math.cos(az) * o, tree.p[1] + Math.sin(az) * o * 0.25]; this.polyline([tree.p, end], 0x1d2b26); this.marker(end, 0x1d2b26, 'ombre ' + fr(o) + ' m'); }

  // ------------------------------------------------------------------ rendu
  resize() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.labels.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true; }
  frame() {
    this.anim.forEach((f) => f()); const moved = this.controls.update();
    if (this.smoke.visible) { this.smoke.position.y += 0.03; this.smoke.material.opacity -= 0.006; if (this.smoke.material.opacity <= 0) { this.smoke.position.y = this.groupe.position.y + 1.6; this.smoke.material.opacity = 0.5; } this.dirty = true; }
    if (!this.dirty && !moved && !this.anim.size) { this.fps.t = performance.now(); this.fps.n = 0; return; }
    if (this.renderer.shadowMap.enabled) { this.updateShadowBox(); }
    this.renderer.render(this.scene, this.camera); this.labels.render(this.scene, this.camera); this.dirty = false;
    const now = performance.now(); this.fps.n++; if (now - this.fps.t > 1500) { this.fps.v = (this.fps.n * 1000) / (now - this.fps.t); this.fps.t = now; this.fps.n = 0; this.emit('fps', this.fps.v); }
  }
}
function isVisible(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function mulberry(a) { return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const fr = (v, n = 1) => Number(v).toLocaleString('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n });
export { T };
