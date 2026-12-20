/* FAB / V10.1 cover-space bridge.
   A disposed cover can be recreated; leaving the start route must stop its
   render loop but must not permanently destroy the factory. */
(function () {
  "use strict";
  var FAB = window.FAB || (window.FAB = {});
  var mod = null, impl = null, failed = false;
  var el = null, imgs = [], p = 0, pending = false;

  function ensureImpl(){
    if(impl || failed || pending || !mod) return;
    pending=true;
    try{
      impl=mod.createCover();
      impl.progress(p);
      if(el) impl.mount(el,imgs);
    }catch(e){ failed=true; if(el) el.classList.add('v91-cover-static'); }
    pending=false;
  }
  function run(fn){ ensureImpl(); if(impl){ try{ fn(impl); }catch(e){} } }

  FAB.cover3d = {
    ready: function () { return !!impl; },
    mount: function (node, images) {
      el = node; imgs = images || [];
      /* A previous visit may have released the renderer: build a fresh one. */
      if(impl && impl.isDisposed && impl.isDisposed()) impl = null;
      run(function (i) { i.mount(el, imgs); });
    },
    unmount: function () {
      if(el) el.classList.remove('v91-cover-static');
      if(impl) { impl.unmount(); impl = null; }
      el = null;
    },
    pointer: function (x, y) { run(function (i) { i.pointer(x, y); }); },
    diag: function () { try { return impl && impl.diag ? impl.diag() : null; } catch (e) { return null; } },
    progress: function (v) { p = v; run(function (i) { i.progress(v); }); },
    dispose: function () {
      if(impl){ try{ impl.dispose(); }catch(e){} impl = null; }
      if(el) el.classList.remove('v91-cover-static');
      el = null;
    }
  };

  import('./v91-cover-impl.js').then(function (m) {
    mod = m;
    ensureImpl();
  }).catch(function () { failed = true; queueMicrotask(function(){ if(el) el.classList.add('v91-cover-static'); }); });
})();
