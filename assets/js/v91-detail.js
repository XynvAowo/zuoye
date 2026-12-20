/* ============================================================
   FAB / V9.1 — PROCEDURAL MODEL FINISHING
   Adds physically plausible micro-detail on top of the five
   verified GLB scene graphs: real textures, PBR material
   separation and a small number of genuine interior parts.
   All additions are marked as schematic in the dossier.
   ============================================================ */
import * as THREE from 'three';

function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return { c:c, x:c.getContext('2d') };
}
function tex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function fiber(base, dark, n) {
  const o = canvas(512, 512), x = o.x;
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) {
    x.strokeStyle = dark; x.globalAlpha = .03 + Math.random() * .075; x.lineWidth = .5 + Math.random();
    x.beginPath();
    const y = Math.random() * 512, len = 30 + Math.random() * 190, sx = Math.random() * 512;
    x.moveTo(sx, y); x.bezierCurveTo(sx + len * .3, y - 3, sx + len * .7, y + 3, sx + len, y); x.stroke();
  }
  x.globalAlpha = 1;
  return o.c;
}
function brushed() {
  const o = canvas(256, 256), x = o.x;
  x.fillStyle = '#9c9c98'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const y = Math.random() * 256, g = 110 + Math.random() * 110;
    x.strokeStyle = 'rgba(' + g + ',' + g + ',' + (g - 4) + ',.25)';
    x.lineWidth = Math.random() * 1.2;
    x.beginPath(); x.moveTo(Math.random() * 256, y); x.lineTo(Math.random() * 256 + 30, y + .4); x.stroke();
  }
  return o.c;
}
function screen() {
  const o = canvas(512, 1024), x = o.x;
  const g = x.createLinearGradient(0, 0, 512, 1024);
  g.addColorStop(0, '#0b2530'); g.addColorStop(.45, '#123a45'); g.addColorStop(1, '#09161c');
  x.fillStyle = g; x.fillRect(0, 0, 512, 1024);
  x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '600 104px sans-serif';
  x.fillText('08:14', 44, 156);
  x.fillStyle = 'rgba(197,231,226,.85)'; x.font = '30px sans-serif';
  x.fillText('THURSDAY · TRANSIT', 46, 205);
  [['MESSAGE', 285], ['MAP', 475], ['NOTES', 665]].forEach(function (a, i) {
    x.fillStyle = i === 0 ? 'rgba(238,236,220,.94)' : 'rgba(220,235,232,.72)';
    x.fillRect(36, a[1], 440, 150);
    x.fillStyle = 'rgba(12,37,45,.72)'; x.font = '34px sans-serif'; x.fillText(a[0], 60, a[1] + 52);
    for (let j = 0; j < 3; j++) { x.fillStyle = 'rgba(12,37,45,.23)'; x.fillRect(60, a[1] + 76 + j * 22, 320 - j * 54, 8); }
  });
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 0, 512, 1024);
  return o.c;
}
function labelPrint() {
  const o = canvas(512, 256), x = o.x;
  x.fillStyle = '#e7e1cf'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#2e312b'; x.font = '700 58px sans-serif'; x.fillText('FAB / 2026', 30, 82);
  x.font = '26px sans-serif'; x.fillText('MEAL RECORD · 12:24', 32, 128);
  x.fillStyle = '#a2613d'; x.fillRect(30, 158, 452, 4);
  x.fillStyle = '#6b6c62'; x.font = '20px monospace'; x.fillText('TEMP 61C / DELIVERY 18 MIN', 32, 204);
  return o.c;
}
function landscape() {
  const o = canvas(768, 576), x = o.x;
  const g = x.createLinearGradient(0, 0, 0, 576);
  g.addColorStop(0, '#9fc2cf'); g.addColorStop(.42, '#e6c9a4'); g.addColorStop(.57, '#e29c72'); g.addColorStop(1, '#43504a');
  x.fillStyle = g; x.fillRect(0, 0, 768, 576);
  x.fillStyle = 'rgba(255,244,207,.9)'; x.beginPath(); x.arc(540, 250, 58, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#5c6c63'; x.beginPath(); x.moveTo(0, 430); x.lineTo(190, 270); x.lineTo(330, 420); x.lineTo(470, 290); x.lineTo(768, 448); x.lineTo(768, 576); x.lineTo(0, 576); x.fill();
  x.fillStyle = '#2f3b36'; x.beginPath(); x.moveTo(0, 490); x.quadraticCurveTo(380, 430, 768, 500); x.lineTo(768, 576); x.lineTo(0, 576); x.fill();
  /* soft print grain */
  for (let i = 0; i < 26000; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * .06) + ')'; x.fillRect(Math.random() * 768, Math.random() * 576, 1, 1); }
  return o.c;
}
function handwriting() {
  const o = canvas(768, 1024), x = o.x;
  x.fillStyle = '#f2eee2'; x.fillRect(0, 0, 768, 1024);
  x.strokeStyle = 'rgba(40,55,70,.82)'; x.lineWidth = 3; x.lineCap = 'round';
  for (let row = 0; row < 7; row++) {
    const y = 160 + row * 108, n = 9 + (row % 3);
    for (let i = 0; i < n; i++) {
      const sx = 80 + i * 66 + Math.random() * 10;
      x.globalAlpha = .55 + Math.random() * .4;
      x.beginPath(); x.moveTo(sx, y); x.bezierCurveTo(sx + 8, y - 28, sx + 34, y - 22, sx + 30, y + 4);
      x.bezierCurveTo(sx + 27, y + 26, sx + 50, y + 12, sx + 46, y - 6); x.stroke();
      if (Math.random() > .45) { x.beginPath(); x.moveTo(sx + 8, y + 12); x.lineTo(sx + 42, y + 14); x.stroke(); }
    }
  }
  x.globalAlpha = 1;
  return o.c;
}

function mat(mesh, props) {
  if (!mesh || !mesh.material) return;
  const needsPhysical = ('transmission' in props) || ('clearcoat' in props) || ('iridescence' in props);
  if (needsPhysical && !mesh.material.isMeshPhysicalMaterial) {
    const old = mesh.material;
    const next = new THREE.MeshPhysicalMaterial({
      color:old.color ? old.color.clone() : 0xffffff,
      map:old.map || null, metalness:old.metalness || 0, roughness:old.roughness == null ? .5 : old.roughness,
      transparent:old.transparent, opacity:old.opacity == null ? 1 : old.opacity,
      side:old.side, envMapIntensity:old.envMapIntensity || 1
    });
    mesh.material = next;
  }
  const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  list.forEach(function (m) {
    Object.keys(props).forEach(function (k) {
      if (k === 'map' || k === 'roughnessMap') { m[k] = props[k]; m.needsUpdate = true; }
      else if (k in m) m[k] = props[k];
    });
    m.needsUpdate = true;
  });
}
function find(root, prefix) {
  let hit = null;
  root.traverse(function (o) { if (!hit && o.isMesh && o.name.indexOf(prefix) === 0) hit = o; });
  return hit;
}
function box(w, h, d, color, rough, metal) {
  const g = new THREE.BoxGeometry(w, h, d);
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color:color, roughness:rough,
    metalness:metal, clearcoat:metal ? .45 : 0, envMapIntensity:1.25 }));
}
function rounded(w, h, d, r, color, rough, metal) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth:d, bevelEnabled:true, bevelSegments:3,
    steps:1, bevelSize:Math.min(.025, d * .3), bevelThickness:Math.min(.02, d * .25) });
  g.center();
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color:color, roughness:rough,
    metalness:metal, clearcoat:1, clearcoatRoughness:.22, envMapIntensity:1.35 }));
}

export function enhance(id, root) {
  const T = { screen:tex(screen()), fiber:tex(fiber('#ded9cc', '#8e8878', 1800)),
              paper:tex(fiber('#e9e4d7', '#9b937f', 2400)), metal:tex(brushed()),
              label:tex(labelPrint()), photo:tex(landscape()), ink:tex(handwriting()) };

  if (id === 'phone') {
    mat(find(root, 'FrontGlass'), { color:0xd8e6e6, metalness:.05, roughness:.06,
      clearcoat:1, clearcoatRoughness:.04, transmission:.32, thickness:.35, ior:1.5, transparent:true, opacity:.96, envMapIntensity:1.5 });
    mat(find(root, 'Display'), { map:T.screen, emissive:0x4a92a0, emissiveIntensity:.55, roughness:.28, metalness:.05 });
    root.traverse(function (o) { if (o.isMesh && o.name.indexOf('ScreenBlock_') === 0) mat(o, { map:T.screen, roughness:.34, metalness:.02 }); });
    mat(find(root, 'Chassis'), { metalness:.92, roughness:.29, roughnessMap:T.metal, color:0x9fa6a5 });
    mat(find(root, 'MetalFrame'), { metalness:.96, roughness:.22, color:0xb8bcbb, envMapIntensity:1.6 });
    root.traverse(function (o) { if (o.isMesh && o.name.indexOf('LensGlass_') === 0) mat(o, { color:0x18222a, metalness:.2, roughness:.04, transmission:.76, thickness:.28, ior:1.52, envMapIntensity:1.7 }); });
    /* schematic interior — explicitly labelled as such in the dossier */
    const pcb = box(1.18, 1.95, .045, 0x2b4b3c, .72, .15); pcb.name = 'InteriorPCB'; pcb.position.set(0, .05, -.045);
    const battery = box(.95, 1.12, .12, 0x24272a, .58, .12); battery.name = 'InteriorBattery'; battery.position.set(0, -.35, -.14);
    const cable = box(.72, .05, .035, 0xb78c52, .42, .55); cable.name = 'InteriorFlex'; cable.position.set(.06, .82, -.1); cable.rotation.z = -.14;
    [pcb, battery, cable].forEach(function (m) { m.castShadow = true; root.add(m); });
    for (let i = 0; i < 8; i++) {
      const c = box(.16 + (i % 3) * .05, .13, .035, i % 2 ? 0x14191c : 0x3c4646, .5, .3);
      c.name = 'InteriorChip_' + i; c.position.set(-.38 + (i % 3) * .38, .52 - Math.floor(i / 3) * .33, -.015);
      pcb.add(c);
    }
  } else if (id === 'earbuds') {
    mat(find(root, 'HeadbandCushion'), { color:0x37393a, roughness:.94, metalness:0, envMapIntensity:.7 });
    root.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.name.indexOf('EarPad_') === 0) mat(o, { color:0x2f3132, roughness:.96, metalness:0 });
      if (o.name.indexOf('MeshHole_') === 0) mat(o, { color:0x6f7777, metalness:.78, roughness:.42 });
      if (o.name.indexOf('CupShell_') === 0) mat(o, { color:0x424648, metalness:.56, roughness:.3, clearcoat:.5, envMapIntensity:1.4 });
    });
    /* a genuine companion object: charging case + two in-ear buds */
    const base = rounded(.72, .46, .42, .14, 0xe4e2da, .42, .04);
    base.name = 'CaseShell'; base.rotation.x = -Math.PI / 2; base.position.set(1.35, -.42, .05);
    const lid = rounded(.72, .30, .40, .14, 0xdcdad2, .38, .03);
    lid.name = 'CaseLid'; lid.rotation.x = -Math.PI / 2; lid.position.set(1.35, -.17, -.03);
    const seam = box(.69, .018, .40, 0x8d918d, .5, .4); seam.name = 'CaseSeam'; seam.position.set(1.35, -.26, .04);
    const led = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 8),
      new THREE.MeshStandardMaterial({ color:0x7bd4c0, emissive:0x37a58f, emissiveIntensity:1.2 }));
    led.name = 'CaseLED'; led.position.set(1.35, -.235, .26);
    root.add(base); root.add(lid); root.add(seam); root.add(led);
    [0, 1].forEach(function (i) {
      const sx = 1.16 + i * .38;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(.12, 24, 16),
        new THREE.MeshPhysicalMaterial({ color:0xf1f0eb, roughness:.3, metalness:.05, clearcoat:1 }));
      bud.name = 'EarbudBody_' + i; bud.position.set(sx, -.08, .12); bud.scale.set(1, .82, .72);
      const stem = rounded(.07, .30, .07, .03, 0xe8e7e0, .3, .02);
      stem.name = 'EarbudStem_' + i; stem.position.set(sx + .07, -.27, .12); stem.rotation.z = -.18;
      const contact = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .012, 12),
        new THREE.MeshStandardMaterial({ color:0xc7aa72, metalness:1, roughness:.25 }));
      contact.name = 'ChargeContact_' + i; contact.position.set(sx + .07, -.42, .12);
      root.add(bud); root.add(stem); root.add(contact);
    });
  } else if (id === 'takeout') {
    root.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.name.indexOf('PaperBag') === 0 || o.name.indexOf('BagFold') === 0 || o.name.indexOf('BagCrease_') === 0 || o.name.indexOf('BagSideFold') === 0)
        mat(o, { map:T.fiber, color:0xcfc1a4, roughness:.94, metalness:0, envMapIntensity:.55 });
      if (o.name.indexOf('FoodContainer') === 0) mat(o, { map:T.fiber, color:0xe5dfd0, roughness:.88, metalness:0 });
      if (o.name.indexOf('TransparentLid') === 0) mat(o, { color:0xe9f4f2, roughness:.12, transmission:.78, thickness:.16, ior:1.46, transparent:true, opacity:.88, clearcoat:1 });
      if (o.name.indexOf('FiberBand_') === 0) mat(o, { map:T.fiber, color:0xb6a68a, roughness:.9, metalness:0 });
    });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(.78, .39),
      new THREE.MeshStandardMaterial({ map:T.label, roughness:.78, metalness:0, transparent:false }));
    lab.name = 'PrintedLabel'; lab.position.set(0, -.02, .632); root.add(lab);
    const stain = new THREE.Mesh(new THREE.PlaneGeometry(.34, .28),
      new THREE.MeshBasicMaterial({ map:(function () { const o = canvas(128, 128), x = o.x;
        const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
        g.addColorStop(0, 'rgba(106,73,38,.34)'); g.addColorStop(1, 'rgba(106,73,38,0)');
        x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(o.c); })(), transparent:true, opacity:.7, depthWrite:false }));
    stain.name = 'OilStain'; stain.position.set(-.34, -.28, .636); stain.rotation.z = .4; root.add(stain);
  } else if (id === 'photo') {
    mat(find(root, 'PhotographicImage'), { map:T.photo, roughness:.26, metalness:.02, clearcoat:.65, envMapIntensity:1.3 });
    mat(find(root, 'PhotoPaper'), { map:T.paper, color:0xe8e6de, roughness:.82, metalness:0 });
    mat(find(root, 'WhiteBorder'), { map:T.paper, color:0xf3f1e9, roughness:.86, metalness:0 });
    mat(find(root, 'Lamination'), { color:0xeef6f4, roughness:.1, transmission:.6, thickness:.08, transparent:true, opacity:.76, clearcoat:1 });
    root.traverse(function (o) { if (o.isMesh && o.name.indexOf('ReverseNote_') === 0) mat(o, { color:0x4a4740, roughness:.88, metalness:0 }); });
  } else if (id === 'letter') {
    mat(find(root, 'LetterSheet'), { map:T.ink, color:0xf1eee4, roughness:.92, metalness:0 });
    mat(find(root, 'Envelope'), { map:T.paper, color:0xcbb791, roughness:.93, metalness:0 });
    mat(find(root, 'EnvelopeFront'), { map:T.paper, color:0xd0bd97, roughness:.92, metalness:0 });
    mat(find(root, 'EnvelopeFlap'), { map:T.paper, color:0xc7b28c, roughness:.93, metalness:0 });
    root.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.name.indexOf('InkLine_') === 0 || o.name.indexOf('Signature') === 0) mat(o, { color:0x303c4d, roughness:.7, metalness:0 });
      if (o.name.indexOf('Wax') === 0) mat(o, { color:0x8d3d31, roughness:.42, metalness:.05, clearcoat:.6 });
    });
  }
  return T;
}
