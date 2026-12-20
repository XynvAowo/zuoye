# FUTURE ARCHAEOLOGY BUREAU / V10.1 — REFINED EXPERIENCE

This is a zero-framework static site. No build step, no package install, no external CDN.
The V10 source was backed up to `.workbuddy/backups/v101-pre-20261130/` before any change.

## Local startup (required)

Do **not** double-click `index.html`. `file://` pages cannot reliably load ES modules,
`GLTFLoader` GLBs, or module import maps; the model canvas will stay empty and the browser
will report opaque CORS/security errors. Always serve the folder over HTTP.

- **Windows:** double-click `start-local.bat`, or run `py -3 -m http.server 4173 --bind 127.0.0.1`
- **macOS / Linux:** run `./start-local.sh`, or `python3 -m http.server 4173 --bind 127.0.0.1`
- Open <http://127.0.0.1:4173/#/start>. Press Ctrl+C to stop the server.

For GitHub Pages subdirectory deployment, copy the whole folder into the repository
subdirectory. All Three.js, GLB, scene and preview URLs are relative to the document, and
the import map uses `./assets/...`, so no absolute local paths are involved.

## What caused the intermittent blank models

The GLB files themselves are valid: all five are glTF 2.0, version 2, with one embedded BIN
chunk, no external buffer/image URIs, and valid mesh/node graphs. The failures were in code:

1. **Init failure handler was itself broken.** `createTerminal()` called `renderFailure()`
   before `api` had been assigned; its RETRY/REINIT handlers dereferenced `undefined`.
   V10.1 uses a callable inert API and an application-level recovery callback.
2. **A stale request could leave a Promise pending forever.** Some expired error callbacks
   returned without settling `done()`. Every request now has a unique token and a single
   `finish()` that always resolves with `{ok, artifactId, token, reason}`.
3. **Model graphs could accumulate.** `reload()`/context restore called `loadModel()` again
   without clearing the previous `objectRoot`, `partMeshes` or `groups`. All loading paths now
   share one atomic `replaceModel()`; the old graph is disposed only after the new GLB has
   been parsed and validated.
4. **READY was announced before anything was drawn.** V10.1 requires a valid bounding box,
   at least one mesh, valid canvas dimensions, a working camera, and a *successful actual
   render with triangles* before emitting READY. Render exceptions are captured.
5. **Switch animation could hide a surviving model.** The old shrink-to-near-zero animation
   was applied to the currently mounted model during a request. The old model now stays
   visible while the next GLB loads; failure leaves it in place with an honest failure panel.
6. **Cover renderer was permanently destroyed on route change.** The cover bridge disposed
   the implementation and could not recreate it. V10.1 recreates a fresh cover on return.

## Fixes and changes

- `assets/js/v8-terminal.js` — rewritten loader state machine:
  `REQUESTING → PARSING → PREPARING → FIRST_FRAME → READY`, request/switch tokens, 12s timeout,
  structured results, atomic replacement, staged status, safe failure panel, context-loss
  rebuild, full disposal.
- `assets/js/v8-app.js` — one `commitArtifact()` for every real model success (initial load,
  switch, retry, restore), part index rebuilt from the active artifact, delegated events,
  simplified terminal, three-stage NOVA prologue, model-preview catalogue.
- `assets/js/v91-cover.js` / `v91-cover-impl.js` — recreatable cover, stopped RAF when
  unmounted, explicit GPU resource disposal.
- `assets/js/nova-3d.js` — inner/outer node shells, irregular wireframe, LOD for small mounts.
- `assets/js/data.js` — unified TWS earbuds, paper-edge photo and letter/paper glyphs.
- `assets/css/v10.css` — V10.1 palette, prologue stage, quiet terminal console, catalogue
  previews and responsive/reduced-motion rules (no new override file added).
- `assets/object-previews/*.webp` — five neutral-studio thumbnails rendered from real 3D
  geometry with the same camera/light rig. The audio thumbnail shows the true-wireless
  case and buds from the detail module, because the original GLB is an over-ear study.

### Buttons removed / merged

Removed from the main terminal: `ROTATE`, `ZOOM`, `ORBIT`, `REINITIALIZE`, `INVESTIGATION`,
`DIALOGUE`, `ARCHIVE INDEX` (top), duplicated `ALL FILES`, previous/next vantage arrows,
and the long shortcut strip. Rotation is drag, zoom is wheel/pinch. `FLIP` and four vantages
live under `VIEW`. Auto orbit, complete index, keyboard help, reduced motion, report and
replay links live under `MORE`. `STUDIO / DARKROOM` is a single icon control. Console:
`EXPLODE / VIEW / RESET / TIME LENS`.

### Prologue data

Stage 1 — confirm signal (A/B/C) with three distinct replies.
Stage 2 — research perspective (A/B/C/D) with four distinct replies.
Stage 3 — invite co-researcher (begin / equipment briefing).
Choices are saved in `localStorage` as `v8Prologue.connectionResponse`,
`initialResearchPerspective`, `tutorialPreference`, `role`, `stage`, and the perspective is
quoted in FIELD NOTES. They never restrict artifact order. REPLAY in the archive restarts
the prologue without clearing research records.

## Verification

Automated Chrome harness: `.workbuddy/tmp/v101-tools/v101-test.js`.
Screenshots and results: `.workbuddy/backups/v101-final-20261130/`.
Final run: **165 passed / 0 failed**, **75/75** time-lens hotspots discovered,
five real GLB models rendered and captured, 32+ artifact switches, aborted GLB
failure + retry, WebGL context loss/restore, lens open/close, 1600×1000 / 1440×900 /
1024×768 / 768×1024 / 390×844 viewports. The single console error is the deliberately
aborted GLB request from the failure-injection test. Additional targeted tests covered
WebGL init failure (panel + retry + archive link, zero JS errors) and leaving the terminal
during an in-flight GLB request (zero renderers/canvases leaked, zero JS errors).

## Known limitations

- No pixel-identical clone of the reference sites; the visual language is a unified original
  composition informed by OHM TAPE / Shopify Editions / Interactive Fragments.
- The supplied `earbuds.glb` depicts over-ear headphones, not a true-wireless set. The
  catalogue preview uses the TWS companion geometry; the interactive model still shows the
  original GLB plus the optional schematic case. This is documented, not disguised.
- Interior structures are schematic additions, not a teardown of a real manufactured device.
- Browser testing was performed in desktop Chrome; other engines were not smoke-tested.
