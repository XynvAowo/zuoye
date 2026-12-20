/* ==========================================================================
   FAB / V12 interaction layer
   Rhine Lab : one pointer-driven parallax field, no competing loops
   STRATA    : spatial shelf focus / hover depth, state-preserving selection
   Astra     : staged avionics transitions, reduced-motion aware

   Deliberately additive: never replaces the existing renderer, router,
   scroll-continuity logic or NOVA component.
   ========================================================================== */
(function(){
  "use strict";
  window.FAB=window.FAB||{};
  var reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- one pointer field for the whole experience -----------------------
     Values are written straight to CSS custom properties; the existing cover
     layers already transition on transform. No competing rAF loop is created. */
  var bound=false, last=0;
  function onPointer(e){
    var now=Date.now(); if(now-last<16) return; last=now;
    var cover=document.getElementById("v91-cover");
    if(!cover||reduced) return;
    var x=Math.max(-1,Math.min(1,e.clientX/window.innerWidth*2-1));
    var y=Math.max(-1,Math.min(1,e.clientY/window.innerHeight*2-1));
    cover.style.setProperty("--pc-x",x.toFixed(3));
    cover.style.setProperty("--pc-y",y.toFixed(3));
  }
  function bindPointer(){
    if(bound) return; bound=true;
    window.addEventListener("pointermove",onPointer,{passive:true});
  }

  /* ---- spatial shelf : STRATA-style focus before the scene cut ---------- */
  var shelfBound=new WeakSet(), focusTimer=0;
  function bindShelf(){
    var grid=document.querySelector(".v10-archive-grid");
    if(!grid||shelfBound.has(grid)) return;
    shelfBound.add(grid);
    grid.classList.add("v12-shelf");
    grid.querySelectorAll(".v10-archive-card").forEach(function(card){
      card.setAttribute("tabindex","0");
      card.addEventListener("focus",function(){ card.classList.add("v12-focus"); });
      card.addEventListener("blur",function(){ card.classList.remove("v12-focus"); });
      card.addEventListener("click",function(){
        /* focus the chosen box for one beat while the transition slices run;
           navigation itself is left untouched so routes/scroll stay intact. */
        clearTimeout(focusTimer);
        card.classList.add("v12-focus");
        focusTimer=setTimeout(function(){ card.classList.remove("v12-focus"); },640);
        if(FAB.nova3d&&FAB.nova3d.state) FAB.nova3d.state("discovery");
      });
      card.addEventListener("keydown",function(e){
        if(e.key==="Enter"||e.key===" "){ e.preventDefault(); card.click(); }
      });
    });
  }

  /* ---- staged workbench reveal (Astra pacing, CSS-driven) --------------- */
  function revealPage(){
    var page=document.getElementById("page");
    if(!page||reduced) return;
    page.classList.remove("v12-enter");
    /* force reflow so the reveal replays on each chapter cut */
    void page.offsetWidth;
    page.classList.add("v12-enter");
  }

  function enhance(){
    bindPointer(); bindShelf(); revealPage();
  }

  /* hook after every render without touching the renderer contract */
  document.addEventListener("DOMContentLoaded",function(){
    enhance();
    var host=document.getElementById("page");
    if(host&&window.MutationObserver){
      new MutationObserver(function(){ enhance(); })
        .observe(host,{childList:true,subtree:false});
    }
  });

  FAB.v12={
    version:"12.0.0",
    motion:{micro:200,panel:340,archive:560,scene:820},
    lensDebug:function(on){ return FAB.v12LensDebug?FAB.v12LensDebug(on):false; },
    diag:function(){
      var spots=document.querySelectorAll(".v102-spot");
      return {
        version:FAB.v12.version,
        reduced:!!reduced,
        shelf:!!document.querySelector(".v10-archive-grid.v12-shelf"),
        coverParallax:!!document.getElementById("v91-cover"),
        markers:spots.length,
        markerStates:Array.prototype.map.call(spots,function(e){return e.dataset.state||"-";}),
        novaCanvases:document.querySelectorAll(".v91-nova-canvas").length,
        lens:FAB.v9LensDebug?FAB.v9LensDebug():null
      };
    }
  };
})();
