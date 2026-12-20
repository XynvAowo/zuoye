# FUTURE ARCHAEOLOGY BUREAU / V10.2 — UNIFIED ARCHIVE

This is a zero-framework static site. No build step, no package install, no external CDN.
The V10.1 source was backed up to `.workbuddy/backups/v102-pre-20261130/` before any change.

## Local startup

Do **not** double-click `index.html`. `file://` pages cannot reliably load ES modules,
`GLTFLoader` GLBs, or the import map; the model canvas will stay empty and the browser
reports opaque CORS/security errors. Always serve the folder over HTTP.

- Windows: double-click `start-local.bat`
- macOS / Linux: `./start-local.sh`
- either: `python3 -m http.server 4173 --bind 127.0.0.1`
- open <http://127.0.0.1:4173/#/start>

All asset URLs are relative and the import map uses `./assets/...`, so a GitHub Pages
subdirectory deployment works unchanged.

## What changed in V10.2

### 1. Time lens — progressive spatial hints (75 hotspots preserved)

`assets/js/v8-app.js` now creates one marker per undiscovered hotspot in the active scene.
Markers use the **same** `spotScreen()` cover-fit transform as the dwell trigger, so a glow
is always exactly over the object that will produce NOVA's thought.

- Undiscovered: 4–5px warm-gold dot, fine cross, faint scale ring; ~24% base opacity,
  slow breathing, no large buttons, no dialogue before trigger.
- Approaching (within 1–1.85 trigger radii): `--prox` raises brightness/scale, marker turns
  ice-blue, lens rim enters `sensing`, NOVA switches to `listening`, and a small cue reads
  `SIGNAL DETECTED / 检测到记忆信号 · 继续靠近并停留`. Still no full answer.
- Inside trigger radius: `OBSERVATION AVAILABLE · 发现可观察细节`, then the original 380 ms
  dwell grants the full, untruncated NOVA observation. NOVA pulses `discovery`.
- Found: stable teal archive tick + small ID, no breathing; re-reading is unlimited and
  never increases the discovered count.
- Idle assist: after ~11 s without progress, one undiscovered marker gets a gentle pulse and
  a scene-relevant NOVA hint. `辅助提示 / ON` toggles it off; the preference is saved to
  localStorage and never unlocks answers.
- The cue is clamped to the stage so it never gets hidden behind the dossier sheet.

### 2. No display platform under the 3D artifact

`assets/js/v8-terminal.js`: removed the `PlaneGeometry(30,30)` floor, the `GridHelper` and
their per-frame color animation. The model now floats in one continuous dark space. A single
**unbounded radial-alpha plane** sits just below each artifact's own bounding box; alpha
reaches exactly zero at the edges, so there is no circular stage, pedestal, grid or floor
horizon. The plane is disposed with the renderer.

`FAB.terminalDiag.inspectScene()` exposes the live scene at runtime so the acceptance harness
can verify there is no `GridHelper`/platform geometry, not just trust a source-code claim.

### 3. OHM TAPE-style observation refinements

- STUDIO and DARKROOM are now two lighting/exposure states of the **same graphite space**
  (`#242925` → `#101412`) instead of bright grey versus black.
- Per-artifact default framing (`FRAMING`): the phone is head-on, earbuds/takeout are raised
  three-quarter views, and the flat photo/letter get a steeper angle so their face stays
  readable instead of collapsing into an edge.
- Full explode pulls the camera back 24% automatically so the widened silhouette stays in frame.
- Model, lighting, camera and ghost-material changes still flow through the V10.1 atomic
  load/READY state machine; no loading guarantee was relaxed.

### 4. Shopify-like cover with a MEMORY CORE

`assets/js/v91-cover-impl.js` adds a central MEMORY CORE: nested icosa/octa wireframes, a warm
inner seed, five miniature artifact fragments (phone slab, bud, container, print, sheet) and
fine links, each rotating at a different rate. On `BEGIN EXPLORATION` the core calls
`dissolve()`, opening outward as the connection stream assembles NOVA; replaying the cover
calls `assemble()`. It is one WebGL renderer, cleaned up on route exit.

`assets/js/v8-app.js` adds foreground/mid/background typography layers — a ghost `2026`, a
`MEMORY CORE / 记忆核心` label with a leader line, a vertical `来自未来的对话` rail — without
covering the title or the start button.

### 5. One dark visual system everywhere

`assets/css/v10.css` ends with a V10.2 layer that remaps design-system, v4 and v5 color tokens
(`--paper`, `--v4-paper`, `--p-paper`, etc.) so the archive, observation, report, final archive
and inherited pages all live in `#101412 / #1D2220 / #303632`. Warm paper survives only as a
**local material** inside the terminal dossier sheet, photographs and letters — never as a
page background. Top bar, side bar, bottom bar and the ambient layer were overridden with
`!important` because older layers used route-specific light backgrounds.

The five `assets/object-previews/*.webp` thumbnails were re-rendered from the real GLBs on the
same dark graphite studio rig (no floor plane, stronger front/rim light) so the catalogue no
longer shows light squares against dark cards. Lifestyle scene photos appear only inside the
time lens.

### Preserved

All V10.1 functions remain: independent cover, connection animation, three-stage NOVA
prologue with saved choices, dynamic Canvas NOVA, five free-switching GLBs, explode/reassemble,
archive–model linkage, 75 spatial lens observations, research progress and final report,
model retry/diagnostics and WebGL context recovery.

## Verification

Automated real-Chrome harness: `.workbuddy/tmp/v102-tools/v102-test.js`
(copied to `.workbuddy/backups/v102-final-20261130/browser-test.js`).
Screenshots and `test-results.json`: `.workbuddy/backups/v102-final-20261130/`.

Covered: first loads, five models, refresh, re-entry, A→B→A, 32+ rapid switches, aborted GLB
failure/retry, WebGL context loss/restore, lens hover/proximity/dwell/found markers, all 75
hotspots, explode/view/reset, object index, prologue choices, dark theme computed colors,
report, and 1600/1440/1024/768/390 viewports.

Final result: **171 passed / 0 failed**, **75/75 hotspots**. 36 real-browser screenshots are in
`.workbuddy/backups/v102-final-20261130/screenshots/`. The single console error in
`test-results.json` is the deliberately aborted GLB request used to verify the retry path.

## Known limitations

- The source `earbuds.glb` remains an over-ear headphone study. The catalogue thumbnail shows
  the true-wireless companion rendered from real geometry, but the interactive terminal keeps
  the original GLB plus the optional dossier enhancement.
- Internal components in exploded view are schematic, not manufacturer-accurate teardowns.
- Visual acceptance used headless Chrome on Windows with software WebGL; Safari, Firefox and
  physical mobile GPUs were not tested.
- Dribbble reference pages could not be loaded directly in this environment; the interactive
  fragments language was interpreted from the provided brief and the existing local design.
