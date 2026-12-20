/* ============================================================
   FAB / V10 — NOVA DIGITAL CONSCIOUSNESS
   A single lightweight Canvas 2D renderer with 3-D projection.
   Layers: point-cloud core / deforming wireframe / data slices /
   signal orbits. No WebGL context is consumed: the artifact
   terminal keeps exclusive access to the GPU.
   ============================================================ */
(function () {
  "use strict";
  var FAB = window.FAB || (window.FAB = {});
  var TAU = Math.PI * 2;

  /* V11.1 — one spectral system. Every chapter renders THIS sculpture;
     only state and palette change. No chapter-specific character art. */
  var PALETTES = {
    cover:    { node:[200,232,244], hot:[245,252,255], line:[103,139,255], slice:[103,220,229], glow:[99,139,255] },
    digital:  { node:[200,232,244], hot:[245,252,255], line:[103,139,255], slice:[103,220,229], glow:[99,139,255] },
    connecting:{node:[210,238,250], hot:[255,255,255], line:[163,139,255], slice:[103,220,229], glow:[99,139,255] },
    warm:     { node:[188,218,232], hot:[244,250,255], line:[99,139,255], slice:[103,220,229], glow:[99,139,255] },
    archive:  { node:[188,218,232], hot:[244,250,255], line:[99,139,255], slice:[163,139,255], glow:[103,220,229] },
    terminal: { node:[202,222,232], hot:[245,251,255], line:[103,220,229], slice:[163,139,255], glow:[103,220,229] },
    final:    { node:[198,222,235], hot:[248,247,240], line:[163,139,255], slice:[213,164,119], glow:[103,220,229] },
    farewell: { node:[210,232,238], hot:[255,250,242], line:[103,220,229], slice:[213,164,119], glow:[163,139,255] }
  };
  var STATE_SPEED = {
    idle:.45, connecting:1.7, listening:.22, thinking:1.05,
    speaking:.72, discovery:1.55, reflection:.25, archiving:.5, formation:.9,
    farewell:.32
  };

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function fract(x) { return x - Math.floor(x); }
  function hash(n) { return fract(Math.sin(n * 127.1 + 311.7) * 43758.5453); }

  /* ----------------------------- geometry ----------------------------- */
  var COUNT = 230;
  var nodes = [];
  for (var i = 0; i < COUNT; i++) {
    var u = hash(i + 1), v = hash(i + 91), w = hash(i + 411);
    var phi = Math.acos(2 * u - 1), theta = TAU * v;
    var radius = .72 + .3 * Math.pow(w, 1.7);
    nodes.push({
      x: Math.sin(phi) * Math.cos(theta) * radius,
      y: Math.cos(phi) * radius,
      z: Math.sin(phi) * Math.sin(theta) * radius,
      seed: w, size: .5 + hash(i + 731) * 1.25, band: i % 7
    });
  }
  /* Icosahedral wireframe, deformed every frame. */
  var PHI = (1 + Math.sqrt(5)) / 2;
  var rawVerts = [
    [-1,PHI,0],[1,PHI,0],[-1,-PHI,0],[1,-PHI,0],
    [0,-1,PHI],[0,1,PHI],[0,-1,-PHI],[0,1,-PHI],
    [PHI,0,-1],[PHI,0,1],[-PHI,0,-1],[-PHI,0,1]
  ].map(function (p) {
    var l = Math.sqrt(p[0]*p[0]+p[1]*p[1]+p[2]*p[2]);
    return [p[0]/l*.94, p[1]/l*.94, p[2]/l*.94];
  });
  var rawEdges = [];
  var edgeSeen = {};
  for (var a = 0; a < rawVerts.length; a++) {
    for (var b = a + 1; b < rawVerts.length; b++) {
      var d = Math.hypot(rawVerts[a][0]-rawVerts[b][0], rawVerts[a][1]-rawVerts[b][1], rawVerts[a][2]-rawVerts[b][2]);
      if (d < 1.22) { var k = a+"-"+b; if(!edgeSeen[k]){ edgeSeen[k]=1; rawEdges.push([a,b,d]); } }
    }
  }
  var verts = rawVerts.map(function (v) { return v.slice(); });

  /* ----------------------------- runtime ----------------------------- */
  var canvas = null, ctx = null, host = null, ro = null, raf = 0;
  var theme = "cover", state = "idle", pulseState = null, pulseUntil = 0;
  var formation = -1, blend = 1, last = 0, clock = 0, frames = 0, alive = true;
  var pointer = { x:0, y:0, tx:0, ty:0 };
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var w = 200, h = 200, dpr = 1;

  function palette() { return PALETTES[theme] || PALETTES.cover; }
  function activeState() {
    if (pulseState && performance.now() < pulseUntil) return pulseState;
    if (state === "formation") return "formation";
    return state;
  }
  function resize() {
    if (!host || !canvas) return;
    var r = host.getBoundingClientRect();
    w = Math.max(24, r.width || 120); h = Math.max(24, r.height || 120);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function project(p, scale, cx, cy) {
    var depth = 3.15;
    var z = depth / Math.max(.25, depth - p[2]);
    return [cx + p[0] * scale * z * (1 + pointer.x * .035),
            cy + p[1] * scale * z * (1 + pointer.y * .035), z];
  }
  function rot(p, ax, ay) {
    var cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    var x = p[0]*cy + p[2]*sy, z = -p[0]*sy + p[2]*cy;
    var y = p[1]*cx - z*sx; z = p[1]*sx + z*cx;
    return [x,y,z];
  }

  function frame(now) {
    if (!alive || !ctx) return;
    var dt = Math.min(48, now - (last || now)); last = now;
    var st = activeState();
    var speed = STATE_SPEED[st] || .45;
    clock += dt * .001 * speed * (reduced ? .28 : 1);
    frames++;
    blend += (1 - blend) * Math.min(1, dt / 260);
    pointer.x += (pointer.tx - pointer.x) * .06;
    pointer.y += (pointer.ty - pointer.y) * .06;

    var P = palette();
    ctx.clearRect(0, 0, w, h);
    var cx = w * .5 + pointer.x * 5, cy = h * .5 + pointer.y * 4;
    var scale = Math.min(w, h) * .31;
    var ax = -.16 + Math.sin(clock * .43) * .15 + pointer.y * .12;
    var ay = clock * .62 + pointer.x * .18;
    var form = formation >= 0 ? formation : (st === "connecting" ? Math.min(1, clock / 2.4) : 1);
    var breathe = 1 + Math.sin(clock * 1.4) * (st === "reflection" || st === "farewell" ? .012 : .035);
    /* farewell: the same sculpture gathers, then settles back into a calm orbit */
    var farewellPhase = st === "farewell" ? (Math.sin(clock * .55) * .5 + .5) : 0;
    var spread = st === "archiving" ? .82 : (st === "farewell" ? 1 - .22 * farewellPhase : 1);
    var hot = st === "discovery" ? 1 : (st === "speaking" ? .72 : (st === "farewell" ? .58 : .5));

    /* --- ambient halo --- */
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.85);
    g.addColorStop(0, rgba(P.glow, .17 * form));
    g.addColorStop(.55, rgba(P.glow, .06 * form));
    g.addColorStop(1, rgba(P.glow, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    /* --- data slices: transparent grids passing through the core --- */
    var sliceCount = st === "thinking" || st === "connecting" ? 5 : 3;
    for (var s = 0; s < sliceCount; s++) {
      var yy = Math.sin(clock * .34 + s * 2.1) * .58;
      var tilt = Math.sin(clock * .22 + s) * .32;
      var sa = st === "thinking" ? clock * .8 + s : s * 1.7;
      ctx.save(); ctx.translate(cx, cy + yy * scale); ctx.rotate(tilt);
      ctx.strokeStyle = rgba(P.slice, .055 * form * (st === "thinking" ? 1.7 : 1));
      ctx.lineWidth = .7;
      var rx = scale * (.92 + Math.sin(clock + s) * .06), ry = scale * .24;
      for (var q = 0; q < 4; q++) {
        var off = (q - 1.5) * scale * .19;
        ctx.beginPath();
        ctx.ellipse(Math.cos(sa) * off, Math.sin(sa) * off * .4, rx * (1 - q * .1), ry, sa, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* --- wireframe: deforming, incomplete until the connection forms --- */
    for (var v = 0; v < rawVerts.length; v++) {
      var rv = rawVerts[v];
      var wobble = 1 + Math.sin(clock * 1.1 + v * 1.77) * (st === "thinking" ? .11 : .04);
      var p0 = [rv[0]*wobble, rv[1]*wobble, rv[2]*wobble];
      verts[v] = rot(p0, ax, ay);
    }
    var wireAlpha = (st === "reflection" ? .12 : .32) * form;
    var lod = (w < 130 || h < 130) ? 3 : (w < 280 ? 2 : 1);
    for (var e = 0; e < rawEdges.length; e++) {
      if(lod>1 && e%lod) continue;
      var edge = rawEdges[e];
      var vis = form > (edge[1] * .38);
      if (!vis) continue;
      var edgeWarp = 1 + Math.sin(clock * .83 + e * 2.37) * (st === "thinking" ? .075 : .028);
      var A = project(verts[edge[0]].map(function(v){return v*edgeWarp;}), scale, cx, cy);
      var B = project(verts[edge[1]].map(function(v){return v*edgeWarp;}), scale, cx, cy);
      var dep = (A[2] + B[2]) * .5;
      ctx.strokeStyle = rgba(P.line, wireAlpha * Math.min(1, dep * .55));
      ctx.lineWidth = .62;
      ctx.beginPath(); ctx.moveTo(A[0],A[1]); ctx.lineTo(B[0],B[1]); ctx.stroke();
    }

    /* --- point-cloud core --- */
    var corePulse = st === "speaking" ? (1 + Math.sin(clock * 7) * .045) : 1;
    for (var i = 0; i < nodes.length; i++) {
      if(lod>1 && i%lod) continue;
      var n = nodes[i];
      var r = Math.sqrt(n.x*n.x + n.y*n.y + n.z*n.z) * breathe * corePulse * spread;
      var conv = st === "connecting" ? (.35 + .65 * form) : 1;
      /* band 0 forms a sparse inner shell, giving the sculpture real depth */
      var shell = (n.band === 0) ? (.62 + Math.sin(clock * .7 + i) * .035) : 1;
      var pos = rot([n.x * conv * shell, n.y * conv * shell, n.z * conv * shell], ax + (n.band===0?.35:0), ay - (n.band===0?.22:0));
      var pr = project(pos, scale, cx, cy);
      var alpha = (.34 + .55 * pr[2] * .5) * form;
      if (st === "listening") alpha *= .72;
      if (st === "discovery" && n.band < 3) alpha *= 1.9;
      if (st === "farewell" && n.band < 3) alpha *= 1.35 + farewellPhase * .5;
      if (n.band === 0) alpha *= st === "archiving" ? 1.5 : 1.18;
      var size = n.size * Math.min(1.6, pr[2]) * .95;
      if (size < .28) continue;
      ctx.fillStyle = rgba((n.band === 0 || st === "discovery") ? P.hot : P.node, Math.min(.95, alpha));
      ctx.beginPath(); ctx.arc(pr[0], pr[1], size, 0, TAU); ctx.fill();
    }

    /* --- signal orbits: sparse travelling nodes + connecting traces --- */
    var orbitCount = st === "discovery" ? 5 : 3;
    for (var o = 0; o < orbitCount; o++) {
      var t = clock * (.55 + o * .13) + o * 2.1;
      var R = scale * (1.05 + .13 * Math.sin(t * .7));
      var x1 = cx + Math.cos(t) * R, y1 = cy + Math.sin(t) * R * .34;
      var x2 = cx + Math.cos(t + .38) * R, y2 = cy + Math.sin(t + .38) * R * .34;
      ctx.strokeStyle = rgba(P.glow, (.12 + .12 * hot) * form);
      ctx.lineWidth = .8;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      ctx.fillStyle = rgba(P.hot, .7 * form);
      ctx.beginPath(); ctx.arc(x2, y2, 1.5, 0, TAU); ctx.fill();
    }

    /* --- scan line / discovery flash --- */
    if (st === "discovery" || st === "thinking" || st === "connecting") {
      var ly = cy + Math.sin(clock * 1.9) * scale * .85;
      var lg = ctx.createLinearGradient(cx - scale, ly, cx + scale, ly);
      lg.addColorStop(0, rgba(P.glow, 0));
      lg.addColorStop(.5, rgba(P.glow, .3 * form));
      lg.addColorStop(1, rgba(P.glow, 0));
      ctx.fillStyle = lg; ctx.fillRect(cx - scale, ly, scale * 2, 1);
    }

    /* --- formation reticle --- */
    if (st === "formation" && formation >= 0) {
      ctx.strokeStyle = rgba(P.hot, .34);
      ctx.lineWidth = .8;
      var rr = scale * (1.5 - formation * .55);
      ctx.beginPath(); ctx.arc(cx, cy, rr, -Math.PI/2, -Math.PI/2 + TAU * formation); ctx.stroke();
      ctx.fillStyle = rgba(P.hot, .75);
      ctx.font = "9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("SIGNAL " + Math.round(formation * 100) + "%", cx, cy + scale * 1.72);
    }
    raf = requestAnimationFrame(frame);
  }

  function ensureCanvas(el) {
    if (!el) return;
    if (host === el && canvas && canvas.parentNode === el) { resize(); return; }
    host = el;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "v91-nova-canvas";
      canvas.setAttribute("aria-hidden", "true");
      ctx = canvas.getContext("2d");
      if (!ctx) return;
    }
    el.querySelectorAll(".v91-nova-fallback").forEach(function (n) { n.remove(); });
    if (canvas.parentNode !== el) el.appendChild(canvas);
    resize();
    if (ro) { ro.disconnect(); ro = null; }
    if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(resize); ro.observe(el); }
    else window.addEventListener("resize", resize);
    blend = 0;
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }

  var api = {
    ready: function () { return !!ctx; },
    /* Single source of NOVA markup. Every route uses this mount point so the
       digital consciousness is literally the same renderer everywhere. */
    markup: function (kind, novaState) {
      return '<div class="v91-nova-portrait" data-nova="' + (kind || "dialogue") +
        '" data-state="' + (novaState || "idle") + '" aria-hidden="true"></div>';
    },
    mount: function (el, opts) {
      opts = opts || {};
      if (opts.theme) theme = opts.theme;
      if (opts.state) state = opts.state;
      if (opts.formation != null) formation = Math.max(0, Math.min(1, opts.formation));
      else formation = -1;
      ensureCanvas(el);
    },
    unmount: function (el) {
      if (el && host && el !== host) return;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      if (ro) { ro.disconnect(); ro = null; }
      else window.removeEventListener("resize", resize);
      host = null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    state: function (n) { if (!n) return; state = n; if (n !== "connecting" && n !== "formation") formation = -1; },
    theme: function (n) { if (n) theme = n; },
    pointer: function (x, y) { pointer.tx = Math.max(-1, Math.min(1, x || 0)); pointer.ty = Math.max(-1, Math.min(1, y || 0)); },
    /* 0..1: used by THE MEMORY CONNECTION to assemble NOVA on screen. */
    formation: function (p) { formation = Math.max(0, Math.min(1, Number(p) || 0)); state = "formation"; },
    pulse: function (n, ms) { pulseState = n; pulseUntil = performance.now() + (ms || 1000); },
    fallback: function () { /* Canvas 2D is the fallback; nothing else is needed. */ },
    stats: function () { return { frames: frames, state: activeState(), theme: theme, canvas: !!canvas, webgl: false }; },
    dispose: function () { alive = false; api.unmount(); }
  };
  FAB.nova3d = api;
  /* The old WebGL implementation may have been loaded in cached sessions. */
  if (FAB.__nova3dWebGL) FAB.__nova3dWebGL.dispose && FAB.__nova3dWebGL.dispose();
})();
