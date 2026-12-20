/* ============================================================
   FAB / V9.1 — COVER SPACE
   A spatial composition of photographed, mirrored, glass and
   wireframe spheres behind a single monumental word. Original
   artwork; art direction studies Shopify Editions Summer '24.
   ============================================================ */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/three-addons/RoomEnvironment.js';

function codeTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#070807'; x.fillRect(0, 0, 512, 512);
  x.font = '13px monospace';
  const lines = ['<archive>', '  object: 2026', '  lens: enabled', '  field: everyday', '  state: found', '  nova: listening', '  fragments: 75', '  archive: open', '</archive>',
                 '{ "time": "08:14" }', 'const memory = find();', 'observe(scene);', 'dialogue.open();'];
  x.fillStyle = 'rgba(217,210,190,.72)';
  for (let i = 0; i < 26; i++) x.fillText(lines[i % lines.length], 42, 58 + i * 18);
  return new THREE.CanvasTexture(c);
}

function makeStarburst(color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color:color, metalness:.82, roughness:.34,
    emissive:new THREE.Color(color).multiplyScalar(.12) });
  const geo = new THREE.ConeGeometry(.025, .62, 4);
  const count = 54;
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(1 - 2 * (i + .5) / count);
    const th = Math.PI * (1 + Math.sqrt(5)) * i;
    const d = new THREE.Vector3(Math.cos(th) * Math.sin(phi), Math.cos(phi), Math.sin(th) * Math.sin(phi));
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(d).multiplyScalar(.58);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    g.add(m);
  }
  return g;
}

export function createCover(mount, images) {
  images = images || [];
  let renderer = null, scene = null, camera = null, world = null, raf = 0, last = 0, alive = true, disposed = false;
  let envRT = null, progress = 0, pTarget = 0, px = 0, py = 0, tx = 0, ty = 0;
  let memoryCore = null, coreFragments = [], coreRings = [], coreField = null, dissolveTarget = 0, dissolveNow = 0;
  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const low = reduced || (new URLSearchParams(location.search).get('cover') === 'low');
  const spheres = [];

  function init() {
    if (renderer) return true;
    try { renderer = new THREE.WebGLRenderer({ antialias:!low, alpha:false, powerPreference:'high-performance' }); }
    catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.domElement.className = 'v91-cover-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    mount.appendChild(renderer.domElement);

    scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
    camera = new THREE.PerspectiveCamera(35, 1, .1, 100); camera.position.set(0, 0, 10);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x202020, 1.25));
    const k = new THREE.DirectionalLight(0xffffff, 2.2); k.position.set(4, 6, 8); scene.add(k);
    const r = new THREE.DirectionalLight(0xbfe5e0, 1.35); r.position.set(-6, 1, -3); scene.add(r);
    const pm = new THREE.PMREMGenerator(renderer); const room = new RoomEnvironment();
    envRT = pm.fromScene(room, .04); scene.environment = envRT.texture;
    room.dispose && room.dispose(); pm.dispose();

    world = new THREE.Group(); scene.add(world);

    function add(geo, mat, x, y, z, size, rot) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.scale.setScalar(size);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.userData = { home:m.position.clone(), phase:spheres.length * 1.37, spin:.00004 + (spheres.length % 4) * .00003 };
      world.add(m); spheres.push(m); return m;
    }
    const chrome = new THREE.MeshPhysicalMaterial({ color:0xf4f5f2, metalness:1, roughness:.11, envMapIntensity:1.8, clearcoat:.7 });
    const glass = new THREE.MeshPhysicalMaterial({ color:0xe8f0ed, metalness:.02, roughness:.09,
      transmission:low ? 0 : .92, thickness:1.3, ior:1.42, transparent:true, opacity:low ? .38 : 1,
      envMapIntensity:1.5, side:THREE.DoubleSide });
    const black = new THREE.MeshPhysicalMaterial({ color:0x0b0c0b, metalness:.44, roughness:.08, clearcoat:1, clearcoatRoughness:.06, envMapIntensity:1.5 });
    const white = new THREE.MeshStandardMaterial({ color:0xf1f0eb, metalness:.02, roughness:.68, envMapIntensity:.9 });
    const wire = new THREE.MeshBasicMaterial({ color:0x8c9b96, wireframe:true, transparent:true, opacity:.62 });
    const iri = new THREE.MeshPhysicalMaterial({ color:0x3b1d70, metalness:.72, roughness:.16,
      clearcoat:1, iridescence:low ? 0 : 1, iridescenceIOR:1.8, envMapIntensity:1.7 });
    const code = new THREE.MeshStandardMaterial({ map:codeTexture(), roughness:.42, metalness:.16 });

    add(new THREE.SphereGeometry(1, 48, 32), black, -4.2, .55, .4, 1.42);
    add(new THREE.SphereGeometry(1, 48, 32), chrome, -1.95, 1.95, -.9, 1.22);
    add(new THREE.SphereGeometry(1, 48, 32), white, 2.45, 2.25, -1.6, 1.05);
    add(new THREE.IcosahedronGeometry(1, 2), wire, 3.95, 1.55, .3, .84);
    add(new THREE.SphereGeometry(1, 48, 32), code, .62, -1.72, 1.15, 1.38);
    add(new THREE.SphereGeometry(1, 40, 28), iri, 4.55, .72, 1.05, .62);
    const burst = makeStarburst(0xd7ded9);
    burst.position.set(3.15, -.4, .75); burst.scale.setScalar(.82);
    burst.userData = { home:burst.position.clone(), phase:6.2, spin:.00007 };
    world.add(burst); spheres.push(burst);

    /* scene photographs set into glossy spheres, as memory specimens */
    const loaders = images.slice(0, 3);
    loaders.forEach(function (url, i) {
      if (!url) return;
      const mat = new THREE.MeshStandardMaterial({ color:0xffffff, roughness:.2, metalness:.12 });
      new THREE.TextureLoader().load(url, function (t) {
        t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true;
      });
      const pos = [[-3.35, -1.75, .8, .92], [-.95, 1.7, 1.45, .72], [-2.35, -2.35, -1.1, .64]][i];
      add(new THREE.SphereGeometry(1, 44, 30), mat, pos[0], pos[1], pos[2], pos[3]);
    });
    add(new THREE.SphereGeometry(1, 40, 28), glass, 1.85, -2.35, -.4, .78);
    add(new THREE.SphereGeometry(1, 30, 22), chrome, 5.05, -1.65, -1.2, .36);

    /* ---------------------------------------------------------------
       MEMORY CORE / 记忆核心 — the piece that deconstructs into NOVA.
       Nested shells, five miniature artifact fragments, and fine links.
       Differentiated rotation speeds; no random decorative spheres.
       --------------------------------------------------------------- */
    memoryCore = new THREE.Group();
    memoryCore.position.set(.3, .1, .2);
    world.add(memoryCore);
    const coreOuter = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.72, 1),
      new THREE.MeshBasicMaterial({ color:0x789fa3, wireframe:true, transparent:true, opacity:.26 }));
    const coreMid = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.12, 0),
      new THREE.MeshPhysicalMaterial({ color:0x9ac6e3, metalness:.1, roughness:.24,
        transparent:true, opacity:.16, transmission:low?0:.5, thickness:.4, side:THREE.DoubleSide }));
    const coreInner = new THREE.Mesh(
      new THREE.IcosahedronGeometry(.56, 0),
      new THREE.MeshBasicMaterial({ color:0xc8b378, wireframe:true, transparent:true, opacity:.44 }));
    const coreSeed = new THREE.Mesh(
      new THREE.SphereGeometry(.13, 20, 14),
      new THREE.MeshBasicMaterial({ color:0xe6f3fa }));
    memoryCore.add(coreOuter, coreMid, coreInner, coreSeed);

    /* V11 — iridescent glass slices, orbital signal rings and NOVA point field.
       These are real 3D geometry inside the existing WebGL cover scene. */
    const ringSpecs=[[1.98,.008,0x45e1da,.72],[2.34,.006,0x467cff,.48],[2.72,.004,0x9f83ff,.34]];
    coreRings=ringSpecs.map(function(s){
      const m=new THREE.Mesh(new THREE.TorusGeometry(s[0],s[1],6,90),
        new THREE.MeshBasicMaterial({color:s[2],transparent:true,opacity:s[3],depthWrite:false}));
      m.rotation.set(Math.random()*.5,Math.random()*.6,Math.random()*.4);
      memoryCore.add(m); return m;
    });
    const sliceMats=[0x467cff,0x45e1da,0x9f83ff,0xf2ad76].map(function(c){
      return new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false});
    });
    for(let i=0;i<4;i++){
      const sl=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.46),sliceMats[i]);
      sl.position.set(Math.sin(i*1.7)*.75,Math.cos(i*1.3)*.62,(i-1.5)*.32);
      sl.rotation.set(i*.38,i*.74,i*.21);
      memoryCore.add(sl);
    }
    const fieldCount=low?36:150, fp=new Float32Array(fieldCount*3);
    for(let i=0;i<fieldCount;i++){
      const a=i*2.39996, r=1.6+Math.sqrt(i/fieldCount)*1.95;
      fp[i*3]=Math.cos(a)*r; fp[i*3+1]=Math.sin(a)*r*.68; fp[i*3+2]=Math.sin(a*1.7)*r*.55;
    }
    const fieldGeo=new THREE.BufferGeometry(); fieldGeo.setAttribute('position',new THREE.BufferAttribute(fp,3));
    coreField=new THREE.Points(fieldGeo,new THREE.PointsMaterial({color:0xd5fa78,size:.032,
      transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending}));
    memoryCore.add(coreField);

    /* Five abstract artifact fragments: slab / twin buds / box / print / sheet. */
    const fragMat = new THREE.MeshStandardMaterial({ color:0xd7cdae, metalness:.55, roughness:.3,
      transparent:true, opacity:.78, envMapIntensity:1.3 });
    const shapes = [
      new THREE.BoxGeometry(.30, .56, .045),                 // phone slab
      new THREE.SphereGeometry(.13, 16, 12),                 // earbud
      new THREE.BoxGeometry(.40, .30, .30),                  // container
      new THREE.PlaneGeometry(.52, .36),                     // photograph
      new THREE.PlaneGeometry(.44, .32)                      // letter
    ];
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(shapes[i], fragMat);
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      f.position.set(Math.cos(a) * 2.35, Math.sin(a) * 1.55, Math.sin(a * 1.7) * .6);
      f.rotation.set(a * .3, a, a * .2);
      f.userData = { home:f.position.clone(), phase:i * 1.31 };
      memoryCore.add(f); coreFragments.push(f);
      const link = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0), f.position.clone()]),
        new THREE.LineBasicMaterial({ color:0x789fa3, transparent:true, opacity:.20 }));
      memoryCore.add(link);
    }
    return true;
  }

  function resize() {
    if (!renderer || !mount) return;
    const w = Math.max(40, mount.clientWidth), h = Math.max(40, mount.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function frame(now) {
    if (!alive || !renderer || !mount) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const rawDt = now - (last || now), dt = Math.min(50, rawDt), pdt = Math.min(400, rawDt);
    last = now;
    /* Time-based easing: the apparatus follows the cursor at the same rate
       on a 120 Hz display and under software WebGL at a few frames/second. */
    progress += (pTarget - progress) * (reduced ? 1 : 1 - Math.exp(-pdt / 520));
    var pointerEase = 1 - Math.exp(-pdt / 180);
    px += (tx - px) * pointerEase; py += (ty - py) * pointerEase;
    const t = reduced ? 0 : now * .001;
    spheres.forEach(function (m, i) {
      m.rotation.y += dt * m.userData.spin * (1 + progress * 1.8);
      m.rotation.x += dt * m.userData.spin * .35;
      const h = m.userData.home;
      m.position.x = h.x + Math.sin(t * .21 + m.userData.phase) * .085 + px * (.35 + i * .035);
      m.position.y = h.y + Math.cos(t * .19 + m.userData.phase) * .09 + py * (.3 + i * .03) + progress * (i % 2 ? .55 : -.35);
      m.position.z = h.z + progress * (i % 3 === 0 ? 1.2 : -.5);
    });
    /* MEMORY CORE: ordered rotation, deconstructing outward on begin. */
    if (memoryCore) {
      dissolveNow += (dissolveTarget - dissolveNow) * (reduced ? 1 : .055);
      memoryCore.rotation.y = t * .07 + px * .10;
      memoryCore.rotation.x = Math.sin(t * .11) * .07;
      memoryCore.scale.setScalar(1 + dissolveNow * .42);
      memoryCore.children.forEach(function (c, i) {
        if (!c.isMesh) return;
        c.rotation.y += dt * (.00009 + (i % 4) * .00004) * (1 + dissolveNow * 3);
        c.rotation.x += dt * .00003;
        if (i < 4 && c.material && c.material.transparent)
          c.material.opacity = [.26, .16, .44, 1][i] * (1 - dissolveNow * .9);
      });
      coreRings.forEach(function(r,i){
        r.rotation.z += dt * (.00018 + i * .00011);
        r.material.opacity = [.72,.48,.34][i] * (1 - dissolveNow * .7) * (.78 + Math.sin(t*.8+i)*.18);
      });
      if (coreField) {
        coreField.rotation.y -= dt * .00009;
        coreField.material.opacity = .42 * (1 - dissolveNow * .85);
      }
    }
    /* V11.1 — pointer tunes the sculpture, not the viewpoint: moving the
       camera would invert apparent motion. Keep the whole apparatus moving
       WITH the cursor, with a bounded, eased response. */
    world.rotation.y = px * .075;
    camera.position.z = 10 - progress * 1.6;
    camera.position.x = 0;
    camera.position.y = 0;
    camera.lookAt(0, progress * .18, 0);
    renderer.render(scene, camera);
  }

  function disposeScene(){
    if(!scene) return;
    const geos = new Set(), mats = new Set(), texes = new Set();
    scene.traverse(function(o){
      if(o.geometry) geos.add(o.geometry);
      const list = o.material ? (Array.isArray(o.material)?o.material:[o.material]) : [];
      list.forEach(function(m){
        mats.add(m);
        Object.keys(m).forEach(function(k){ const v=m[k]; if(v&&v.isTexture) texes.add(v); });
      });
    });
    texes.forEach(function(t){ try{t.dispose();}catch(e){} });
    mats.forEach(function(m){ try{m.dispose();}catch(e){} });
    geos.forEach(function(g){ try{g.dispose();}catch(e){} });
  }

  return {
    isDisposed: function () { return disposed; },
    unmount: function () {
      if (raf) cancelAnimationFrame(raf); raf = 0;
      if (renderer && renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      window.removeEventListener('resize', resize);
      mount = null;
    },
    mount: function (el, imgs) {
      if (!el || disposed) return;
      this.unmount(); mount = el; images = imgs || images;
      dissolveTarget = 0; dissolveNow = 0;
      if (!init()) { el.classList.add('v91-cover-static'); return; }
      if (renderer.domElement.parentNode !== el) el.appendChild(renderer.domElement);
      resize(); if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
      window.addEventListener('resize', resize);
    },
    /* Incoming ny is screen-space (down = +1). The 3-D scene uses y-up, so
       invert it once here; every consumer then follows the cursor directly. */
    pointer: function (nx, ny) { tx = Math.max(-1, Math.min(1, nx)); ty = -Math.max(-1, Math.min(1, ny)); },
    diag: function () { return { tx: tx, ty: ty, px: px, py: py }; },
    progress: function (p) { pTarget = Math.max(0, Math.min(1, p || 0)); },
    /* The cover's core opens outward as the connection stream assembles NOVA. */
    dissolve: function () { dissolveTarget = 1; },
    assemble: function () { dissolveTarget = 0; },
    dispose: function () {
      if(disposed) return;
      disposed = true; alive = false;
      this.unmount();
      disposeScene();
      if (envRT) { try{envRT.dispose();}catch(e){} envRT = null; }
      if (renderer) {
        if (renderer.forceContextLoss) { try { renderer.forceContextLoss(); } catch(e) {} }
        renderer.dispose(); renderer = null;
      }
      scene = null; world = null; spheres.length = 0; memoryCore = null; coreRings = []; coreField = null; coreFragments.length = 0;
    }
  };
}
