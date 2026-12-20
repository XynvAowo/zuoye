/* ============================================================
   FAB / V9.1 — NOVA SCULPTURE
   One reusable WebGL renderer for the whole site. The canvas is
   moved between mounts; dialogue blocks never create renderers.
   Organic glass shell, liquid-metal shards and an inner light
   form a single recognisable digital-lifeform silhouette.
   ============================================================ */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/three-addons/RoomEnvironment.js';

const TAU = Math.PI * 2;
const STATES = {
  idle:      { breath:.036, gather:0,     spin:.00006, glow:.38, warm:0 },
  listening: { breath:.012, gather:.16,   spin:.000025,glow:.30, warm:0 },
  thinking:  { breath:.022, gather:.06,   spin:.00038, glow:.62, warm:.12 },
  speaking:  { breath:.048, gather:-.01,  spin:.00011, glow:.82, warm:.06 },
  discovery: { breath:.062, gather:-.19,  spin:.00022, glow:1.55, warm:.18 },
  reflection:{ breath:.014, gather:.09,   spin:.00002, glow:.34, warm:1 }
};
const THEMES = {
  cover:    { shell:0xe8eefb, metal:0xbcc8e6, inner:0xf2e9ff, glow:0x9f83ff },
  connecting:{ shell:0xdde8f5, metal:0x8fa6d8, inner:0xc9f6ff, glow:0x45e1da },
  terminal: { shell:0xdde8f5, metal:0x9fb4d6, inner:0xd6f7f5, glow:0x45e1da },
  archive:  { shell:0xe5ebfb, metal:0xa8b4d8, inner:0xe9dcff, glow:0x9f83ff },
  warm:     { shell:0xf3e6da, metal:0xc1a486, inner:0xffe4cd, glow:0xf2ad76 }
};
/* V11 — spectral state feedback: the sculpture itself changes temperature,
   not just the surrounding chrome. */
const STATE_TINT = {
  idle:0x9baac0, listening:0x45e1da, thinking:0x9f83ff,
  speaking:0x467cff, discovery:0xd5fa78, reflection:0xf2ad76
};

function displacedSphere(radius, detail, seed) {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const w = 1
      + .075 * Math.sin(n.x * 3.1 + seed) * Math.cos(n.y * 2.7 - seed)
      + .045 * Math.sin(n.z * 4.7 + n.y * 2.2 + seed * .5)
      + .025 * Math.cos(n.x * 7.3 - n.z * 5.9);
    v.multiplyScalar(w);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

function makeMoteTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(.35, 'rgba(255,246,226,.7)');
  g.addColorStop(1, 'rgba(255,246,226,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createNova() {
  let renderer = null, scene = null, camera = null, group = null, shell = null, core = null,
      shards = [], shardLines = null, motes = null, envRT = null, mount = null, ro = null,
      raf = 0, last = 0, alive = true, reduced = false, low = false;
  let stateName = 'idle', themeName = 'cover', pulseUntil = 0, pulseBack = 'idle';
  const cur = Object.assign({}, STATES.idle);
  const col = { shell:new THREE.Color(THEMES.cover.shell), metal:new THREE.Color(THEMES.cover.metal),
                inner:new THREE.Color(THEMES.cover.inner), glow:new THREE.Color(THEMES.cover.glow) };
  const tmp = new THREE.Vector3();

  function fallback(el) {
    el.querySelectorAll('.v91-nova-fallback').forEach(n => n.remove());
    const f = document.createElement('div');
    f.className = 'v91-nova-fallback';
    f.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true">' +
      '<defs><radialGradient id="nf-g" cx="42%" cy="35%"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#cdd6d1"/><stop offset="1" stop-color="#727c78"/></radialGradient></defs>' +
      '<path d="M100 17c34 0 63 18 75 47 13 31 5 67-18 91-23 25-60 33-93 22-35-12-61-42-64-78-3-35 19-66 50-79 16-6 33-3 50-3Z" fill="url(#nf-g)" opacity=".82"/>' +
      '<path d="M61 57l18-14 11 27-21 12ZM140 61l16 12-13 24-20-15ZM72 133l20 11-8 24-22-16ZM132 130l22 13-14 19-17-20Z" fill="#e3e0d5" opacity=".62"/>' +
      '<circle cx="101" cy="101" r="27" fill="#f8e9d0" opacity=".52"/>' +
      '</svg>';
    el.appendChild(f);
  }

  function init() {
    if (renderer) return true;
    reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    low = reduced || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
          (new URLSearchParams(location.search).get('nova') === 'low');
    try {
      renderer = new THREE.WebGLRenderer({ alpha:true, antialias:!low, powerPreference:'high-performance' });
    } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.domElement.className = 'v91-nova-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, .1, 40);
    camera.position.set(0, 0, 6.1);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envRT = pmrem.fromScene(room, .04);
    scene.environment = envRT.texture;
    room.dispose && room.dispose(); pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xf4f0e6, 0x1b201e, 1.35));
    const key = new THREE.DirectionalLight(0xfff3dc, 2.15); key.position.set(3, 4, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xa7d4d0, 1.55); rim.position.set(-4, 1.5, -3); scene.add(rim);
    const warm = new THREE.PointLight(0xffc98e, 1.15, 16); warm.position.set(1.5, -1.8, 2.5); scene.add(warm);

    group = new THREE.Group(); group.rotation.z = -.08; scene.add(group);

    const geo = displacedSphere(1, low ? 3 : 5, 1.7);
    const shellMat = low
      ? new THREE.MeshStandardMaterial({ color:col.shell.clone(), metalness:.44, roughness:.2,
          transparent:true, opacity:.72, envMapIntensity:1.25, side:THREE.DoubleSide })
      : new THREE.MeshPhysicalMaterial({ color:col.shell.clone(), metalness:.04, roughness:.13,
          transmission:.84, thickness:1.35, ior:1.38, clearcoat:1, clearcoatRoughness:.1,
          transparent:true, opacity:1, envMapIntensity:1.35, side:THREE.DoubleSide });
    shell = new THREE.Mesh(geo, shellMat);
    shell.renderOrder = 2; group.add(shell);

    const coreMat = new THREE.MeshPhysicalMaterial({ color:col.inner.clone(), metalness:.92,
      roughness:.22, emissive:col.glow.clone(), emissiveIntensity:.42, envMapIntensity:1.4 });
    core = new THREE.Mesh(displacedSphere(.52, low ? 2 : 4, 4.2), coreMat);
    core.renderOrder = 1; group.add(core);

    const shardGeoA = new THREE.OctahedronGeometry(1, 0);
    const shardGeoB = new THREE.TetrahedronGeometry(1, 0);
    const shardCount = low ? 9 : 17;
    for (let i = 0; i < shardCount; i++) {
      const phi = Math.acos(1 - 2 * (i + .5) / shardCount);
      const th = Math.PI * (1 + Math.sqrt(5)) * i;
      const dir = new THREE.Vector3(Math.cos(th) * Math.sin(phi), Math.cos(phi), Math.sin(th) * Math.sin(phi));
      const metal = i % 3 !== 1;
      const mat = metal
        ? new THREE.MeshPhysicalMaterial({ color:col.metal.clone(), metalness:1, roughness:.16,
            clearcoat:.7, clearcoatRoughness:.18, transparent:true, opacity:.82, envMapIntensity:1.55 })
        : new THREE.MeshPhysicalMaterial({ color:col.shell.clone(), metalness:.1, roughness:.08,
            transmission:low ? 0 : .68, thickness:.5, transparent:true, opacity:low ? .5 : .94,
            ior:1.45, envMapIntensity:1.4 });
      const m = new THREE.Mesh(i % 2 ? shardGeoA : shardGeoB, mat);
      const s = .10 + ((i * 37) % 11) / 100;
      m.scale.set(s * (.7 + (i % 3) * .22), s * (1.1 + (i % 4) * .16), s * .62);
      m.position.copy(dir).multiplyScalar(1.22 + (i % 4) * .075);
      m.rotation.set(i * .7, i * 1.13, i * .31);
      m.userData = { dir, phase:i * 1.71, spin:.00018 + (i % 5) * .00005, base:s };
      m.renderOrder = 3; group.add(m); shards.push(m);
    }

    /* two faint orbital curves — structure, not decoration */
    const pts = [];
    for (let i = 0; i < shards.length; i += 2) {
      pts.push(shards[i].userData.dir.clone().multiplyScalar(1.25));
      pts.push(shards[(i + 3) % shards.length].userData.dir.clone().multiplyScalar(1.25));
    }
    shardLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color:0xd8e4df, transparent:true, opacity:.10, depthWrite:false }));
    group.add(shardLines);

    const mp = [];
    for (let i = 0; i < (low ? 12 : 26); i++) {
      const a = i * 2.399, r = 1.75 + (i % 5) * .16;
      mp.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(i * 1.7) * r * .72, Math.sin(a) * r));
    }
    const moteMat = new THREE.PointsMaterial({ size:.075, map:makeMoteTexture(), transparent:true,
      opacity:.42, depthWrite:false, blending:THREE.AdditiveBlending, color:0xffe9c8 });
    motes = new THREE.Points(new THREE.BufferGeometry().setFromPoints(mp), moteMat);
    group.add(motes);
    return true;
  }

  function resize() {
    if (!renderer || !mount) return;
    const w = Math.max(40, mount.clientWidth || 160), h = Math.max(40, mount.clientHeight || 160);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function frame(now) {
    if (!alive || !renderer || !mount) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(50, now - (last || now)); last = now;
    if (pulseUntil && now > pulseUntil) { stateName = pulseBack; pulseUntil = 0; }
    const target = STATES[stateName] || STATES.idle;
    const k = reduced ? 1 : 1 - Math.pow(.06, dt / 1000);
    Object.keys(target).forEach(key => { cur[key] += (target[key] - cur[key]) * k; });
    const th = THEMES[themeName] || THEMES.cover;
    const ck = reduced ? 1 : 1 - Math.pow(.12, dt / 1000);
    col.shell.lerp(new THREE.Color(th.shell), ck);
    col.metal.lerp(new THREE.Color(th.metal), ck);
    col.inner.lerp(new THREE.Color(th.inner), ck);
    col.glow.lerp(new THREE.Color(th.glow), ck);
    const tint = STATE_TINT[stateName];
    if (tint) {
      col.glow.lerp(new THREE.Color(tint), stateName === 'idle' ? .28 : .58);
      if (stateName === 'thinking' || stateName === 'discovery') col.metal.lerp(new THREE.Color(tint), .14);
    }
    shell.material.color.copy(col.shell);
    core.material.color.copy(col.inner);
    core.material.emissive.copy(col.glow);
    core.material.emissiveIntensity = cur.glow * (stateName === 'discovery' ? 1.1 : .62);
    if (motes) motes.material.color.copy(col.glow);

    const t = reduced ? 0 : now * .001;
    const breath = 1 + Math.sin(t * .78) * cur.breath;
    const gather = 1 - cur.gather;
    shell.scale.setScalar(breath);
    core.rotation.y += dt * cur.spin * 2.1;
    core.rotation.x += dt * cur.spin * .6;
    core.scale.setScalar(1 + Math.sin(t * 1.13 + 1) * .035);
    shards.forEach((m, i) => {
      const u = m.userData;
      const rr = (1.22 + (i % 4) * .075) * (1 + (gather - 1) * .5);
      m.position.set(u.dir.x * rr, u.dir.y * rr, u.dir.z * rr);
      if (!reduced) {
        m.position.x += Math.sin(t * .43 + u.phase) * .035;
        m.position.y += Math.cos(t * .37 + u.phase) * .035;
        m.rotation.y += dt * u.spin * (stateName === 'thinking' ? 2.6 : 1);
        m.rotation.x += dt * u.spin * .35;
      }
      m.material.color.copy(i % 3 === 1 ? col.shell : col.metal);
      if (m.material.opacity !== undefined) m.material.opacity = (i % 3 === 1 ? .86 : .79) + Math.sin(t * .9 + u.phase) * .06;
    });
    if (shardLines) shardLines.material.opacity = .07 + cur.glow * .07;
    if (motes) { motes.rotation.y = t * .035; motes.material.opacity = .24 + cur.glow * .18; }
    group.rotation.y = reduced ? .12 : Math.sin(t * .17) * .16 + .12;
    group.position.y = reduced ? 0 : Math.sin(t * .62) * .045;
    renderer.render(scene, camera);
  }

  function start() {
    if (!raf && mount && renderer) { last = 0; raf = requestAnimationFrame(frame); }
  }

  return {
    supported: function() {
      if (reduced) return false;
      try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
      catch (e) { return false; }
    },
    mount: function(el, opts) {
      if (!el) return;
      opts = opts || {};
      this.unmount();
      mount = el;
      themeName = opts.theme || themeName;
      stateName = opts.state || stateName;
      if (!init()) { fallback(el); return; }
      el.classList.add('v91-nova-host');
      el.appendChild(renderer.domElement);
      resize();
      if (ro) ro.disconnect();
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(el); }
      else window.addEventListener('resize', resize);
      start();
    },
    unmount: function() {
      if (mount) mount.classList.remove('v91-nova-host');
      if (ro) { ro.disconnect(); ro = null; }
      else window.removeEventListener('resize', resize);
      if (renderer && renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      mount = null;
    },
    state: function(n) {
      if (!STATES[n]) return;
      stateName = n; pulseUntil = 0;
    },
    theme: function(n) { if (THEMES[n]) themeName = n; },
    pulse: function(n, ms) {
      pulseBack = stateName; stateName = n || 'discovery';
      pulseUntil = performance.now() + (ms || 1600);
    },
    fallback: fallback,
    dispose: function() {
      alive = false; if (raf) cancelAnimationFrame(raf);
      this.unmount();
      if (renderer) { if (renderer.forceContextLoss) renderer.forceContextLoss(); renderer.dispose(); renderer = null; }
      if (envRT) { envRT.dispose(); envRT = null; }
    }
  };
}
