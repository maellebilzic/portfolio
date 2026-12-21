/* ==========================================================================
   Objets 3D de l'accueil, un par univers :
   Studio : lunettes vintage · Plan : clap en nuage de points (façon plan)
   Cyber : vinyle et sa pochette · Salle obscure : appareil photo argentique
   Le showreel est projeté dans les verres, l'objectif et sur la pochette.
   Sans WebGL, le showreel reste affiché à plat.
   ========================================================================== */
import * as THREE from "./vendor/three.min.js";

const root = document.documentElement;
const stage = document.getElementById("reel");
const video = document.getElementById("reelVideo");
const holder = stage && stage.querySelector(".tint");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- petites textures dessinées ---------- */
function canvasTex(size, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const rand = (a, b) => a + Math.random() * (b - a);

const tortoise = () => canvasTex(512, (g, s) => {
  g.fillStyle = "#2a1308"; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 140; i++) {
    const x = rand(0, s), y = rand(0, s), r = rand(10, 70);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = ["rgba(196,120,48,", "rgba(150,78,28,", "rgba(232,170,80,", "rgba(70,30,10,"][i % 4];
    gr.addColorStop(0, c + rand(0.35, 0.8) + ")"); gr.addColorStop(1, c + "0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * rand(0.4, 1), rand(0, 3), 0, 7); g.fill();
  }
}, 1);

const leather = () => canvasTex(512, (g, s) => {
  g.fillStyle = "#141414"; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.35)";
    const r = rand(1, 3.2); g.beginPath(); g.arc(rand(0, s), rand(0, s), r, 0, 7); g.fill();
  }
}, 2);

const knurl = (n = 90) => canvasTex(256, (g, s) => {
  g.fillStyle = "#1a1a1a"; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? "#2c2c2c" : "#0c0c0c"; g.fillRect((i / n) * s, 0, s / n, s); }
});

const grooves = () => canvasTex(1024, (g, s) => {
  const c = s / 2;
  g.fillStyle = "#050505"; g.fillRect(0, 0, s, s);
  for (let r = c; r > c * 0.36; r -= 1.6) {
    const gap = [0.55, 0.68, 0.8, 0.9].some((k) => Math.abs(r / c - k) < 0.008);
    g.strokeStyle = gap ? "#1d1d1d" : Math.random() < 0.5 ? "#0d0d0d" : "#151515";
    g.lineWidth = gap ? 3 : 1;
    g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke();
  }
  const sh = g.createLinearGradient(0, 0, s, s);
  sh.addColorStop(0.3, "rgba(255,255,255,0)"); sh.addColorStop(0.5, "rgba(255,255,255,0.07)"); sh.addColorStop(0.7, "rgba(255,255,255,0)");
  g.fillStyle = sh; g.fillRect(0, 0, s, s);
});

/* identité « champ et chrome liquide » : images chargées une fois */
const imgCache = {};
function loadImg(src) {
  if (!imgCache[src]) imgCache[src] = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  return imgCache[src];
}
let projectTitles = null;
async function titles() {
  if (!projectTitles) projectTitles = await fetch("content/projects.json", { cache: "no-cache" }).then((r) => r.json()).then((l) => l.filter((p) => !p.hidden).map((p) => ({ t: p.title, y: p.year }))).catch(() => []);
  return projectTitles;
}
async function fontsReady() {
  try { await Promise.all([document.fonts.load('600 40px "Azeret Mono"'), document.fonts.load('700 40px "TeX Gyre Heros"')]); } catch (e) {}
}
// texte disposé en cercle, comme la tracklist du vinyle de référence
function circleText(g, text, cx, cy, r, start, size, color) {
  g.save(); g.fillStyle = color; g.textBaseline = "middle";
  // la police rétrécit si la tracklist est trop longue pour faire le tour
  g.font = `600 ${size}px "TeX Gyre Heros", Arial, sans-serif`;
  const full = g.measureText(text).width + text.length * r * 0.004;
  if (full > Math.PI * 2 * r * 0.9) size = Math.max(9, size * (Math.PI * 2 * r * 0.9) / full);
  g.font = `600 ${size}px "TeX Gyre Heros", Arial, sans-serif`;
  let a = start;
  for (const ch of text) {
    const w = g.measureText(ch).width;
    a += w / 2 / r;
    g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(ch, -w / 2, 0); g.restore();
    a += w / 2 / r + 0.004;
  }
  g.restore();
}
const tracklist = (list) => list.map((p, i) => `${String(i + 1).padStart(2, "0")}. ${p.t.toUpperCase()}  ${p.y || ""}`).join("   ·   ") + "   ·   MAËLLE BILZIC — SHOWREEL";

async function sleeveTextures() {
  await fontsReady();
  // la photo de pochette peut être remplacée depuis l'espace de modification (Textes > Photo de l'identité)
  const site = await fetch("content/site.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => ({}));
  const photo = (site.brandPhoto || "").replace(/^\/+/, "") || "assets/brand/champ.jpg";
  const [field, logo, mono, dos] = await Promise.all([loadImg(photo).then((i) => i || loadImg("assets/brand/champ.jpg")), loadImg("assets/brand/logo-liquide.png"), loadImg("assets/brand/monogramme-liquide.png"), site.brandPhoto ? null : loadImg("assets/brand/champ-dos.jpg")]);
  const list = await titles();
  const OLIVE = "#56652f";
  const front = canvasTex(1024, (g, s) => {
    if (field) g.drawImage(field, 0, 0, s, s); else { g.fillStyle = "#4a5a2a"; g.fillRect(0, 0, s, s); }
    if (logo) { const w = s * 0.7, h = w * logo.height / logo.width; g.drawImage(logo, (s - w) / 2, s * 0.77 - h / 2, w, h); }
  });
  const back = canvasTex(1024, (g, s) => {
    // dos : le champ continue, tracklist en cercle autour du monogramme, mentions et code-barres
    if (dos) g.drawImage(dos, 0, 0, s, s);
    else if (field) g.drawImage(field, 0, field.height * 0.3, field.width * 0.5, field.width * 0.5, 0, 0, s, s);
    g.fillStyle = "rgba(10,14,8,0.18)"; g.fillRect(0, 0, s, s);
    circleText(g, tracklist(list), s * 0.5, s * 0.47, s * 0.3, -Math.PI * 0.6, 22, "#f2f4ec");
    if (mono) { const w = 200, h = w * mono.height / mono.width; g.drawImage(mono, s * 0.5 - w / 2, s * 0.47 - h / 2, w, h); }
    g.fillStyle = "rgba(242,244,236,0.85)"; g.font = '500 12px "Azeret Mono", monospace';
    g.fillText("MB-" + String(new Date().getFullYear()).slice(2) + "  ·  MAËLLE BILZIC — SHOWREEL", 70, s - 92);
    g.fillText("RÉALISATRICE · VIDÉASTE · PHOTOGRAPHE · TOUS DROITS RÉSERVÉS", 70, s - 72);
    g.fillStyle = "#fff"; g.fillRect(s - 220, s - 122, 150, 60);
    for (let i = 0; i < 40; i++) { g.fillStyle = "#111"; g.fillRect(s - 212 + i * 3.4, s - 114, (i * 7) % 3 ? 1.4 : 2.4, 44); }
  });
  const inner = canvasTex(1024, (g, s) => {
    g.fillStyle = OLIVE; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "0,0,0"},0.05)`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
    circleText(g, tracklist(list), s / 2, s / 2, s * 0.3, -Math.PI * 0.75, 22, "#eef2e2");
  });
  const label = canvasTex(512, (g, s) => {
    // étiquette : la photo, le logo, deux lignes de texte
    const c = s / 2;
    g.save(); g.beginPath(); g.arc(c, c, c, 0, 7); g.clip();
    if (field) { g.drawImage(field, -s * 0.3, -s * 0.37, s * 1.6, s * 1.6); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 0, s, s); }  // cadré sur la roche, comme sur la planche else { g.fillStyle = "#6b7a55"; g.fillRect(0, 0, s, s); }
    if (logo) { const w = s * 0.72, h = w * logo.height / logo.width; g.drawImage(logo, c - w / 2, c - h / 2 + 40, w, h); }
    if (mono) { const w = 34, h = w * mono.height / mono.width; g.drawImage(mono, c - w / 2, c - 150, w, h); }
    g.fillStyle = "rgba(242,244,236,0.9)"; g.font = '600 13px "Azeret Mono", monospace'; g.textAlign = "center";
    g.fillText("01. " + ((list[0] && list[0].t) || "SHOWREEL").toUpperCase() + "   ·   FACE A   ·   33⅓", c, c + 96);
    g.restore();
    g.fillStyle = "#0b0b0b"; g.beginPath(); g.arc(c, c, 9, 0, 7); g.fill();
  });
  // sans photo personnalisée : les visuels exacts de la planche d'identité
  if (!site.brandPhoto) {
    const im = await Promise.all(["pochette-avant", "pochette-dos", "pochette-interieure", "etiquette"].map((f) => loadImg(`assets/brand/${f}.jpg`)));
    const t = (i, s, d) => (im[i] ? canvasTex(s, (g, S) => g.drawImage(im[i], 0, 0, S, S)) : d);
    return { front: t(0, 1024, front), back: t(1, 1024, back), inner: t(2, 1024, inner), label: t(3, 512, label) };
  }
  return { front, back, inner, label };
}

/* ---------- les objets ---------- */
function std(o) { return new THREE.MeshStandardMaterial(o); }
function tube(points, r, mat, seg = 64) {
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, 12, false), mat);
}

/* outils de modelage : contour lissé, décalage, cintrage */
function smoothClosed(points, n) {
  return new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal").getPoints(n).slice(0, n);
}
function offsetClosed(pts, d) {
  // signe de l'aire pour connaître l'orientation, puis décalage le long des normales
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a.x * b.y - b.x * a.y; }
  const sgn = area > 0 ? 1 : -1;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    return new THREE.Vector2(p.x + sgn * ty * d, p.y - sgn * tx * d);
  });
}
function bendGeometry(geo, fn) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + fn(pos.getX(i), pos.getY(i)));
  geo.computeVertexNormals();
  return geo;
}

function makeGlasses(videoTex) {
  // lunettes de soleil enveloppantes : cerclage plat en métal gun-metal, verres fumés galbés,
  // branches effilées ajourées près de la charnière, embouts noirs
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x9a9da2, metalness: 1, roughness: 0.24 });
  const tipMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x6c7178, map: videoTex, roughness: 0.02, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, transparent: true, opacity: 0.94 });
  const padMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, transparent: true, opacity: 0.45, clearcoat: 1 });
  const bend = (x, y) => -0.21 * x * x - 0.06 * y * y;
  // pistes de style (aperçu : ?lunettes=chrome | ecaille | mousse | bouclier)
  const look = new URLSearchParams(location.search).get("lunettes") || "labo";
  if (look === "labo") {            // lunettes de labo : polycarbonate transparent, verres clairs où passe le showreel
    const clear = { color: new THREE.Color(0xf4fbff), metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.35, ior: 1.58,
      attenuationColor: new THREE.Color(0xa6d6e6), attenuationDistance: 0.4, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 };
    Object.assign(metal, clear);
    Object.assign(tipMat, clear);
    Object.assign(lensMat, { color: new THREE.Color(0xffffff), metalness: 0, roughness: 0.02, opacity: 0.45, envMapIntensity: 1.8 });
  } else if (look === "chrome") {          // chrome liquide miroir, verres irisés
    Object.assign(metal, { color: new THREE.Color(0xf2f2f2), roughness: 0.04 });
    Object.assign(lensMat, { color: new THREE.Color(0x9a90c0), emissive: new THREE.Color(0x14102a), iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 700], metalness: 0.6, opacity: 0.97 });
  } else if (look === "ecaille") {  // écaille de tortue épaisse, verres dégradés ambre
    const tort = canvasTex(512, (g, S) => {
      g.fillStyle = "#3a1d0c"; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 260; i++) { const r = 6 + Math.random() * 40; g.fillStyle = ["#7a3d14", "#a8601f", "#1c0d05", "#c98a3a"][i % 4]; g.globalAlpha = 0.35 + Math.random() * 0.4; g.beginPath(); g.ellipse(Math.random() * S, Math.random() * S, r * 1.8, r, Math.random() * 3, 0, 7); g.fill(); }
    });
    metal.dispose(); Object.assign(metal, { map: tort, color: new THREE.Color(0xffffff), metalness: 0, roughness: 0.18 });
    Object.assign(lensMat, { color: new THREE.Color(0x8a5a2a), opacity: 0.9 });
  } else if (look === "mousse") {   // acétate translucide vert mousse, verres bordeaux (couleurs de l'identité)
    const ace = new THREE.MeshPhysicalMaterial({ color: 0x9fb35c, roughness: 0.08, transmission: 0.6, thickness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
    Object.assign(metal, { color: ace.color, metalness: 0, roughness: 0.08 }); metal.dispose();
    Object.assign(lensMat, { color: new THREE.Color(0xb02040), emissive: new THREE.Color(0x3a0812), opacity: 0.92 });
    Object.assign(tipMat, { color: new THREE.Color(0x56652f) });
  } else if (look === "bouclier") { // sans monture, verres miroir jaune façon an 2000
    Object.assign(lensMat, { color: new THREE.Color(0xffe14d), emissive: new THREE.Color(0x7a6200), metalness: 0.3, roughness: 0.04, opacity: 1, iridescence: 0.5 });
    Object.assign(metal, { color: new THREE.Color(0xe8e8e8), roughness: 0.1 });
  }

  // pistes de monture (aperçu : ?monture=ovale | chat | ronde | carree)
  const forme = new URLSearchParams(location.search).get("monture");
  const ell = (cx, cy, rx, ry, k = 2) => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return [cx + rx * Math.sign(c) * Math.abs(c) ** (2 / k), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / k)]; });
  const SHAPES = {
    ovale: ell(0.81, 0.02, 0.7, 0.17),                       // fine et étirée, années 90
    ronde: ell(0.81, -0.02, 0.69, 0.5),                      // ronde oversize
    carree: ell(0.81, -0.03, 0.7, 0.3, 5),                   // rectangle aux angles adoucis
    chat: [[0.12, 0.1], [0.45, 0.2], [0.9, 0.27], [1.3, 0.36], [1.55, 0.4], [1.52, 0.18], [1.42, -0.12], [1.2, -0.27], [0.8, -0.3], [0.4, -0.24], [0.15, -0.1]],
  };
  const rimW = { carree: 0.1, chat: 0.085, ronde: 0.035, ovale: 0.04 }[forme] || 0.048;
  const lens2d = smoothClosed(SHAPES[forme] || [[0.12, 0.2], [0.4, 0.262], [0.8, 0.282], [1.2, 0.262], [1.43, 0.2], [1.51, 0.06], [1.49, -0.1], [1.38, -0.245], [1.1, -0.322], [0.7, -0.332], [0.38, -0.285], [0.18, -0.15], [0.1, 0.03]], 180)
    .map((p) => new THREE.Vector2(p.x, p.y));
  const side = new THREE.Group();

  // verre : épais, bords adoucis, galbé dans les deux sens
  const lensShape = new THREE.Shape(offsetClosed(lens2d, 0.012));
  const lensGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 64 });
  lensGeo.translate(0, 0, -0.013);
  const uv = lensGeo.attributes.uv, lp = lensGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (lp.getX(i) - 0.08) / 1.45, (lp.getY(i) + 0.35) / 0.66);
  side.add(new THREE.Mesh(bendGeometry(lensGeo, bend), lensMat));

  // cerclage : une bande plate qui entoure le verre
  const rimShape = new THREE.Shape(offsetClosed(lens2d, rimW));
  rimShape.holes.push(new THREE.Path(offsetClosed(lens2d, -0.004)));
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 3, curveSegments: 64 });
  rimGeo.translate(0, 0, -0.03);
  if (look !== "bouclier") side.add(new THREE.Mesh(bendGeometry(rimGeo, bend), metal));

  // tenon : relie le cerclage à la branche
  const endShape = new THREE.Shape();
  endShape.moveTo(1.47, 0.25); endShape.lineTo(1.62, 0.24); endShape.quadraticCurveTo(1.66, 0.24, 1.66, 0.2); endShape.lineTo(1.66, -0.04);
  endShape.quadraticCurveTo(1.66, -0.08, 1.62, -0.08); endShape.lineTo(1.5, -0.06); endShape.lineTo(1.47, 0.25);
  const endGeo = new THREE.ExtrudeGeometry(endShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 });
  endGeo.translate(0, 0, -0.03);
  side.add(new THREE.Mesh(bendGeometry(endGeo, bend), metal));

  // branche : bande effilée avec fenêtre ajourée, embout noir courbé, dans un repère local
  const arm = new THREE.Group();
  const tShape = new THREE.Shape();
  tShape.moveTo(0, 0.25); tShape.quadraticCurveTo(0.5, 0.235, 0.9, 0.18); tShape.lineTo(1.72, 0.125);
  tShape.quadraticCurveTo(1.78, 0.1, 1.72, 0.075); tShape.lineTo(0.9, 0.08); tShape.quadraticCurveTo(0.45, 0.02, 0, -0.06); tShape.lineTo(0, 0.25);
  const win = new THREE.Path();
  win.moveTo(0.11, 0.195); win.quadraticCurveTo(0.4, 0.19, 0.66, 0.16); win.lineTo(0.66, 0.11); win.quadraticCurveTo(0.4, 0.06, 0.11, 0.01); win.lineTo(0.11, 0.195);
  tShape.holes.push(win);
  const tGeo = new THREE.ExtrudeGeometry(tShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 3, curveSegments: 32 });
  arm.add(new THREE.Mesh(tGeo, metal));
  const tipCurve = new THREE.CatmullRomCurve3([[1.5, 0.1, 0.015], [1.8, 0.098, 0.015], [2.05, 0.06, 0.015], [2.24, -0.04, 0.015], [2.34, -0.17, 0.015]].map((p) => new THREE.Vector3(...p)));
  const tip = new THREE.Mesh(new THREE.TubeGeometry(tipCurve, 64, 0.038, 16, false), tipMat);
  tip.scale.z = 0.62; arm.add(tip);
  [1.5, 2.34].forEach((u, k) => { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), tipMat); cap.position.copy(tipCurve.getPoint(k)); cap.scale.z = 0.62; arm.add(cap); });
  // l'axe u de la branche part vers l'arrière, l'épaisseur vers l'extérieur
  arm.rotation.y = Math.PI / 2 - 0.05;
  arm.position.set(1.63, -0.02, bend(1.6, 0.08) - 0.01);
  side.add(arm);

  // plaquettes de nez sur tiges fines
  const stem = new THREE.CatmullRomCurve3([[0.16, -0.06, -0.02], [0.2, -0.1, -0.08], [0.24, -0.13, -0.13]].map((p) => new THREE.Vector3(...p)));
  side.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 16, 0.008, 8, false), metal));
  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), padMat);
  pad.scale.set(0.45, 1.1, 0.35); pad.position.set(0.25, -0.15, -0.15); pad.rotation.z = 0.35; side.add(pad);

  const g = new THREE.Group();
  const left = side.clone(); left.scale.x = -1;
  g.add(side, left);

  // pont : barre plate qui prolonge le haut des cerclages
  const br = new THREE.Shape();
  br.moveTo(-0.2, 0.2); br.quadraticCurveTo(0, 0.235, 0.2, 0.2); br.lineTo(0.2, 0.275); br.quadraticCurveTo(0, 0.3, -0.2, 0.275); br.lineTo(-0.2, 0.2);
  const brGeo = new THREE.ExtrudeGeometry(br, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 3, curveSegments: 24 });
  brGeo.translate(0, 0, -0.0275);
  g.add(new THREE.Mesh(bendGeometry(brGeo, bend), metal));

  // l'axe de rotation passe au milieu des lunettes
  g.position.z = 0.9;
  const wrap = new THREE.Group(); wrap.add(g);
  wrap.scale.setScalar(1.12);
  wrap.userData.baseTilt = 0.08;
  wrap.userData.studio = { shadow: 0.35 };
  wrap.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return wrap;
}

function makeSafetyGlasses(videoTex) {
  // lunettes de protection : un seul écran enveloppant teinté bronze (le showreel s'y reflète),
  // branches gris anthracite en matière souple, grip en losanges et ajours, plaquettes de nez
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const diamond = canvasTex(256, (c, s) => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, s, s); c.strokeStyle = "#2a2a2a"; c.lineWidth = 10;
    for (let k = -s; k < 2 * s; k += 42) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + s, s); c.stroke(); c.beginPath(); c.moveTo(k, s); c.lineTo(k + s, 0); c.stroke(); }
  }, 1);
  diamond.colorSpace = THREE.NoColorSpace;
  // matière souple : micro-grain mat (bump) et léger velours
  const micro = canvasTex(256, (c, s) => { const im = c.createImageData(s, s); for (let i = 0; i < im.data.length; i += 4) { const v = 110 + Math.random() * 40; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, 6);
  micro.colorSpace = THREE.NoColorSpace;
  const soft = P({ color: 0x404247, roughness: 0.68, bumpMap: micro, bumpScale: 0.6, sheen: 0.5, sheenColor: 0x6a6a6a, sheenRoughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5 });
  const grip = P({ color: 0x3d3f43, roughness: 0.8, bumpMap: diamond, bumpScale: 3, name: "Grip" });
  // verre : polycarbonate bronze (transmission + absorption : plus foncé sur la tranche), traitement miroir léger,
  // et le showreel qui s'y reflète nettement
  const lensMat = P({ color: 0xf2d6b8, transmission: 0.82, thickness: 0.05, ior: 1.58, attenuationColor: new THREE.Color(0xa0643a), attenuationDistance: 0.12,
    roughness: 0.015, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.01, specularIntensity: 1, iridescence: 0.3, iridescenceIOR: 1.6, iridescenceThicknessRange: [300, 520],
    emissive: 0xfff2e6, emissiveMap: videoTex, emissiveIntensity: 0.85, envMapIntensity: 2.4, name: "Verre" });
  const bend = (x, y) => -0.2 * x * x - 0.018 * x ** 4 - 0.05 * y * y;
  const g = new THREE.Group();

  // écran : une seule pièce, découpe du nez au centre
  const outline = smoothClosed([[-1.62, 0.2], [-1.1, 0.3], [0, 0.32], [1.1, 0.3], [1.62, 0.2], [1.68, 0.0], [1.6, -0.22], [1.4, -0.37], [1.0, -0.43], [0.52, -0.41], [0.25, -0.32],
    [0.17, -0.2], [0.09, -0.09], [0, -0.06], [-0.09, -0.09], [-0.17, -0.2], [-0.25, -0.32], [-0.52, -0.41], [-1.0, -0.43], [-1.4, -0.37], [-1.6, -0.22], [-1.68, 0.0]], 360)
    .map((p) => new THREE.Vector2(p.x, p.y));
  const shieldGeo = new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 64 });
  shieldGeo.translate(0, 0, -0.011);
  const uv = shieldGeo.attributes.uv, pp = shieldGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + 1.7) / 3.4, (pp.getY(i) + 0.45) / 0.8);
  g.add(new THREE.Mesh(bendGeometry(shieldGeo, bend), lensMat));
  // plaquettes de nez souples
  [-1, 1].forEach((k) => { const pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 8, 16), soft); pad.position.set(k * 0.15, -0.2, -0.07); pad.rotation.z = k * 0.45; pad.scale.z = 0.7; g.add(pad); });

  const side = new THREE.Group();
  // bloc charnière qui pince le coin de l'écran
  const blk = new THREE.Shape(); blk.moveTo(1.38, 0.24); blk.lineTo(1.74, 0.24); blk.quadraticCurveTo(1.8, 0.24, 1.8, 0.18); blk.lineTo(1.8, -0.08); blk.quadraticCurveTo(1.8, -0.14, 1.74, -0.14); blk.lineTo(1.5, -0.12); blk.quadraticCurveTo(1.38, 0.05, 1.38, 0.24);
  const blkGeo = new THREE.ExtrudeGeometry(blk, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 7, curveSegments: 24 });
  blkGeo.translate(0, 0, 0.01);
  side.add(new THREE.Mesh(bendGeometry(blkGeo, bend), soft));
  // branche : bande épaisse et effilée, ajour rond près de la charnière, fente au bout, zone de grip en losanges
  const arm = new THREE.Group();
  const t = new THREE.Shape();
  t.moveTo(0, 0.2); t.quadraticCurveTo(0.6, 0.2, 1.1, 0.15); t.quadraticCurveTo(1.8, 0.1, 2.25, 0.02); t.quadraticCurveTo(2.36, -0.02, 2.3, -0.1);
  t.quadraticCurveTo(1.8, -0.05, 1.1, -0.0); t.quadraticCurveTo(0.6, -0.08, 0, -0.14); t.lineTo(0, 0.2);
  const hole = new THREE.Path(); hole.absarc(0.38, 0.05, 0.045, 0, Math.PI * 2, true); t.holes.push(hole);
  const slot = new THREE.Path(); slot.moveTo(2.0, 0.03); slot.lineTo(2.18, 0.0); slot.lineTo(2.18, -0.035); slot.lineTo(2.0, -0.01); slot.lineTo(2.0, 0.03); t.holes.push(slot);
  const tGeo = new THREE.ExtrudeGeometry(t, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 7, curveSegments: 48 });
  const tuv = tGeo.attributes.uv; for (let i = 0; i < tuv.count; i++) tuv.setXY(i, tuv.getX(i) * 2.2, tuv.getY(i) * 2.2);
  arm.add(new THREE.Mesh(tGeo, soft));
  const gp = new THREE.Shape(); gp.moveTo(1.15, 0.12); gp.quadraticCurveTo(1.55, 0.095, 1.9, 0.06); gp.lineTo(1.9, -0.02); gp.quadraticCurveTo(1.55, 0.0, 1.15, 0.03); gp.lineTo(1.15, 0.12);
  const gGeo = new THREE.ExtrudeGeometry(gp, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  const guv = gGeo.attributes.uv; for (let i = 0; i < guv.count; i++) guv.setXY(i, guv.getX(i) * 4, guv.getY(i) * 4);
  gGeo.translate(0, 0, 0.062); arm.add(new THREE.Mesh(gGeo, grip));
  arm.rotation.y = Math.PI / 2 - 0.04;
  arm.position.set(1.77, 0.02, bend(1.75, 0.05) - 0.06);
  side.add(arm);
  const left = side.clone(); left.scale.x = -1;
  g.add(side, left);

  g.position.z = 0.9;
  const wrap = new THREE.Group(); wrap.add(g);
  wrap.scale.setScalar(1.08);
  wrap.userData.baseTilt = 0.08;
  wrap.userData.studio = { shadow: 0.35 };
  wrap.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return wrap;
}

/* échantillonne des points à la surface d'un ensemble de pièces */
function samplePieces(pieces, n) {
  const tris = []; let total = 0;
  pieces.forEach((m) => {
    m.updateMatrixWorld(true);
    const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) {
      const a = new THREE.Vector3(p[i], p[i + 1], p[i + 2]), b = new THREE.Vector3(p[i + 3], p[i + 4], p[i + 5]), c = new THREE.Vector3(p[i + 6], p[i + 7], p[i + 8]);
      const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
      if (area > 0) { total += area; tris.push([a, b, c, total]); }
    }
  });
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const r = Math.random() * total;
    let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (tris[mid][3] < r) lo = mid + 1; else hi = mid; }
    const [a, b, c] = tris[lo];
    let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    out[k * 3] = a.x + (b.x - a.x) * u + (c.x - a.x) * v;
    out[k * 3 + 1] = a.y + (b.y - a.y) * u + (c.y - a.y) * v;
    out[k * 3 + 2] = a.z + (b.z - a.z) * u + (c.z - a.z) * v;
  }
  return out;
}
const piece = (geo, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) => { const m = new THREE.Mesh(geo); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };

/* les objets de cinéma, en pièces simples */
const CINEMA = [
  { name: "Caméra 35 mm", build: () => [
    piece(new THREE.BoxGeometry(1.7, 0.95, 0.7), [0, -0.2, 0]),
    piece(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 40), [-0.45, 0.72, 0], [Math.PI / 2, 0, 0]),
    piece(new THREE.CylinderGeometry(0.48, 0.48, 0.14, 40), [0.55, 0.62, 0], [Math.PI / 2, 0, 0]),
    piece(new THREE.CylinderGeometry(0.22, 0.26, 0.55, 32), [1.1, -0.2, 0], [0, 0, Math.PI / 2]),
    piece(new THREE.BoxGeometry(0.12, 0.6, 0.6), [1.45, -0.2, 0]),
    piece(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), [-0.3, -1.1, 0], [0, 0, 0.3]),
    piece(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), [0.3, -1.1, 0], [0, 0, -0.3]),
  ] },
  { name: "Bobine de film", build: () => {
    const disc = new THREE.Shape(); disc.absarc(0, 0, 1.15, 0, Math.PI * 2);
    for (let k = 0; k < 6; k++) { const h = new THREE.Path(); const ang = (k / 6) * Math.PI * 2; h.absarc(Math.cos(ang) * 0.68, Math.sin(ang) * 0.68, 0.24, 0, Math.PI * 2, true); disc.holes.push(h); }
    const hub = new THREE.Path(); hub.absarc(0, 0, 0.12, 0, Math.PI * 2, true); disc.holes.push(hub);
    return [piece(new THREE.ExtrudeGeometry(disc, { depth: 0.06, bevelEnabled: false, curveSegments: 40 }), [0, 0, 0.12]),
      piece(new THREE.ExtrudeGeometry(disc, { depth: 0.06, bevelEnabled: false, curveSegments: 40 }), [0, 0, -0.18]),
      piece(new THREE.CylinderGeometry(0.85, 0.85, 0.24, 60, 1, true), [0, 0, 0], [Math.PI / 2, 0, 0]),
      piece(new THREE.BoxGeometry(1.4, 0.03, 0.24), [1.25, -0.82, 0], [0, 0, -0.35])];
  } },
  { name: "Clap", build: () => [
    piece(new THREE.BoxGeometry(2.4, 1.55, 0.1), [0, -0.25, 0]),
    piece(new THREE.BoxGeometry(2.4, 0.3, 0.1), [0.1, 0.78, 0], [0, 0, 0.22]),
    ...[0, 1, 2, 3].map((k) => piece(new THREE.BoxGeometry(2.1, 0.02, 0.02), [0, -0.05 - k * 0.32, 0.06])),
  ] },
  { name: "Projecteur", build: () => [
    piece(new THREE.CylinderGeometry(0.55, 0.62, 1.1, 40, 1, true), [0, 0.35, 0], [Math.PI / 2 - 0.35, 0, 0]),
    piece(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 40), [0, 0.56, 0.52], [Math.PI / 2 - 0.35, 0, 0]),
    piece(new THREE.BoxGeometry(0.62, 0.5, 0.02), [-0.62, 0.62, 0.56], [-0.35, -0.6, 0]),
    piece(new THREE.BoxGeometry(0.62, 0.5, 0.02), [0.62, 0.62, 0.56], [-0.35, 0.6, 0]),
    piece(new THREE.TorusGeometry(0.72, 0.03, 8, 40, Math.PI), [0, 0.35, 0], [0, Math.PI / 2, -Math.PI / 2]),
    piece(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), [0, -0.75, 0]),
    ...[0, 1, 2].map((k) => piece(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), [Math.cos(k * 2.1) * 0.35, -1.35, Math.sin(k * 2.1) * 0.35], [Math.sin(k * 2.1) * 0.7, 0, -Math.cos(k * 2.1) * 0.7])),
  ] },
  { name: "Fauteuil de réalisateur", build: () => [
    piece(new THREE.BoxGeometry(1.3, 0.04, 0.8), [0, -0.2, 0]),
    piece(new THREE.BoxGeometry(1.3, 0.45, 0.04), [0, 0.65, -0.4]),
    piece(new THREE.BoxGeometry(0.06, 1.0, 0.06), [-0.68, 0.35, -0.4]), piece(new THREE.BoxGeometry(0.06, 1.0, 0.06), [0.68, 0.35, -0.4]),
    piece(new THREE.BoxGeometry(0.06, 0.06, 0.9), [-0.68, 0.18, 0]), piece(new THREE.BoxGeometry(0.06, 0.06, 0.9), [0.68, 0.18, 0]),
    piece(new THREE.BoxGeometry(0.06, 1.3, 0.06), [-0.68, -0.8, 0], [0.6, 0, 0]), piece(new THREE.BoxGeometry(0.06, 1.3, 0.06), [-0.68, -0.8, 0], [-0.6, 0, 0]),
    piece(new THREE.BoxGeometry(0.06, 1.3, 0.06), [0.68, -0.8, 0], [0.6, 0, 0]), piece(new THREE.BoxGeometry(0.06, 1.3, 0.06), [0.68, -0.8, 0], [-0.6, 0, 0]),
  ] },
];

function makeCinemaCloud() {
  const N = 14000, HOLD = 3.2, MOVE = 2.4;
  const shapes = CINEMA.map((c) => samplePieces(c.build(), N));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(shapes[0], 3));
  const pos = geo.attributes.position.array; // on écrit directement dans le tableau affiché
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x344dbb, size: 0.017, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false }));
  // chaque point part avec un léger décalage, de gauche à droite : l'effet de vague
  const delay = new Float32Array(N);
  for (let k = 0; k < N; k++) delay[k] = (shapes[0][k * 3] + 1.6) / 3.2 * 0.55 + Math.random() * 0.15;
  const g = new THREE.Group(); g.add(pts);
  const fig = document.getElementById("planFig");
  let shown = -1;
  g.userData.baseTilt = 0.12;
  g.userData.update = (t) => {
    const cycle = HOLD + MOVE, k = Math.floor(t / cycle), within = t - k * cycle;
    const from = shapes[k % shapes.length], to = shapes[(k + 1) % shapes.length];
    const moving = within > HOLD, raw = moving ? (within - HOLD) / MOVE : 0;
    const idx = moving && raw > 0.5 ? (k + 1) % shapes.length : k % shapes.length;
    if (idx !== shown && fig) { shown = idx; fig.textContent = `Fig. ${String(idx + 1).padStart(2, "0")} — ${CINEMA[idx].name}`; }
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      let e = 0;
      if (moving) { e = Math.min(1, Math.max(0, (raw - delay[i] * 0.6) / 0.4)); e = e * e * (3 - 2 * e); }
      const ax = from[j], ay = from[j + 1], az = from[j + 2];
      let x = ax + (to[j] - ax) * e, y = ay + (to[j + 1] - ay) * e, z = az + (to[j + 2] - az) * e;
      const lift = Math.sin(e * Math.PI);
      if (lift > 0.001) { y += Math.sin(x * 2.2 + t * 5) * 0.55 * lift; z += Math.cos(y * 1.8 + t * 4) * 0.6 * lift; x += Math.sin(z * 2 + t * 3) * 0.15 * lift; }
      y += Math.sin(x * 2.4 + t * 1.6) * 0.025;
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return g;
}

function makeVinyl(videoTex) {
  // vinyle olive translucide à reliefs organiques, pochette intérieure verte, pochette photo
  const g = new THREE.Group();
  const paper = (map) => std({ map: map || null, color: 0xffffff, roughness: 0.62 });
  const edge = std({ color: 0x2a3218, roughness: 0.7 });
  const frontMat = paper(), backMat = paper();
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.3, 0.035), [edge, edge, edge, edge, frontMat, backMat]);
  sleeve.position.set(-0.55, 0, 0); g.add(sleeve);
  // pochette intérieure, percée au centre, qui dépasse un peu
  const innerMat = std({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide });
  const isq = new THREE.Shape(); isq.moveTo(-1.08, -1.08); isq.lineTo(1.08, -1.08); isq.lineTo(1.08, 1.08); isq.lineTo(-1.08, 1.08); isq.lineTo(-1.08, -1.08);
  const ih = new THREE.Path(); ih.absarc(0, 0, 0.4, 0, Math.PI * 2, true); isq.holes.push(ih);
  const innerGeo = new THREE.ExtrudeGeometry(isq, { depth: 0.008, bevelEnabled: false, curveSegments: 48 });
  const iuv = innerGeo.attributes.uv; for (let i = 0; i < iuv.count; i++) iuv.setXY(i, (iuv.getX(i) + 1.08) / 2.16, (iuv.getY(i) + 1.08) / 2.16);
  const innerSl = new THREE.Mesh(innerGeo, innerMat); innerSl.position.set(-0.05, 0.02, -0.004); g.add(innerSl);
  // le disque
  const rec = new THREE.Group(); rec.position.set(0.95, 0, 0); g.add(rec);
  // matière du disque : vinyle olive translucide, volutes de mousse et fumée bordeaux
  const vinylMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.12, bumpScale: 0.8, envMapIntensity: 0.7 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.016, 160), [std({ color: 0x3e4a20, roughness: 0.3 }), vinylMat, vinylMat]);
  disc.rotation.x = Math.PI / 2; rec.add(disc);
  Promise.all([loadImg("assets/brand/vinyle-relief.png"), loadImg("assets/brand/vinyle-couleur.jpg")]).then(([img, col]) => {
    if (img) { const t = new THREE.Texture(img); t.needsUpdate = true; vinylMat.bumpMap = t; }
    if (col) { const c = new THREE.Texture(col); c.colorSpace = THREE.SRGBColorSpace; c.needsUpdate = true; vinylMat.map = c; vinylMat.color.set(0xffffff); }
    vinylMat.needsUpdate = true;
  });
  const labelMat = std({ color: 0x7a8a5a, roughness: 0.8, envMapIntensity: 0.5 });
  [1, -1].forEach((s) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.37, 64), labelMat); l.position.z = s * 0.0095; if (s < 0) l.rotation.y = Math.PI; rec.add(l); });
  sleeveTextures().then(({ front, back, inner, label }) => {
    frontMat.map = front; backMat.map = back; innerMat.map = inner; labelMat.map = label; labelMat.color.set(0xffffff);
    [frontMat, backMat, innerMat, labelMat].forEach((m) => (m.needsUpdate = true));
  });
  g.userData.update = (t, dt) => { rec.rotation.z -= dt * (reduced ? 0 : 3.49); };
  g.userData.baseTilt = 0.14;
  g.scale.setScalar(0.88);
  g.position.x = -0.12;
  return g;
}

function ringTex(labels, color, bg, size = 512, radius = 0.4, font = 26) {
  return canvasTex(size, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    g.fillStyle = color; g.font = `600 ${font}px "Azeret Mono", monospace`; g.textAlign = "center"; g.textBaseline = "middle";
    labels.forEach((l, i) => {
      const a = -Math.PI / 2 + (i / labels.length) * Math.PI * 2;
      g.save(); g.translate(s / 2 + Math.cos(a) * s * radius, s / 2 + Math.sin(a) * s * radius); g.rotate(a + Math.PI / 2); g.fillText(l, 0, 0); g.restore();
    });
  });
}
function ridged(r, h, ridges, depth, mat) {
  // cylindre strié en vrai relief (bagues de mise au point, molettes)
  const geo = new THREE.CylinderGeometry(r, r, h, ridges * 4, 1, false);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z);
    if (rr > r * 0.98) { const a = Math.atan2(z, x); const k = Math.cos(a * ridges) > 0 ? 1 : 1 - depth / r; p.setX(i, x * k); p.setZ(i, z * k); }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function makeCamera(videoTex) {
  // reflex argentique : capot chromé brossé, prisme, gainage grainé, gros objectif strié
  const g = new THREE.Group();
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const chrome = P({ color: 0xf0f0f0, metalness: 1, roughness: 0.2, anisotropy: 0.5, envMapIntensity: 1.35 });
  const chromeShiny = P({ color: 0xf6f6f6, metalness: 1, roughness: 0.06, envMapIntensity: 1.4 });
  const black = P({ color: 0x0b0b0b, metalness: 0.35, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const satin = P({ color: 0x151515, metalness: 0.2, roughness: 0.55 });
  const rubber = P({ color: 0x0b0b0b, roughness: 0.82 });
  const pebble = canvasTex(512, (c, s) => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) { const x = rand(0, s), y = rand(0, s), r = rand(1.6, 4.2);
      const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0.35)");
      c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, r, r * rand(0.7, 1), rand(0, 3), 0, 7); c.fill(); }
  }, 3);
  pebble.colorSpace = THREE.NoColorSpace;
  const lea = P({ color: 0x141414, roughness: 0.7, bumpMap: pebble, bumpScale: 2.4, sheen: 0.4, sheenRoughness: 0.6, sheenColor: 0x333333 });
  const rounded = (w, h, r) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return sh; };
  const W = 3.0, H = 1.5, D = 0.92, B = 0.045;
  const add = (m, x, y, z, parent = g) => { m.position.set(x, y, z); parent.add(m); return m; };
  const cyl = (rt, rb, h, mat, seg = 40) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  // boîtier : plaques chromées en haut et en bas, bande gainée au milieu, arêtes bien arrondies
  const shell = (h, mat) => new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(W - 2 * B, h - 2 * B, 0.1), { depth: D - 2 * B, bevelEnabled: true, bevelThickness: B, bevelSize: B, bevelSegments: 5, curveSegments: 12 }), mat);
  add(shell(0.36, chrome), 0, H / 2 - 0.18, -D / 2 + B);
  add(shell(0.26, chrome), 0, -H / 2 + 0.13, -D / 2 + B);
  add(shell(0.92, satin), 0, -0.06, -D / 2 + B + 0.005).scale.set(0.995, 1, 0.985);
  // gainage grainé (face avant, arrière et flancs)
  const band = (w, h) => new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(w, h, 0.04), { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }), lea);
  add(band(W - 0.08, 0.86), 0, -0.06, D / 2 - 0.004);
  add(band(W - 0.08, 0.86), 0, -0.06, -D / 2 - 0.016);
  [1, -1].forEach((sx) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.86, D - 0.16), lea), sx * (W / 2 + 0.004), -0.06, 0); });
  // filets chromés entre plaques et gainage
  [H / 2 - 0.36, -H / 2 + 0.26].forEach((y) => add(new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.012, D + 0.004), chromeShiny), 0, y, 0));
  // prisme : tronc de pyramide aux pans inclinés, arêtes adoucies
  const pg = new THREE.BoxGeometry(1.14, 0.58, 0.86, 8, 4, 8);
  const pp = pg.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const y = pp.getY(i), k = (y + 0.29) / 0.58;
    pp.setX(i, pp.getX(i) * (1 - 0.34 * k));
    if (pp.getZ(i) > 0) pp.setZ(i, pp.getZ(i) - 0.32 * k);
  }
  pg.computeVertexNormals();
  add(new THREE.Mesh(pg, chrome), 0, H / 2 + 0.28, -0.02);
  // griffe porte-accessoire sur le prisme
  add(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.035, 0.48), chromeShiny), 0, H / 2 + 0.59, -0.15);
  [-1, 1].forEach((sx) => add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.48), chrome), sx * 0.33, H / 2 + 0.625, -0.15));
  add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.3), black), 0, H / 2 + 0.612, -0.15);
  // oculaire à l'arrière
  const eye = add(new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(0.42, 0.3, 0.07), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 }), rubber), 0, H / 2 + 0.2, -0.62);
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.17), P({ color: 0x223040, metalness: 0.2, roughness: 0.05, clearcoat: 1 })), 0, H / 2 + 0.2, -0.645).rotation.y = Math.PI;
  // dessus droit : molette des vitesses graduée, déclencheur fileté, compteur de vues, levier d'armement
  const speed = ridged(0.27, 0.12, 48, 0.012, black); add(speed, 0.95, H / 2 + 0.08, 0.08);
  const sTop = new THREE.Mesh(new THREE.CircleGeometry(0.25, 48), P({ map: ringTex(["B", "1", "2", "4", "8", "15", "30", "60", "125", "250", "500", "1000"], "#f2f2f2", "#0c0c0c", 512, 0.38, 34), roughness: 0.35, clearcoat: 0.6 }));
  sTop.rotation.x = -Math.PI / 2; add(sTop, 0.95, H / 2 + 0.141, 0.08);
  add(cyl(0.075, 0.08, 0.05, chromeShiny), 0.95, H / 2 + 0.165, 0.08);
  add(cyl(0.05, 0.05, 0.06, black), 0.95, H / 2 + 0.21, 0.08);
  add(cyl(0.11, 0.11, 0.02, chrome), 0.56, H / 2 + 0.01, -0.22);
  const cnt = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32), P({ map: canvasTex(128, (c, s) => { c.fillStyle = "#050505"; c.fillRect(0, 0, s, s); c.fillStyle = "#f4f4f4"; c.font = '700 54px "TeX Gyre Heros", Arial'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("12", s / 2, s / 2 + 3); }), clearcoat: 1, roughness: 0.1 }));
  cnt.rotation.x = -Math.PI / 2; add(cnt, 0.56, H / 2 + 0.022, -0.22);
  const lever = new THREE.Shape(); lever.moveTo(0, -0.05); lever.lineTo(0.55, -0.035); lever.quadraticCurveTo(0.63, 0, 0.55, 0.035); lever.lineTo(0, 0.05); lever.lineTo(0, -0.05);
  const lv = new THREE.Mesh(new THREE.ExtrudeGeometry(lever, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }), black);
  lv.rotation.set(-Math.PI / 2, 0, 0.55); add(lv, 1.05, H / 2 + 0.17, -0.2);
  add(cyl(0.06, 0.06, 0.12, chrome), 1.05, H / 2 + 0.1, -0.2);
  // dessus gauche : manivelle de rembobinage repliée et molette ISO
  add(ridged(0.21, 0.16, 36, 0.012, black), -1.0, H / 2 + 0.1, 0.0);
  add(cyl(0.17, 0.17, 0.03, chromeShiny, 48), -1.0, H / 2 + 0.195, 0);
  const crank = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.06), black), -0.9, H / 2 + 0.225, 0.02);
  crank.rotation.y = 0.4;
  add(cyl(0.025, 0.025, 0.08, chrome, 16), -0.78, H / 2 + 0.26, 0.07);
  add(cyl(0.14, 0.14, 0.08, chrome, 48), -0.55, H / 2 + 0.05, 0.1);
  // vis du capot
  [[-1.3, 0.3], [1.3, 0.3], [-1.3, -0.3], [1.3, -0.3]].forEach(([x, z]) => add(cyl(0.022, 0.022, 0.01, chromeShiny, 16), x, H / 2 + 0.003, z));
  // façade : molette striée, retardateur, bouton de déverrouillage, voyant
  const knob = ridged(0.2, 0.12, 30, 0.012, black); knob.rotation.x = Math.PI / 2; add(knob, 1.12, 0.45, D / 2 + 0.07);
  add(cyl(0.15, 0.15, 0.02, satin, 30), 1.12, 0.45, D / 2 + 0.135).rotation.x = Math.PI / 2;
  const timer = add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.05), black), -0.78, -0.12, D / 2 + 0.04); timer.rotation.z = -0.25;
  add(cyl(0.05, 0.05, 0.05, chrome, 24), -0.74, 0.08, D / 2 + 0.04).rotation.x = Math.PI / 2;
  add(cyl(0.035, 0.035, 0.03, P({ color: 0xc81e1e, roughness: 0.1, clearcoat: 1, emissive: 0x2a0000 }), 20), 0.82, 0.3, D / 2 + 0.03).rotation.x = Math.PI / 2;
  add(cyl(0.06, 0.06, 0.05, chromeShiny, 24), -0.6, -0.5, D / 2 + 0.03).rotation.x = Math.PI / 2;
  // œillets et anneaux de courroie
  [1, -1].forEach((sx) => {
    add(cyl(0.05, 0.05, 0.1, chrome, 16), sx * (W / 2 + 0.06), 0.42, 0.1).rotation.z = Math.PI / 2;
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 12, 40), chromeShiny), sx * (W / 2 + 0.13), 0.33, 0.1);
    ring.rotation.y = Math.PI / 2;
  });
  // objectif : bride chromée, baïonnette, bague des ouvertures, mise au point striée, bague gravée, lentilles
  const L = new THREE.Group(); L.position.set(0.05, -0.12, D / 2); g.add(L);
  const seg = (m, z) => { m.rotation.x = Math.PI / 2; m.position.z = z; L.add(m); return m; };
  seg(cyl(0.8, 0.8, 0.03, chrome, 72), 0.015);
  seg(cyl(0.7, 0.72, 0.1, chromeShiny, 72), 0.07);
  seg(ridged(0.64, 0.14, 40, 0.012, black), 0.19);
  const apt = seg(new THREE.Mesh(new THREE.CylinderGeometry(0.645, 0.645, 0.06, 72, 1, true), P({ map: ringTex(["16", "·", "11", "·", "8", "·", "5.6", "·", "4", "·", "2.8", "·", "1.8", "·"], "#f2f2f2", "#0c0c0c", 512, 0.42, 30), roughness: 0.4 })), 0.17);
  seg(cyl(0.66, 0.66, 0.04, chrome, 72), 0.28);
  seg(ridged(0.75, 0.42, 72, 0.035, rubber), 0.51);
  seg(cyl(0.7, 0.72, 0.08, black, 72), 0.76);
  const face = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.71, 96), P({ map: ringTex(["1:1.8", "·", "f=50mm", "·", "PARIS", "·", "MC", "·", "AUTO-S", "·"], "#f0f0f0", "#0b0b0b", 1024, 0.42, 30), roughness: 0.45, clearcoat: 0.4 }));
  face.position.z = 0.801; L.add(face);
  seg(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 72, 1, true), chromeShiny), 0.79);
  const tubeIn = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.36, 0.42, 64, 1, true), P({ color: 0x030303, roughness: 0.95, side: THREE.BackSide }));
  seg(tubeIn, 0.58);
  // baffles concentriques au fond du fût
  const baff = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.38, 64), P({ map: canvasTex(256, (c, s) => { c.fillStyle = "#050505"; c.fillRect(0, 0, s, s); c.strokeStyle = "#1c1c1c"; for (let r = 40; r < 128; r += 9) { c.lineWidth = 2; c.beginPath(); c.arc(s / 2, s / 2, r, 0, 7); c.stroke(); } }), roughness: 0.6 }));
  baff.position.z = 0.38; L.add(baff);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 16, 0, Math.PI * 2, 0, Math.asin(0.3 / 0.6)), P({ color: 0x0a0a12, roughness: 0.02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [200, 600], envMapIntensity: 2.4 }));
  inner.rotation.x = Math.PI / 2; inner.position.z = 0.44 - Math.cos(Math.asin(0.3 / 0.6)) * 0.6; L.add(inner);
  const glassGeo = new THREE.SphereGeometry(1.1, 64, 20, 0, Math.PI * 2, 0, Math.asin(0.5 / 1.1));
  const glass = new THREE.Mesh(glassGeo, P({ color: 0x5a6072, map: videoTex, roughness: 0.02, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.9, iridescenceIOR: 1.5, iridescenceThicknessRange: [250, 520], envMapIntensity: 2.6 }));
  glass.rotation.x = Math.PI / 2; glass.position.z = 0.79 - Math.cos(Math.asin(0.5 / 1.1)) * 1.1; L.add(glass);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // l'axe de rotation passe au milieu de l'appareil
  g.position.set(0, -0.12, -0.35);
  const wrap = new THREE.Group(); wrap.add(g);
  wrap.scale.setScalar(0.94);
  wrap.userData.baseTilt = 0.02;
  wrap.userData.sway = { base: -0.62, amp: 0.78, speed: 0.3 };
  wrap.userData.studio = { warm: true, shadow: 0.6 };
  return wrap;
}

function makeCamcorder(videoTex) {
  // caméscope des années 2000 : coque argent, objectif zoom à l'avant, écran LCD déplié où passe le showreel,
  // dragonne rembourrée à droite, viseur à l'arrière
  const g = new THREE.Group();
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  // peinture métallisée : paillettes fines dans la rugosité
  const flake = canvasTex(256, (c, s) => { const im = c.createImageData(s, s); for (let i = 0; i < im.data.length; i += 4) { const v = 120 + Math.random() * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, 4);
  flake.colorSpace = THREE.NoColorSpace;
  const silver = P({ color: 0xc6c8cc, metalness: 0.8, roughness: 0.38, roughnessMap: flake, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.3 });
  const graphite = P({ color: 0x3a3d42, metalness: 0.5, roughness: 0.4, clearcoat: 0.4 });
  const black = P({ color: 0x0c0c0d, roughness: 0.45, clearcoat: 0.3 });
  const rubber = P({ color: 0x101010, roughness: 0.85 });
  const rounded = (w, h, r) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return sh; };
  // bloc arrondi : largeur x, hauteur y, longueur z (vers l'avant)
  const block = (w, h, l, r, b, mat) => { const geo = new THREE.ExtrudeGeometry(rounded(l - 2 * b, h - 2 * b, r), { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 10, curveSegments: 24 }); geo.translate(0, 0, -(w - 2 * b) / 2); geo.rotateY(Math.PI / 2); return new THREE.Mesh(geo, mat); };
  const add = (m, x, y, z, parent = g) => { m.position.set(x, y, z); parent.add(m); return m; };
  const cyl = (rt, rb, h, mat, seg = 48, open = false) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat); m.rotation.x = Math.PI / 2; return m; };

  const W = 1.0, H = 1.15, L = 2.5;
  add(block(W, H, L, 0.22, 0.09, silver), 0, 0, 0);                         // coque
  add(block(W * 1.01, H * 0.34, L * 0.94, 0.08, 0.05, graphite), 0, -H * 0.36, -0.04);   // bas graphite (batterie, logement cassette)
  add(block(0.55, 0.28, 0.7, 0.1, 0.05, silver), 0.12, H / 2 + 0.06, -0.62); // bossage du dessus

  // objectif zoom : fût, bague striée, pare-soleil, verre traité
  const lz = L / 2;
  add(cyl(0.44, 0.46, 0.28, silver, 64), 0, 0.12, lz + 0.1);
  add(ridged(0.47, 0.18, 60, 0.02, rubber), 0, 0.12, lz + 0.31).rotation.x = Math.PI / 2;
  add(cyl(0.46, 0.44, 0.12, black, 64), 0, 0.12, lz + 0.46);
  const face = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 96), P({ name: "Gravure", map: ringTex(["OPTICAL 40×", "·", "1:1.8", "·", "f=2.5–100mm", "·", "Ø37", "·"], "#e8e8e8", "#0c0c0d", 1024, 0.42, 28), roughness: 0.45 }));
  add(face, 0, 0.12, lz + 0.521);
  add(cyl(0.3, 0.3, 0.12, P({ color: 0x030303, roughness: 0.9, side: THREE.BackSide }), 48, true), 0, 0.12, lz + 0.46);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 16, 0, Math.PI * 2, 0, Math.asin(0.3 / 0.6)), P({ name: "Objectif", color: 0x0a0a14, roughness: 0.02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [200, 620], envMapIntensity: 2.6 }));
  glass.rotation.x = Math.PI / 2; add(glass, 0, 0.12, lz + 0.47 - Math.cos(Math.asin(0.3 / 0.6)) * 0.6);
  // micro stéréo : grille perforée sur le dessus, à l'avant
  const grille = canvasTex(256, (c, sz) => { c.fillStyle = "#2a2c30"; c.fillRect(0, 0, sz, sz); c.fillStyle = "#050506"; for (let y = 8; y < sz; y += 14) for (let x = 8 + (y / 14 % 2) * 7; x < sz; x += 14) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
  add(block(0.5, 0.06, 0.4, 0.06, 0.02, P({ map: grille, roughness: 0.6, metalness: 0.4 })), 0, H / 2 + 0.01, lz - 0.32);
  // viseur à l'arrière, oculaire en caoutchouc
  const vf = new THREE.Group(); add(vf, 0.12, H / 2 - 0.02, -lz + 0.05);
  add(cyl(0.13, 0.13, 0.5, graphite, 40), 0, 0, -0.15, vf);
  add(cyl(0.17, 0.13, 0.14, rubber, 40), 0, 0, -0.45, vf);
  // déclencheur REC rouge et levier de zoom
  add(cyl(0.07, 0.07, 0.05, P({ color: 0xb01010, roughness: 0.3, clearcoat: 1, emissive: 0x300000 }), 32), 0.32, 0.05, -lz - 0.02);
  const zoom = add(block(0.12, 0.05, 0.3, 0.02, 0.015, graphite), 0.2, H / 2 + 0.2, -0.75);
  zoom.rotation.y = 0.1;
  // dragonne rembourrée sur le flanc droit
  const strap = new THREE.CatmullRomCurve3([[0.5, 0.28, -0.95], [0.66, 0.2, -0.5], [0.7, 0.12, 0.0], [0.64, 0.04, 0.55], [0.5, -0.05, 0.9]].map((v) => new THREE.Vector3(...v)));
  const st = new THREE.Mesh(new THREE.TubeGeometry(strap, 64, 0.1, 16, false), P({ color: 0x141414, roughness: 0.9, sheen: 0.6, sheenColor: 0x444444 }));
  st.scale.x = 0.55; g.add(st);
  // écran LCD déplié sur le flanc gauche : charnière à l'avant, écran tourné vers l'extérieur
  const lcd = new THREE.Group(); add(lcd, -W / 2 - 0.02, 0.12, 0.45);
  const panel = add(block(0.07, 0.72, 1.05, 0.06, 0.025, silver), 0, 0, -0.55, lcd);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.6), new THREE.MeshBasicMaterial({ map: videoTex, toneMapped: false, name: "Ecran" }));
  scr.rotation.y = -Math.PI / 2; add(scr, -0.04, 0, -0.55, lcd);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.68), P({ color: 0x111113, roughness: 0.3 })); bezel.rotation.y = -Math.PI / 2; add(bezel, -0.038, 0, -0.55, lcd);
  add(cyl(0.05, 0.05, 0.75, graphite, 24), 0, 0, 0, lcd).rotation.set(0, 0, 0);
  lcd.rotation.y = 1.3;                                     // déplié vers l'extérieur, l'écran tourné vers l'avant
  // inscriptions sur le flanc gauche (sous l'écran)
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.16), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(512, (c, sz) => { c.font = "bold 44px sans-serif"; c.fillStyle = "#e9e9e9"; c.textBaseline = "middle"; c.fillText("DIGITAL VIDEO · 40× ZOOM", 6, sz / 2); }) }));
  label.scale.y = 0.16 / 1.1 * 3.5; label.rotation.y = -Math.PI / 2; add(label, -W / 2 - 0.006, -H * 0.36, -0.2);
  // détails : bloc batterie à l'arrière, joints de coque, molette de mode, fenêtre infrarouge, rangée de touches
  add(block(W * 0.86, H * 0.55, 0.22, 0.05, 0.03, graphite), 0, -0.2, -lz - 0.08);
  const seam = P({ color: 0x1a1b1d, roughness: 0.6 });
  [[-0.55], [0.38]].forEach(([z]) => [-1, 1].forEach((k) => add(new THREE.Mesh(new THREE.BoxGeometry(0.01, H * 0.6, 0.012), seam), k * (W / 2 + 0.002), 0.08, z)));
  const dial = add(ridged(0.14, 0.08, 36, 0.012, graphite), 0.32, H / 2 + 0.04, -lz + 0.45);
  add(cyl(0.1, 0.1, 0.02, P({ map: ringTex(["AUTO", "·", "M", "·", "P", "·", "SCN", "·"], "#e8e8e8", "#2a2c30", 256, 0.38, 22), roughness: 0.4 }), 32), 0.32, H / 2 + 0.085, -lz + 0.45).rotation.x = 0;
  const ir = new THREE.Mesh(new THREE.CircleGeometry(0.07, 32), P({ color: 0x080808, roughness: 0.05, clearcoat: 1 }));
  add(ir, 0.3, -0.3, lz + 0.001);
  add(new THREE.Mesh(new THREE.CircleGeometry(0.025, 20), P({ color: 0x700000, emissive: 0x500000, roughness: 0.2 })), -0.3, -0.3, lz + 0.002);
  [0, 1, 2, 3].forEach((i) => add(cyl(0.035, 0.035, 0.03, graphite, 20), -W / 2 - 0.012, -0.3, -0.75 + i * 0.13).rotation.set(0, 0, Math.PI / 2));
  // objectif : éléments internes traités (reflets colorés en profondeur), fût intérieur strié
  [[0.24, 0.16], [0.16, 0.04]].forEach(([r, d]) => {
    const el = new THREE.Mesh(new THREE.SphereGeometry(r * 2, 40, 12, 0, Math.PI * 2, 0, Math.asin(0.5)), P({ color: 0x05050a, roughness: 0.02, clearcoat: 1, iridescence: 1, iridescenceIOR: 2, iridescenceThicknessRange: [150, 700], envMapIntensity: 3 }));
    el.rotation.x = Math.PI / 2; add(el, 0, 0.12, lz + d);
  });
  add(ridged(0.31, 0.1, 48, 0.01, P({ color: 0x050505, roughness: 0.9 })), 0, 0.12, lz + 0.4).rotation.x = Math.PI / 2;
  // oculaire strié et inscriptions du dessus
  add(ridged(0.18, 0.1, 40, 0.012, rubber), 0.12, H / 2 - 0.02, -lz - 0.38).rotation.x = Math.PI / 2;
  const topTxt = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.12), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, (c, sz) => { c.font = "bold 46px sans-serif"; c.fillStyle = "#2a2c30"; c.textBaseline = "middle"; c.fillText("W  ZOOM  T", 4, sz / 2); }) }));
  topTxt.scale.y = 0.24 / 0.12 * 0.5; topTxt.rotation.set(-Math.PI / 2, 0, Math.PI / 2); add(topTxt, 0.05, H / 2 + 0.115, -0.75);
  // cadre et vitre de l'écran
  const glassScr = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.6), P({ color: 0x000000, transparent: true, opacity: 0.12, roughness: 0.02, clearcoat: 1, envMapIntensity: 2 }));
  glassScr.rotation.y = -Math.PI / 2; add(glassScr, -0.042, 0, -0.55, lcd);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.rotation.y = Math.PI / 2;               // présenté de profil : l'objectif vers la droite
  g.position.set(0, -0.05, 0);
  const wrap = new THREE.Group(); wrap.add(g);
  wrap.scale.setScalar(1.05);
  wrap.userData.baseTilt = 0.12;
  wrap.userData.sway = { base: -0.55, amp: 0.7, speed: 0.3 };
  wrap.userData.studio = { shadow: 0.6 };
  return wrap;
}

// environnement « studio photo » : plafond diffusant, strips latéraux, sol sombre
function studioEnvironment(renderer) {
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x030303);
  const box = (w, h, d, x, y, z, k, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 0.96) })); m.position.set(x, y, z); m.rotation.x = rx; sc.add(m); };
  const room = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.16, 0.155), side: THREE.BackSide }));
  room.position.y = 2; sc.add(room);       // murs gris sombre : le chrome reste lisible
  box(4, 0.1, 2.2, -0.6, 4.5, 0.2, 6);     // grande boîte à lumière au-dessus
  box(0.1, 3.6, 1.6, -4.6, 0.8, 2.6, 5);   // strip à gauche
  box(0.1, 3.0, 0.8, 4.6, 0.6, -1.8, 2.6); // contre-jour à droite
  box(4.2, 2.2, 0.1, -1.6, 1.0, 5.2, 2.4); // grand réflecteur de face, à gauche
  box(1.2, 2.6, 0.1, 2.6, 0.6, 5.0, 1.4);  // petit réflecteur de face, à droite
  box(14, 0.1, 14, 0, -3.2, 0, 0.04);      // sol
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(sc, 0.015).texture; pm.dispose();
  return tex;
}

/* ---------- scène ---------- */
function start() {
  if (!stage || !video || !holder) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    if (!renderer.getContext()) throw new Error("no webgl");
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  holder.appendChild(renderer.domElement);
  stage.classList.add("is-3d");

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  let studioEnv = null;
  scene.environment = roomEnv;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(4, 1, -4); scene.add(rim);
  // univers « salle obscure » : un projecteur tombe du plafond et pose une ombre au sol
  const spot = new THREE.SpotLight(0xfff1dc, 140, 20, 0.42, 0.85, 2);
  spot.position.set(0.5, 7, 2.2); spot.target.position.set(0, -0.6, 0);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.02; spot.shadow.radius = 6;
  scene.add(spot, spot.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.6 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.22; floor.receiveShadow = true; scene.add(floor);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, (c, sz) => {
    const gr = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
    gr.addColorStop(0, "rgba(255,236,205,0.22)"); gr.addColorStop(0.5, "rgba(255,236,205,0.07)"); gr.addColorStop(1, "rgba(255,236,205,0)");
    c.fillStyle = gr; c.fillRect(0, 0, sz, sz);
  }) }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -1.215; pool.renderOrder = -1; scene.add(pool);
  // mise en scène « photo produit » : environnement de studio, projecteur, ombre douce au sol
  function setStudio(cfg) {
    const on = !!cfg;
    if (on && !studioEnv) studioEnv = studioEnvironment(renderer);
    scene.environment = on ? studioEnv : roomEnv;
    spot.visible = floor.visible = on; pool.visible = on && !!cfg.pool;
    if (on) {
      spot.color.set(cfg.warm ? 0xfff1dc : 0xffffff);
      spot.intensity = cfg.warm ? 140 : 110;
      floor.material.opacity = cfg.shadow || 0.45;
    }
    hemi.intensity = on ? (cfg.warm ? 0.08 : 0.25) : 0.6; key.intensity = on ? (cfg.warm ? 0.35 : 0.7) : 1.6; rim.intensity = on ? 1.4 : 0.8;
    renderer.shadowMap.enabled = on;
    renderer.toneMapping = on ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
  }
  // le sol se place juste sous l'objet
  const box3 = new THREE.Box3();
  function placeFloor() {
    if (!current || !floor.visible) return;
    pivot.updateMatrixWorld(true);
    box3.setFromObject(current);
    floor.position.y = pool.position.y = box3.min.y - 0.12;
    pool.position.y += 0.005;
  }

  const camera = new THREE.PerspectiveCamera(28, 1.6, 0.1, 50);
  camera.position.set(0, 0, 8.2);

  const videoTex = new THREE.VideoTexture(video);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  videoTex.minFilter = THREE.LinearFilter;

  // univers dont l'objet est une série de photos tournantes (rendu Blender) : angles a0 → a1, en radians
const PHOTOS = {
  // photos-0…7 : 8 angles par planche (4 × 2) ; mouvements : flux optique entre deux angles voisins
  // (x, y en rouge/vert, ±range px, planche de 10 × 6), calculé hors ligne. Peu de fichiers : plus simple à envoyer sur GitHub.
  nuit: { sheet: (k) => `assets/brand/appareil/photos-${k}.webp`, per: 8, cols: 4, flows: "assets/brand/appareil/mouvements.webp", fw: 500, fh: 200, fcols: 10, n: 61, a0: -1.55, a1: 0.29615, w: 1000, h: 800, range: 40,
    // canal bleu des mouvements : masque du verre de l'objectif ; lens : centre (x, y depuis le haut) et rayon du verre, par angle
    lens: [[0.317,0.5025,0.029],[0.317,0.5025,0.029],[0.317,0.5025,0.029],[0.317,0.5025,0.029],[0.319,0.5044,0.0445],[0.3205,0.5069,0.0545],[0.3225,0.5088,0.063],[0.3255,0.51,0.069],[0.3275,0.5119,0.0745],[0.3295,0.5138,0.079],[0.332,0.515,0.083],[0.3345,0.5169,0.0855],[0.3375,0.5181,0.0865],[0.3405,0.52,0.088],[0.343,0.5206,0.0885],[0.346,0.5231,0.0885],[0.3485,0.5238,0.089],[0.3515,0.5256,0.0895],[0.355,0.5269,0.0895],[0.3585,0.5288,0.089],[0.362,0.53,0.09],[0.3655,0.5319,0.0895],[0.369,0.5325,0.09],[0.3735,0.5344,0.0905],[0.377,0.5356,0.0905],[0.381,0.5362,0.09],[0.3855,0.5381,0.0905],[0.39,0.5394,0.0905],[0.3945,0.5406,0.0905],[0.399,0.5412,0.091],[0.4035,0.5425,0.09],[0.4085,0.5438,0.091],[0.4135,0.5444,0.0905],[0.418,0.545,0.091],[0.4225,0.5462,0.091],[0.4275,0.5462,0.091],[0.4325,0.5475,0.091],[0.438,0.5488,0.091],[0.443,0.5488,0.091],[0.4475,0.5488,0.091],[0.453,0.55,0.091],[0.4585,0.55,0.091],[0.464,0.5512,0.091],[0.469,0.5512,0.092],[0.4745,0.5519,0.0925],[0.4795,0.5519,0.0935],[0.486,0.5525,0.094],[0.4905,0.5525,0.0945],[0.4965,0.5525,0.0945],[0.502,0.5525,0.095],[0.507,0.5519,0.095],[0.5125,0.5519,0.0945],[0.518,0.5519,0.095],[0.5235,0.5519,0.0945],[0.529,0.5519,0.094],[0.534,0.5512,0.093],[0.54,0.5506,0.093],[0.545,0.55,0.092],[0.5505,0.5494,0.0915],[0.555,0.5494,0.0905],[0.5605,0.5488,0.09]] },
};
const MAKERS = { studio: () => makeSafetyGlasses(videoTex), plan: makeCinemaCloud, cyber: () => makeVinyl(videoTex), nuit: () => makeCamera(videoTex) };
  const cache = {};
  // lunettes et caméscope : modèles Blender détaillés (occlusion ambiante cuite, livrée en image à part) qui remplacent
  // l'objet dessiné dès qu'ils sont chargés. Les matières « vivantes » (verre où se reflète le showreel, écran, objectif,
  // gravure) restent celles du site ; le grip garde son relief en losanges.
  const MODELS = { studio: ["assets/brand/lunettes.json", "assets/brand/lunettes-ao.webp"] };
  const LIVE = new Set(["Verre", "Ecran", "Objectif"]), OWN = new Set(["Gravure"]);   // OWN : la pièce du site est gardée telle quelle
  function upgrade(id, wrap) {
    const M = MODELS[id];
    if (!M) return;
    // le modèle est un GLB encodé en base64 dans un .json : l'aperçu ne sert pas les .glb
    Promise.all([fetch(M[0]).then((r) => r.json()), new THREE.TextureLoader().loadAsync(M[1])]).then(([d, ao]) => {
      const bin = Uint8Array.from(atob(d.glb), (c) => c.charCodeAt(0));
      new THREE.GLTFLoader().parse(bin.buffer, "", (gltf) => {
        const g = wrap.children[0], keep = {};
        const own = [];
        g.traverse((o) => { if (o.isMesh && o.material.name) { keep[o.material.name] = o.material; if (OWN.has(o.material.name)) own.push(o); } });
        ao.flipY = false; ao.channel = 1; ao.colorSpace = THREE.NoColorSpace;
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          if (OWN.has(o.material.name)) { o.visible = false; return; }
          const live = keep[o.material.name];
          if (live && LIVE.has(o.material.name)) o.material = live;
          else {
            o.material.aoMap = ao; o.material.aoMapIntensity = 1;
            if (live && live.bumpMap) { o.material.bumpMap = live.bumpMap; o.material.bumpScale = live.bumpScale; }
          }
          o.castShadow = o.receiveShadow = true;
        });
        g.clear(); g.add(gltf.scene, ...own);
        if (current === wrap) { anchorPts = sampleObject(wrap); placeFloor(); }
      }, () => {});
    }).catch(() => {});   // shortcut: sans ces fichiers, on garde l'objet dessiné
  }
  const pivot = new THREE.Group(); scene.add(pivot);
  let current = null, currentId = null;

  // un vrai modèle 3D (.glb) peut remplacer l'objet dessiné, univers par univers
  let customModels = {};
  fetch("content/site.json", { cache: "no-cache" }).then((r) => r.json()).then((site) => {
    customModels = site.models || {};
    if (customModels[currentId]) show(currentId);
  }).catch(() => {});
  const glbCache = {};
  function loadGlb(url) {
    if (!glbCache[url]) glbCache[url] = new Promise((res) => new THREE.GLTFLoader().load(url, (gltf) => {
      const obj = gltf.scene;
      const box = new THREE.Box3().setFromObject(obj), size = new THREE.Vector3(), center = new THREE.Vector3();
      box.getSize(size); box.getCenter(center);
      obj.position.sub(center);
      const wrap = new THREE.Group(); wrap.add(obj);
      wrap.scale.setScalar(3.1 / Math.max(size.x, size.y, size.z));
      wrap.userData.baseTilt = 0.15;
      wrap.userData.studio = { shadow: 0.45 };
      wrap.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      res(wrap);
    }, undefined, () => res(null)));
    return glbCache[url];
  }
  function show(id) {
    id = MAKERS[id] ? id : "studio";
    if (current) pivot.remove(current);
    if (!cache[id]) { cache[id] = MAKERS[id](); if (!customModels[id]) upgrade(id, cache[id]); }
    current = cache[id];
    currentId = id;
    pivot.add(current);
    const url = customModels[id];
    if (url) loadGlb(url.replace(/^\/+/, "")).then((m) => { if (m && currentId === id) { pivot.remove(current); current = m; pivot.add(m); anchorPts = sampleObject(m); setStudio(m.userData.studio); placeFloor(); } });
    renderer.toneMappingExposure = id === "plan" ? 1 : 1.05;
    setStudio(current.userData.studio);
    placeCamera();
    placeFloor();
    anchorPts = sampleObject(current);
    photoSet(id);
  }

  // photos de l'objet rendues dans Blender (une par angle) ; le modèle 3D reste, invisible, pour le survol et les lignes.
  // Entre deux angles voisins, le flux optique déplace les pixels : la rotation est continue, sans fondu ni saccade.
  const RAW = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };
  const photoSets = {};
  function photoSet(id) {
    const P = PHOTOS[id];
    if (!P || customModels[id] || photoSets[id]) return;
    const s = photoSets[id] = { ...P, sheets: [], sb: {}, tex: {}, ft: {}, flows: [], ready: false, shown: -1, dir: 1 };
    const get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.blob(); });
    // shortcut: si un fichier manque, on garde le modèle 3D temps réel
    Promise.all([
      ...Array.from({ length: Math.ceil(P.n / P.per) }, (_, k) => get(P.sheet(k)).then((b) => { s.sheets[k] = b; })),
      get(P.flows).then((b) => Promise.all(Array.from({ length: P.n - 1 }, (_, i) =>
        createImageBitmap(b, (i % P.fcols) * P.fw, Math.floor(i / P.fcols) * P.fh, P.fw, P.fh, RAW).then((x) => { s.flows[i] = x; })))),
    ]).then(() => { s.ready = true; }, () => {});
  }
  // Chaque angle devient une texture déjà envoyée à la carte graphique avant d'être affiché :
  // les planches sont décodées une seule fois, puis découpées (rapide), et rien n'est décodé ni envoyé
  // au moment où l'angle change (c'était la cause des saccades).
  const DECODE = { premultiplyAlpha: "none", colorSpaceConversion: "none" };
  function sheet(s, k) {
    if (!s.sb[k]) s.sb[k] = createImageBitmap(s.sheets[k], DECODE).then((x) => (s.sb[k] = x));
    return s.sb[k] instanceof ImageBitmap ? s.sb[k] : null;
  }
  function frame(s, i) {
    if (s.tex[i]) return s.tex[i] instanceof THREE.Texture ? s.tex[i] : null;
    const sb = sheet(s, Math.floor(i / s.per));
    if (!sb) return null;
    const j = i % s.per;
    s.tex[i] = createImageBitmap(sb, (j % s.cols) * s.w, Math.floor(j / s.cols) * s.h, s.w, s.h, RAW).then((x) => {
      if (!(s.tex[i] instanceof Promise)) return x.close();
      const t = rawTex(); t.image = x; t.needsUpdate = true; renderer.initTexture(t); s.tex[i] = t;
    }, () => { delete s.tex[i]; });
    return null;
  }
  function flowTex(s, i) {
    if (!s.ft[i]) { const t = rawTex(); t.image = s.flows[i]; t.needsUpdate = true; renderer.initTexture(t); s.ft[i] = t; }
    return s.ft[i];
  }
  const rawTex = () => { const t = new THREE.Texture(); t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t; };
  const photoMat = new THREE.ShaderMaterial({
    uniforms: { A: { value: rawTex() }, B: { value: rawTex() }, F: { value: rawTex() }, t: { value: 0 }, R: { value: new THREE.Vector2() }, V: { value: null }, L: { value: new THREE.Vector3() } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D A, B, F, V; uniform float t; uniform vec2 R; uniform vec3 L; varying vec2 vUv;
      vec2 fl(float x0) { return (texture2D(F, vec2(x0 + vUv.x * 0.5, vUv.y)).rg - 0.5) * R; }
      float mk(float x0, vec2 uv) { return texture2D(F, vec2(x0 + clamp(uv.x, 0.003, 0.997) * 0.5, uv.y)).b; }
      vec4 pm(vec4 c) { return vec4(c.rgb * c.a, c.a); }
      void main() {
        // A avance jusqu'à l'angle t, B recule jusqu'à l'angle t, puis mélange pondéré (alpha prémultiplié)
        vec2 ua = vUv - t * fl(0.0), ub = vUv - (1.0 - t) * fl(0.5);
        vec4 c = mix(pm(texture2D(A, ua)), pm(texture2D(B, ub)), t);
        // reflet du showreel dans le verre : image retournée et bombée comme sur une lentille, seulement là où est le verre
        float m = smoothstep(0.3, 0.7, mix(mk(0.0, ua), mk(0.5, ub), t));
        vec2 p = (vUv - L.xy) / vec2(L.z, L.z * 1.25);
        vec2 q = p * (1.0 + 0.35 * dot(p, p));
        vec3 v = texture2D(V, 0.5 + vec2(-q.x * 0.28, q.y * 0.5)).rgb;
        c.rgb += v * m * 0.6 * c.a;
        gl_FragColor = c;
      }`,
    blending: THREE.NoBlending, depthTest: false, depthWrite: false,
  });
  const photoQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), photoMat);
  const photoScene = new THREE.Scene(); photoScene.add(photoQuad);
  const photoCam = new THREE.OrthographicCamera(0, 1, 0, -1, 0.1, 10); photoCam.position.z = 1;
  // caméra identique à celle du rendu Blender : sert à recaler les photos sur la scène
  const refCam = new THREE.PerspectiveCamera(30, 1.25, 0.1, 50);
  refCam.position.set(0, 1.75, 7.8); refCam.lookAt(0, -0.25, 0); refCam.updateMatrixWorld();
  const pv = new THREE.Vector3();
  const proj = (cam, x, y, z, w, h) => { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * w, (1 - pv.y) / 2 * h]; };
  function drawPhoto(s) {
    const c = renderer.domElement, W = c.width, H = c.height, p = pivot.position, u = photoMat.uniforms;
    const f = Math.min(s.n - 1, Math.max(0, (pivot.rotation.y - s.a0) / (s.a1 - s.a0) * (s.n - 1)));
    const i = Math.min(s.n - 2, Math.floor(f));
    // garde 5 angles de chaque côté prêts ; libère le reste (et les planches lointaines)
    for (const k in s.tex) if (Math.abs(k - i) > 5) { const t = s.tex[k]; if (t instanceof THREE.Texture) { t.image.close(); t.dispose(); } delete s.tex[k]; }
    for (const k in s.ft) if (Math.abs(k - i) > 5) { s.ft[k].dispose(); delete s.ft[k]; }
    for (const k in s.sb) if (Math.abs(k * s.per + s.per / 2 - i) > s.per * 1.5) { if (s.sb[k] instanceof ImageBitmap) s.sb[k].close(); delete s.sb[k]; }
    for (let d = 0; d <= 5; d++) [i + d, i - d].forEach((k) => k >= 0 && k < s.n && frame(s, k));
    const a = frame(s, i), b = frame(s, i + 1);
    if (a && b && s.shown !== i) { u.A.value = a; u.B.value = b; u.F.value = flowTex(s, i); s.shown = i; }
    if (s.shown < 0) return;
    u.t.value = Math.min(1, Math.max(0, f - s.shown));
    if (s.lens) { const a = s.lens[s.shown], b = s.lens[s.shown + 1], k = u.t.value; u.L.value.set(a[0] + (b[0] - a[0]) * k, 1 - (a[1] + (b[1] - a[1]) * k), a[2] + (b[2] - a[2]) * k); u.V.value = videoTex; }
    u.R.value.set(2 * s.range / s.w, -2 * s.range / s.h);
    const o0 = proj(refCam, 0, 0, 0, s.w, s.h), u0 = proj(refCam, 0, 1, 0, s.w, s.h);
    const o1 = proj(camera, p.x, p.y, p.z, W, H), u1 = proj(camera, p.x, p.y + pivot.scale.y, p.z, W, H);
    const k = (o1[1] - u1[1]) / (o0[1] - u0[1]), dw = s.w * k, dh = s.h * k;
    photoQuad.scale.set(dw, dh, 1); photoQuad.position.set(o1[0] - o0[0] * k + dw / 2, -(o1[1] - o0[1] * k + dh / 2), 0);
    if (photoCam.right !== W || photoCam.bottom !== -H) { photoCam.right = W; photoCam.bottom = -H; photoCam.updateProjectionMatrix(); }
    renderer.render(photoScene, photoCam);
  }


  function placeCamera() {
    const w = holder.clientWidth || 1, h = holder.clientHeight || 1, far = w / h < 1.3;
    if (current && current.userData.studio) { camera.position.set(0, 1.75, far ? 9 : 7.8); camera.lookAt(0, -0.25, 0); camera.fov = 30; }
    else { camera.position.set(0, 0, far ? 9.6 : 8.2); camera.lookAt(0, 0, 0); camera.fov = 28; }
    camera.updateProjectionMatrix();
  }
  function resize() {
    const w = holder.clientWidth, h = holder.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    placeCamera();
  }
  new ResizeObserver(resize).observe(holder);
  resize();

  // rotation automatique, glisser pour tourner, légère inclinaison selon la souris
  let spin = 0, vel = 0, dragging = false, lastX = 0, downX = 0, tiltX = 0, tiltY = 0, pop = 1, paused = false;
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = downX = e.clientX; });
  addEventListener("pointermove", (e) => {
    if (dragging) { vel = (e.clientX - lastX) * 0.012; spin += vel; lastX = e.clientX; }
    if (e.pointerType === "mouse") { tiltY = (e.clientX / innerWidth - 0.5) * 0.45; tiltX = (e.clientY / innerHeight - 0.5) * 0.3; }
  }, { passive: true });
  addEventListener("pointerup", (e) => {
    // un vrai glisser ne compte pas comme un clic
    if (dragging && Math.abs(e.clientX - downX) > 6) stage.dataset.dragged = "1";
    dragging = false;
  });

  // points de la surface de l'objet : les lignes de rappel s'y accrochent et suivent la rotation
  let anchorPts = null;
  const v3 = new THREE.Vector3();
  function sampleObject(obj) {
    obj.updateMatrixWorld(true);
    const inv = obj.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), pts = [];
    obj.traverse((o) => {
      if (!(o.isMesh || o.isPoints) || !o.geometry || !o.geometry.attributes.position || o.visible === false) return;
      const p = o.geometry.attributes.position, idx = o.geometry.index;
      m4.multiplyMatrices(inv, o.matrixWorld);
      if (o.isPoints) { const step = Math.max(1, Math.floor(p.count / 400)); for (let i = 0; i < p.count; i += step) { v3.fromBufferAttribute(p, i).applyMatrix4(m4); pts.push(v3.x, v3.y, v3.z); } return; }
      // points tirés sur les faces, proportionnellement à leur surface (même une pochette plate en reçoit)
      const tri = idx ? idx.count / 3 : p.count / 3, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
      const vi = (k) => (idx ? idx.getX(k) : k);
      const areas = new Float32Array(tri); let total = 0;
      for (let t = 0; t < tri; t++) {
        A.fromBufferAttribute(p, vi(t * 3)).applyMatrix4(m4); B.fromBufferAttribute(p, vi(t * 3 + 1)).applyMatrix4(m4); C.fromBufferAttribute(p, vi(t * 3 + 2)).applyMatrix4(m4);
        total += areas[t] = B.sub(A).cross(C.sub(A)).length() / 2;
      }
      const want = Math.min(600, Math.max(12, Math.round(total * 60)));
      for (let k = 0; k < want; k++) {
        let r = Math.random() * total, t = 0; while (t < tri - 1 && r > areas[t]) { r -= areas[t]; t++; }
        let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
        A.fromBufferAttribute(p, vi(t * 3)).applyMatrix4(m4); B.fromBufferAttribute(p, vi(t * 3 + 1)).applyMatrix4(m4); C.fromBufferAttribute(p, vi(t * 3 + 2)).applyMatrix4(m4);
        pts.push(A.x + (B.x - A.x) * u + (C.x - A.x) * w, A.y + (B.y - A.y) * u + (C.y - A.y) * w, A.z + (B.z - A.z) * u + (C.z - A.z) * w);
      }
    });
    const n = pts.length / 3, keep = Math.min(n, 2400), out = new Float32Array(keep * 3);
    for (let k = 0; k < keep; k++) { const i = Math.floor((k / keep) * n) * 3; out[k * 3] = pts[i]; out[k * 3 + 1] = pts[i + 1]; out[k * 3 + 2] = pts[i + 2]; }
    return out;
  }
  const anchors = { top: null, left: null, bottom: null, right: null };
  function updateAnchors() {
    if (!anchorPts || !current) return;
    const r = canvas.getBoundingClientRect(), n = anchorPts.length / 3;
    const sx = new Float32Array(n), sy = new Float32Array(n);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      v3.set(anchorPts[i * 3], anchorPts[i * 3 + 1], anchorPts[i * 3 + 2]).applyMatrix4(current.matrixWorld).project(camera);
      sx[i] = r.left + (v3.x + 1) / 2 * r.width; sy[i] = r.top + (1 - v3.y) / 2 * r.height;
      if (sx[i] < x0) x0 = sx[i]; if (sx[i] > x1) x1 = sx[i]; if (sy[i] < y0) y0 = sy[i]; if (sy[i] > y1) y1 = sy[i];
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
    const pick = (cond, score) => { let best = -1, bs = -1e9; for (let i = 0; i < n; i++) if (cond(i)) { const v = score(i); if (v > bs) { bs = v; best = i; } } return best < 0 ? null : [sx[best], sy[best]]; };
    const target = {
      top: pick((i) => Math.abs(sx[i] - (cx + w * 0.08)) < w * 0.16, (i) => -sy[i]),
      bottom: pick((i) => Math.abs(sx[i] - cx) < w * 0.16, (i) => sy[i]),
      left: pick((i) => Math.abs(sy[i] - cy) < h * 0.22, (i) => -sx[i]),
      right: pick((i) => Math.abs(sy[i] - cy) < h * 0.22, (i) => sx[i]),
    };
    for (const k in target) {
      const tg = target[k]; if (!tg) continue;
      const a = anchors[k];
      anchors[k] = a ? [a[0] + (tg[0] - a[0]) * 0.12, a[1] + (tg[1] - a[1]) * 0.12] : tg;
    }
    stage.mbAnchors = anchors;
  }
  // l'objet est-il sous le pointeur ?
  const ray = new THREE.Raycaster(); ray.params.Points.threshold = 0.07;
  const ndc = new THREE.Vector2();
  stage.mbHit = (x, y) => {
    if (!current || paused) return false;
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(current, true).length > 0;
  };

  show(root.dataset.reality);
  document.addEventListener("realitychange", (e) => { show(e.detail.id); if (e.detail.animate && !reduced) { pop = 0.7; vel += 0.3; } });
  document.addEventListener("stagemode", (e) => { paused = e.detail.mode === "rect"; });

  let visible = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(stage);

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (visible && !paused && !document.hidden && current) {
      const t = now / 1000;
      const sway = current.userData.sway;
      if (!dragging) { vel *= 0.94; spin += vel + (reduced || sway ? 0 : dt * 0.38); if (sway) spin *= 0.985; }
      pop += (1 - pop) * 0.07;
      pivot.rotation.y = sway ? sway.base + (reduced ? 0 : Math.sin(t * sway.speed) * sway.amp) + spin + tiltY * 0.6 : (reduced ? 0.5 : 0) + spin + tiltY;
      const ps = !customModels[currentId] && photoSets[currentId], usePhoto = ps && ps.ready;
      if (usePhoto) pivot.rotation.y = Math.min(ps.a1, Math.max(ps.a0, pivot.rotation.y));
      pivot.rotation.x = (current.userData.baseTilt || 0.2) + (usePhoto ? 0 : tiltX + (reduced ? 0 : Math.sin(t * 0.6) * 0.04));
      pivot.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.05;
      pivot.scale.setScalar(pop);
      current.userData.update && current.userData.update(t, dt);
      if (usePhoto) { scene.updateMatrixWorld(); camera.updateMatrixWorld(); drawPhoto(ps); }
      else renderer.render(scene, camera);
      updateAnchors();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

start();
