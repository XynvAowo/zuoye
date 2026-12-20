/* ============================================================
   FAB / APPLICATION — routing, state, interactions
   ============================================================ */
(function(){
  "use strict";

  var STORE_KEY = "fab-archive-state-v1";
  var ALL_IDS = FAB.artifacts.map(function(a){return a.id;});

  var defaultState = function(){
    return {
      started:false,
      completed:[],
      notes:{},
      obs:{id:"phone",side:"a"},
      /* V11.1 — genuine five-level answers: -2 -1 0 +1 +2.
         Zero is a stored answer, never treated as empty. */
      obsChoices:{},
      observedStates:[],
      lensFound:{},
      /* V5: one investigation chapter per artifact */
      chapters:{},
      directions:[],
      report:{observation:"",thinking:"",question:"",future:""},
      submitted:false,
      /* NOVA v4: full conversation + branching story state */
      story:(FAB.v4&&FAB.v4.story.default)?FAB.v4.story.default():null,
      novaChat:[],
      novaPhase:"analysis",
      novaRound:0,
      novaAngle:null,
      novaAngleKey:null,
      novaConclusion:null,
      novaDraft:"",
      novaOwnAction:"",
      novaEnded:false,
      /* legacy fields kept so older archives still open */
      novaStep:"analysis",
      novaAnswer:"",
      novaSuggestions:[],
      novaClosing:false,
      novaChoice:null,
      novaRework:"",
      archiveSavedAt:"",
      sessionEnded:false
    };
  };

  function loadState(){
    try{
      var raw = localStorage.getItem(STORE_KEY);
      if(!raw) return defaultState();
      var parsed = JSON.parse(raw);
      var base = defaultState();
      return Object.assign(base,parsed,{
        report:Object.assign(base.report,parsed.report||{}),
        lensFound:Object.assign({},parsed.lensFound||{}),
        chapters:Object.assign({},parsed.chapters||{}),
        novaChat:Array.isArray(parsed.novaChat)?parsed.novaChat:[],
        novaSuggestions:Array.isArray(parsed.novaSuggestions)?parsed.novaSuggestions:[],
        obsChoices:Object.assign({},parsed.obsChoices||{}),
        story:Object.assign((FAB.v4&&FAB.v4.story.default)?FAB.v4.story.default():{},parsed.story||{})
      });
      /* Old archives only stored a binary side. Map it to a strong degree so
         no earlier answer is silently lost; new answers stay at their exact
         -2..+2 value. */
      if(!parsed.obsChoices && parsed.obs && parsed.obs.id && finalChoiceOf(parsed.obs.side)!=null){
        base.obsChoices[parsed.obs.id]=finalChoiceOf(parsed.obs.side);
      }
      Object.keys(base.obsChoices).forEach(function(k){
        var n=Number(base.obsChoices[k]);
        if(!isFinite(n)||n<-2||n>2) delete base.obsChoices[k];
        else base.obsChoices[k]=Math.round(n);
      });
    }catch(e){ return defaultState(); }
  }

  var state = loadState();
  function save(){ try{ localStorage.setItem(STORE_KEY,JSON.stringify(state)); }catch(e){} }

  function esc(s){
    return String(s==null?"":s).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function allDone(){ return ALL_IDS.every(function(id){return state.completed.indexOf(id)>-1;}); }
  function fmtList(arr){ return arr.length?arr.join(" · "):"—"; }
  function finalChoiceOf(v){ return v==="a"?-2:(v==="b"?2:(v==null?null:Math.round(Number(v)||0))); }

  /* V11.1 — every route mounts the SAME Canvas 2D digital consciousness.
     Emotion labels from older chapters map to shared renderer states. */
  function novaStateOf(emotion){
    return ({calm:"idle",curious:"listening",puzzled:"thinking",thinking:"thinking",
      focused:"listening",acknowledge:"discovery",reflective:"reflection",farewell:"farewell"})[emotion]||"idle";
  }
  function novaMarkup(kind,novaState){
    if(FAB.nova3d && FAB.nova3d.markup) return FAB.nova3d.markup(kind,novaState);
    return '<div class="v91-nova-portrait" data-nova="'+esc(kind)+'" data-state="'+esc(novaState||"idle")+'" aria-hidden="true"></div>';
  }
  function mountNovaIfPresent(view){
    var host=document.getElementById("page");
    if(!host||!FAB.nova3d) return;
    var node=host.querySelector("[data-nova]");
    if(!node) return;
    var kind=node.dataset.nova||"dialogue";
    var theme=(kind==="final"||kind==="farewell")?"farewell":(kind==="dialogue"||kind==="chapter"?"warm":"cover");
    var st=node.dataset.state||(kind==="dialogue"?"thinking":"idle");
    FAB.nova3d.mount(node,{theme:theme,state:st});
    FAB.nova3d.state(st);
  }

  /* UI-only: which direction's detail row is open (never persisted) */
  var expandedDirection = null;
  /* UI-only: which suggestion is being edited / whether story history is open */
  var novaEditing = null;
  var novaHistoryOpen = false;
  /* UI-only: collapsed/expanded final archive sections and action editor */
  var finalCollapsed = {};
  var finalEditing = null;

  /* ---------------- DOM refs ---------------- */
  var page = document.getElementById("page");
  var pageHost = document.getElementById("page-host");
  var topbarPage = document.getElementById("topbar-page");
  var bottomTask = document.getElementById("bottom-task");
  var bottomSteps = document.getElementById("bottom-steps");
  var sideCount = document.getElementById("side-count");
  var sideFill = document.getElementById("side-fill");
  var toastEl = document.getElementById("toast");
  var transitionEl = document.getElementById("transition-layer");
  var tbLeft = document.getElementById("tb-left");
  var tbLeftDim = document.getElementById("tb-left-dim");
  var tbRightStatus = document.getElementById("tb-right-status");
  var tbTimeSep = document.getElementById("tb-time-sep");
  var activeModel = null;
  var activeLensTeardown = null;
  var submitting = false;
  var submitTimers = [];

  /* V11.2 — local interactions must not teleport the reader to the top.
     The app has two possible scroll owners: #page-host on desktop and the
     document on small screens. Record both, and restore both after a same-route
     re-render. Chapter changes still start at the top. */
  var lastRenderKey = null;
  function routeKey(r){ return r.view + "/" + (r.param || ""); }
  function readScroll(){
    return {
      host: pageHost ? pageHost.scrollTop : 0,
      win: window.scrollY || document.documentElement.scrollTop || 0
    };
  }
  function writeScroll(pos){
    var hostBehavior = pageHost ? pageHost.style.scrollBehavior : "";
    var docBehavior = document.documentElement.style.scrollBehavior;
    if(pageHost) pageHost.style.scrollBehavior = "auto";
    document.documentElement.style.scrollBehavior = "auto";
    if(pageHost) pageHost.scrollTop = pos.host;
    window.scrollTo(0, pos.win);
    requestAnimationFrame(function(){
      if(pageHost) pageHost.style.scrollBehavior = hostBehavior;
      document.documentElement.style.scrollBehavior = docBehavior;
    });
  }

  /* ---------------- chrome updates ---------------- */
  function updateChrome(route){
    document.querySelectorAll(".nav-item").forEach(function(el){
      var key = el.dataset.nav;
      el.classList.toggle("active",key===route.navKey);
      el.classList.toggle("done",!!route.navDone[key]);
      el.classList.toggle("locked",!!route.navLocked[key]);
    });
    sideCount.textContent = state.completed.length+"/5";
    sideFill.style.width = (state.completed.length/5*100)+"%";
    topbarPage.textContent = route.top;
    if(route.view==="artifact"&&route.subject){
      tbLeft.textContent = "ARCHIVE ID: 2026-OBJECT";
      tbLeftDim.textContent = "FUTURE ARCHAEOLOGY BUREAU";
      topbarPage.textContent = "RESEARCH STATUS: ACTIVE";
      tbRightStatus.textContent = "CURRENT SUBJECT: "+route.subject.cn+" / "+route.subject.en;
      tbTimeSep.style.display = "none";
    }else{
      tbLeft.textContent = "FUTURE ARCHAEOLOGY BUREAU";
      tbLeftDim.textContent = "DIGITAL FIELD ARCHIVE";
      tbRightStatus.textContent = "SYSTEM ONLINE";
      tbTimeSep.style.display = "";
    }
    bottomTask.textContent = route.task;
    bottomSteps.innerHTML = FAB.artifacts.map(function(a,i){
      var on = state.completed.indexOf(a.id)>-1;
      return '<span class="step-node '+(on?"on":"")+'" title="'+a.cn+'"><i></i>'+a.num+'</span>';
    }).join("");
  }

  var toastTimer;
  function toast(msg){
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){toastEl.classList.remove("show");},2600);
  }

  function goto(hash){
    /* Same-hash navigation is a local stage change, not a chapter change. */
    if(location.hash===hash){ rerenderKeepScroll(); return; }
    location.hash = hash;
  }

  function transact(){
    transitionEl.classList.remove("run");
    void transitionEl.offsetWidth;
    transitionEl.classList.add("run");
    setTimeout(function(){transitionEl.classList.remove("run");},520);
  }

  /* Phase 5: short archive-save sequence before entering the NOVA dialogue */
  function finishReportSubmit(){
    state.submitted = true;
    if(!Array.isArray(state.novaChat)) state.novaChat = [];
    var S = FAB.v4&&FAB.v4.story;
    if(!state.novaChat.length){
      state.story = S?S.default():state.story;
      state.novaPhase = "story";
      state.novaRound = 0;
      state.novaDraft = "";
      novaAppend("nova",(S?S.arrivalText():"你完成了全部观察。我们开始吧。")+"\n\n我读过你在五章里留下的回答：\n"+(FAB.v5?FAB.v5.finalReflection(state):""),"arrival");
    }else if((state.story&&state.story.act===6)||state.novaPhase==="closing"){
      /* A revised report reopens the channel, but never erases the old log. */
      state.novaPhase = "story";
      state.novaEnded = false;
      state.novaClosing = false;
      if(state.story){ state.story.act = 2; state.story.scene = "report"; }
      novaAppend("nova","报告已更新。我会以这一版记录继续，之前说过的话仍完整保留在档案里。","revision");
    }
    save();
    goto("#/nova");
  }
  function runReportSubmit(){
    submitting = true;
    submitTimers.forEach(clearTimeout); submitTimers = [];
    var ov = document.getElementById("submit-overlay");
    if(!ov){ finishReportSubmit(); submitting=false; return; }
    ov.classList.remove("show","step-two");
    void ov.offsetWidth;
    ov.classList.add("show");
    ov.setAttribute("aria-hidden","false");
    submitTimers.push(setTimeout(function(){ ov.classList.add("step-two"); },820));
    submitTimers.push(setTimeout(function(){ finishReportSubmit(); },1750));
    submitTimers.push(setTimeout(function(){
      ov.classList.remove("show","step-two");
      ov.setAttribute("aria-hidden","true");
      submitting = false;
    },2350));
  }

  /* ---------------- route parser ---------------- */
  function parseRoute(){
    var h = (location.hash||"#/home").replace(/^#\/?/,"");
    var parts = h.split("/").filter(Boolean);
    var view = parts[0]||"home";
    return {view:view,param:parts[1]||null};
  }

  function render(){
    var r = parseRoute();
    var key = routeKey(r);
    var keep = key === lastRenderKey;
    var scrollPos = keep ? readScroll() : {host:0,win:0};
    lastRenderKey = key;
    /* V8 darkroom layer renders the entire experience; legacy views remain
       as a fallback if the v8 bundle is unavailable. */
    if(FAB.v8 && typeof FAB.v8.render==="function" && FAB.v8.render(r,{
      state:state, save:save, goto:goto, toast:toast, esc:esc,
      page:page, updateChrome:updateChrome,
      chapterOf:chapterOf, chapterFound:chapterFound,
      novaFmt:novaFmt, allDone:allDone, transact:transact,
      runReportSubmit:runReportSubmit,
      resetState:function(){ state=defaultState(); save(); },
      teardownModel:function(){ if(activeModel){activeModel.dispose();activeModel=null;} },
      teardownLens:function(){ if(activeLensTeardown){activeLensTeardown();activeLensTeardown=null;} }
    })){ writeScroll(scrollPos); return; }
    var navDone = {
      prologue:state.started,
      archive:allDone(),
      observation:state.directions.length>=3,
      report:state.submitted,
      final:novaIsClosed()
    };
    var navLocked = {report:!allDone(),final:!state.submitted};
    var routeInfo = {view:r.view,navKey:"",top:"ENTRY GATEWAY",task:"接受研究任务，进入档案系统",navDone:navDone,navLocked:navLocked};

    var html = "";
    switch(r.view){
      case "home": html = viewHome(); routeInfo.task="接受研究任务，进入档案系统"; break;
      case "prologue":
        html = viewPrologue(); routeInfo.navKey="prologue"; routeInfo.top="01 / PROLOGUE";
        routeInfo.task="签署任务协议，前往文物档案"; break;
      case "archive":
        html = viewArchive(); routeInfo.navKey="archive"; routeInfo.top="02 / ARTIFACT ARCHIVE";
        routeInfo.task="选择一件文物，开始数字化研究"; break;
      case "artifact":
        html = viewArtifact(r.param); routeInfo.navKey="archive"; routeInfo.top="02 / ARTIFACT INSPECTION";
        routeInfo.task="拖动旋转文物 · 开启时间透镜切换场景 · 提交观察记录";
        routeInfo.view="artifact";
        routeInfo.subject = FAB.artifacts.filter(function(a){return a.id===r.param;})[0]||FAB.artifacts[0];
        break;
      case "observation":
        routeInfo.navKey="observation";
        if(r.param==="insight"){
          html = viewObservationInsight(); routeInfo.top="03 / OBSERVATION — TRANSITION";
          routeInfo.task="阅读过渡文字，继续下一步研究";
        }else if(r.param==="directions"){
          html = viewObservationDirections(); routeInfo.top="03 / OBSERVATION — ALTERNATIVE LIVING";
          routeInfo.task="选择三项你愿意尝试的生活方向";
        }else{
          html = viewObservationCompare(); routeInfo.top="03 / OBSERVATION — HUMAN LIFE";
          routeInfo.task="对照两种生活状态 · 浏览全部五组场景";
        }
        break;
      case "report":
      case "nova":
        if(r.view==="report" && r.param==="view"){
          html = viewReportReadonly(); routeInfo.navKey="report"; routeInfo.top="04 / FIELD REPORT — READ ONLY";
          routeInfo.task="查看你提交的原始报告，返回最终档案";
        }else if(state.submitted){
          html = viewNova(); routeInfo.navKey="report"; routeInfo.top="04 / NOVA DIALOGUE";
          routeInfo.task="与 NOVA 对话，确认你的选择";
        }else{
          html = viewReport(); routeInfo.navKey="report"; routeInfo.top="04 / ARCHAEOLOGICAL FIELD REPORT";
          routeInfo.task="填写研究报告 · 内容自动保存";
        }
        break;
      case "final":
        html = viewFinal(); routeInfo.navKey="final"; routeInfo.top="05 / FINAL ARCHIVE";
        routeInfo.task="导出并保存你的个人最终档案"; break;
      default:
        html = viewHome();
    }
    if(activeLensTeardown){ activeLensTeardown(); activeLensTeardown=null; }
    if(activeModel){ activeModel.dispose(); activeModel=null; }
    if(FAB.nova3d){ try{FAB.nova3d.unmount();}catch(e){} }
    page.innerHTML = html;
    page.className = "page page-"+r.view+" v4-route-"+r.view;
    document.body.dataset.route = r.view;
    document.body.classList.toggle("quiet-workbench",r.view==="report"||r.view==="nova");
    document.body.classList.toggle("final-warm",r.view==="final");
    writeScroll(scrollPos);
    updateChrome(routeInfo);
    bindView(r.view,r.param);
    mountNovaIfPresent(r.view);
  }

  /* re-render without losing the reader's place in a long archive */
  function rerenderKeepScroll(){
    var pos = readScroll();
    render();
    writeScroll(pos);
  }

  /* ---------------- VIEW: home — v4 experimental poster ---------------- */
  function viewHome(){
    return `
    <section class="v4-home">
      <header class="v4-home-masthead v4-animate">
        <span>FAB / ARCHIVE · TRANSMISSION 001</span>
        <span>DIGITAL EXPERIMENTAL EXHIBITION / 数字实验艺术展览</span>
        <span>ORIGIN 2026 — RECEIVED ∞</span>
      </header>

      <div class="v4-home-grid">
        <div class="v4-home-copy">
          <div class="v4-kicker v4-animate d1">FROM THE FUTURE / 一份来自未来的研究任务</div>
          <h1 class="v4-title v4-animate d1"><span>FUTURE</span><span>ARCHAEOLOGY</span><span>BUREAU</span></h1>
          <div class="v4-title-cn v4-animate d2">未来<em>考古</em>局</div>
          <div class="v4-subtitle v4-animate d2">来自未来的对话 / A DIALOGUE ACROSS TIME</div>

          <div class="v4-dialogue">
            <div class="v4-dialogue-line v4-animate d1">
              <span class="who">FUTURE ARCHAEOLOGY BUREAU / 未来考古局</span>
              我们在未来发现了来自 2026 年的生活遗物。<strong>我们能够识别它们的功能，却无法理解它们背后的人。</strong>
            </div>
            <div class="v4-dialogue-line v4-animate d2">
              <span class="who">ARCHAEOLOGIST / 来自 2026 年的你</span>
              那是手机。它不仅传递信息，也保存了许多人的生活。
            </div>
            <div class="v4-dialogue-line v4-animate d3">
              <span class="who">NOVA / FUTURE RESEARCH ASSISTANT</span>
              有趣。可是，如果它保存了那么多生活记录，为什么我们仍然很难理解那个时代的人真正经历了什么？
            </div>
          </div>

          <div class="v4-cta v4-animate d3">
            <a class="btn btn-primary" href="#/prologue" data-link><span class="btn-cn">接受研究任务</span><span>/ ENTER ARCHIVE</span><span class="btn-arrow">→</span></a>
            <span class="v4-cta-meta">FILE FAB-2026-001 · 5 ARTIFACTS · 1 DIALOGUE</span>
          </div>
        </div>

        <figure class="v4-poster-figure v4-animate d2">
          ${FAB.homeFigureSVG}
          <figcaption class="v4-figure-caption tl">FIG. 001 — UNCLASSIFIED RELIC</figcaption>
          <figcaption class="v4-figure-caption br">COORD 31.23 / 121.47</figcaption>
        </figure>
      </div>

      <footer class="v4-poster-footer v4-animate d3">
        <div><div class="block-title">CORE PREMISE / 核心表达</div><strong>「我们研究过去，是为了重新理解现在。」</strong></div>
        <div class="v4-flow"><span class="on">01 接收任务</span><i></i><span>02 观察文物</span><i></i><span>03 回到生活</span><i></i><span>04 与 NOVA 对话</span></div>
        <div><div class="block-title">ARCHIVE STATE / 档案状态</div><span>${state.started?"IN PROGRESS — 你的研究已经开始":"AWAITING ACCEPTANCE — 等待签署"}</span></div>
      </footer>
    </section>`;
  }

  /* ---------------- VIEW: prologue ---------------- */
  function viewPrologue(){
    return `
    <div class="page-rail"></div>
    <div class="inner-page">
      <div class="section-head">
        <div><div class="eyebrow">01 / PROLOGUE — MISSION BRIEFING</div>
          <h2 class="section-title">序章 · <span>任务发布</span></h2>
          <div class="section-sub">FUTURE ARCHAEOLOGY BUREAU / FIELD ASSIGNMENT NO. 001</div></div>
        <div class="section-index">01</div>
      </div>
      <div class="prologue-hero">
        <div>
          <p class="lead">你是来自 2026 年的考古员。二十一世纪后期，一场大规模数据迁移之后，人们失去了关于 2026 年日常生活的大部分记录。留下来的，只有五件普通物品。</p>
          <p class="lead" style="margin-top:18px">未来考古局将它们列为一级研究对象。未来的研究员可以识别它们的结构与功能，却无法解释：为什么人们要把一天中最清醒的时间交给一块发光的屏幕？为什么要把声音隔绝在耳朵之外？为什么一顿饭可以在二十八分钟内抵达，却被迅速遗忘？</p>
          <p class="prologue-quote">「我们研究过去，<br>是为了<em>重新理解现在</em>。」</p>
          <p class="lead" style="margin-top:22px">接下来的研究需要你的协助。你不仅是一名观察者，也是这些物品曾经的使用者。请保持好奇，也保持诚实。</p>
        </div>
        <div class="dossier-card">
          <div class="stamp">CLASSIFIED / LEVEL 03</div>
          <div class="data-row"><span>ARCHIVE ID</span><span>FAB-2026-001</span></div>
          <div class="data-row"><span>ASSIGNEE</span><span>ARCHAEOLOGIST 01</span></div>
          <div class="data-row"><span>ORIGIN</span><span>2026 CE</span></div>
          <div class="data-row"><span>ARTIFACTS</span><span>05 UNITS</span></div>
          <div class="data-row"><span>METHOD</span><span>OBSERVATION</span></div>
          <div class="data-row"><span>STATUS</span><span style="color:var(--cyan)">${state.started?"ACTIVE":"PENDING"}</span></div>
          <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)">
            <div class="data-label">RESEARCH DIRECTIVE</div>
            <p style="font-size:12px;line-height:1.85;color:rgba(220,229,239,.7);margin-top:8px">研究物品，观察行为，理解情感。<br>在结束时，写出你自己的结论。</p>
          </div>
        </div>
      </div>
      <section class="v5-invite v5-scene-briefing v5-rise">
        <div class="v5-invite-portrait"><div class="v4-nova-bg"></div>${novaMarkup("home","listening")}</div>
        <div class="v5-invite-copy">
          <div class="v5-stage-label"><i></i>INCOMING TRANSMISSION / 来自研究员的邀约</div>
          <div class="v5-nova-name">NOVA <small>FUTURE ARCHAEOLOGY BUREAU / RESEARCHER</small></div>
          <p class="v5-line">我在未来整理过很多时代的遗物。关于你们这个时代，我拥有大量数据，却缺少一种东西—— lived experience，亲历者的叙述。</p>
          <p class="v5-quote">所以这次调查由我们共同完成：你回答我的问题，我记录你的判断；你用透镜回到 2026 年的生活现场，我根据你找到的细节修正自己的理解。</p>
          <div class="v5-detail-strip"><span>DIALOGUE → INVESTIGATION → DISCUSSION</span><span>05 CHAPTERS</span><span>YOUR WORDS ARE THE EVIDENCE</span></div>
        </div>
      </section>
      <div class="brief-grid">
        <div class="brief-card"><div class="num">05</div><h4>五章调查</h4><p>每件文物都是独立章节：NOVA 提问 → 你回应 → 3D 与透镜调查 → 带着发现回到对话。</p></div>
        <div class="brief-card"><div class="num">01</div><h4>时间透镜</h4><p>移动观察窗回到 2026 年生活现场，发现隐藏细节；NOVA 会对你的发现做出即时回应。</p></div>
        <div class="brief-card"><div class="num">∞</div><h4>跨越时间的对话</h4><p>五章结束后，与来自未来的人类研究员 NOVA 完成最终讨论与个人档案。</p></div>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>研究协议 / RESEARCH PROTOCOL</h3><span>READ BEFORE PROCEEDING</span></div>
        <div class="protocol-list">
          <div class="protocol-row"><span class="pnum">P-01</span><h4>保持观察</h4><p>先描述你看到的事实，再给出解释。未来研究员更信任具体的细节。</p></div>
          <div class="protocol-row"><span class="pnum">P-02</span><h4>允许犹豫</h4><p>每件文物只需要留下一段真实的思考，不要求标准答案，也不评价对错。</p></div>
          <div class="protocol-row"><span class="pnum">P-03</span><h4>完成全部研究</h4><p>五件文物全部归档后，研究报告与 NOVA 对话通道才会开启。</p></div>
          <div class="protocol-row"><span class="pnum">P-04</span><h4>由你决定</h4><p>NOVA 的建议只是一种参考。接受、修改或暂不采纳，决定权始终属于你。</p></div>
        </div>
      </div>
      <div class="final-cta">
        <p><strong>准备进入档案系统</strong>你的研究进度将自动保存。签署协议后，请前往「02 文物档案」开始第一件文物的研究。</p>
        <a class="btn btn-primary" href="#/archive" data-action="start" data-link><span class="btn-cn">签署任务协议</span><span>/ ACCEPT</span><span class="btn-arrow">→</span></a>
      </div>
    </div>`;
  }

  /* ---------------- VIEW: archive — v5 experimental dossiers ---------------- */
  function viewArchive(){
    var cards = FAB.artifacts.map(function(a,i){
      var done = state.completed.indexOf(a.id)>-1;
      var misread = FAB.v4?FAB.v4.artifactNote(a.id):"初判：日常物品。疑点：使用痕迹比结构本身更有研究价值。";
      return `<a class="v4-object ${done?"is-done":""} v4-animate d${(i%3)+1}" href="#/artifact/${a.id}" data-link>
        <div class="v4-object-num">${a.num}</div>
        <div>
          <div class="v4-object-code">${a.code} / ${a.category} / ${done?"ARCHIVED":"PENDING"}</div>
          <h3>${a.cn}<small>${a.en} — ${esc(a.tagline)}</small></h3>
          <p class="v4-object-note">${esc(a.intro.split("。")[0])}。</p>
          <p class="v4-object-misread">“${esc(misread)}”</p>
        </div>
        <div class="v4-object-glyph" aria-hidden="true">${FAB.artifactGlyphs[a.id]}</div>
      </a>`;
    }).join("");
    return `
    <div class="v4-archive">
      <header class="v4-archive-head v4-animate">
        <div class="num">05</div>
        <div>
          <div class="eyebrow">02 / ARTIFACT ARCHIVE — FIVE CASE FILES</div>
          <h2>文物档案<span style="color:var(--v4-orange)"> / 五件日常遗物</span></h2>
          <p>${state.completed.length} ARCHIVED · ${5-state.completed.length} PENDING · ORIGIN 2026</p>
        </div>
        <div class="v4-archive-count"><b>${String(state.completed.length).padStart(2,"0")}</b>/05<br>RECOVERED</div>
      </header>

      <div class="v4-narrative-strip v4-animate d1">
        <blockquote>“我们以为自己研究的是物品。<br><em>后来才发现，我们研究的是使用物品的人。”</em></blockquote>
        <div class="side">NOVA / FIELD NOTE 002<br><br>请选择一件遗物。阅读未来研究员的初步误判，再用时间透镜回到它在 2026 年真正发生的地方。</div>
      </div>

      <div class="v4-objects">${cards}</div>

      <div class="v4-archive-note v4-animate d3">
        <span class="eyebrow">⌖ NOTE /  researcher</span>
        <span>每件文物包含三个步骤：阅读初步发现 → 移动时间透镜观察生活场景 → 回答未来研究员的问题并归档。${allDone?'<b style="color:var(--v4-orange)"> 全部文物已归档，研究报告已解锁。</b>':""}</span>
      </div>
      ${allDone?`<div class="nova-next"><a class="btn btn-primary" href="#/observation" data-link><span class="btn-cn">前往生活观察</span><span>/ NEXT</span><span class="btn-arrow">→</span></a></div>`:""}
    </div>`;
  }

  /* ---------------- VIEW: artifact research terminal ---------------- */
  /* ---------------- V5: dialogue + investigation chapters ---------------- */
  function chapterOf(id){
    state.chapters = state.chapters||{};
    var base = {stage:"briefing",answer:"",branch:"",emotion:"curious",dialogue:[],note:"",discovered:0,reflection:""};
    if(!state.chapters[id]) state.chapters[id] = Object.assign({},base);
    return Object.assign({},base,state.chapters[id]);
  }
  function chapterFound(id){
    var n=0, prefix=id+":";
    Object.keys(state.lensFound||{}).forEach(function(k){ if(k.indexOf(prefix)===0) n++; });
    return n;
  }
  function chapterRecord(id,role,text,kind){
    var c=chapterOf(id);
    c.dialogue = Array.isArray(c.dialogue)?c.dialogue:[];
    c.dialogue.push({role:role,text:text,kind:kind||"dialogue"});
    state.chapters[id]=c;
  }
  function chapterLinesHTML(c){
    if(!c.dialogue||!c.dialogue.length) return "";
    return `<div class="v5-chapter-log">${c.dialogue.map(function(m){
      return `<div class="v5-log-row ${m.role==="user"?"user":""}"><b>${m.role==="user"?"YOU":"NOVA"} / ${esc(m.kind||"dialogue")}</b><p>${novaFmt(m.text)}</p></div>`;
    }).join("")}</div>`;
  }
  function chapterHead(a,c,label){
    return `<header class="v5-chapter-head v5-rise">
      <div class="idx">${a.num}</div>
      <div><div class="eyebrow">${String(FAB.artifacts.indexOf(a)+1).padStart(2,"0")} / FIELD CHAPTER — ${esc(a.code)}</div>
        <h2>${a.cn}<span style="font-family:var(--p-mono);font-size:10px;letter-spacing:.14em;color:var(--p-ox);margin-left:12px">${a.en}</span></h2>
        <p>主题 ${esc(FAB.research[a.id].theme)} / ${esc(label)}</p></div>
      <div class="phase">STAGE ${esc(c.stage).toUpperCase()}<br>DETAILS ${chapterFound(a.id)} / 06</div>
    </header>`;
  }
  function chapterScene(a,c,ch,body){
    return `<div class="v5-chapter v5-scene-${esc(c.stage==="briefing"?"briefing":c.stage==="reflect"?"reflect":"investigate")}">
      ${chapterHead(a,c,ch.title||"调查")}
      <div class="v5-chapter-body">
        <section class="v5-chapter-left" aria-label="NOVA 场景">
          <div class="v4-nova-bg"></div>
          ${novaMarkup("chapter",novaStateOf(c.emotion))}
        </section>
        <section class="v5-chapter-right">${body}</section>
      </div>
    </div>`;
  }
  function viewArtifact(id){
    var a = FAB.artifacts.filter(function(x){return x.id===id;})[0];
    if(!a) return `<div class="inner-page"><div class="locked-view"><h2>文物编号不存在</h2><p>该档案尚未收录于本局数据库。</p><a class="btn" href="#/archive" data-link>返回档案目录</a></div></div>`;
    var ch = FAB.v5.chapter(id);
    var c = chapterOf(id);
    var found = chapterFound(id);
    var next = FAB.artifacts[FAB.artifacts.indexOf(a)+1];

    if(c.stage==="investigate"){
      var novaLine = c.branch&&ch.reply[c.branch] ? ch.reply[c.branch] : ch.intro;
      return `<div class="v5-chapter v5-scene-investigate">
        ${chapterHead(a,c,"调查 / INVESTIGATION")}
        <div class="v5-investigate">
          <div class="v5-investigate-main">${viewArtifactInvestigate(id)}</div>
          <aside class="v5-investigate-side">
            <div class="v5-stage-label"><i></i>NOVA / FIELD NOTE</div>
            <div class="v5-line small">${novaFmt(novaLine)}</div>
            <div class="v5-detail-strip">
              <span>DETAILS FOUND · ${found} / 06</span>
              <span>3D MODEL · DRAG / SCROLL</span>
              <span>T-LENS · MOVE TO EXPLORE</span>
            </div>
            <div class="v5-timeline">
              ${FAB.research[a.id].scenes.map(function(sc,i){
                return `<div class="t"><span>S-${i+1} · ${esc(sc.time||"2026")}</span><span>${esc(String(sc.label||"").split(" / ")[0])}</span></div>`;
              }).join("")}
            </div>
            <button class="v5-action primary" type="button" data-action="chapter-to-reflect" data-id="${a.id}">带着发现返回对话 / RETURN TO NOVA →</button>
          </aside>
        </div>
      </div>`;
    }

    if(c.stage==="done"){
      return `<div class="v5-chapter v5-scene-conclusion">
        ${chapterHead(a,c,"已归档 / ARCHIVED")}
        <div class="v5-chapter-body">
          <section class="v5-chapter-left"><div class="v4-nova-bg"></div>${novaMarkup("chapter","listening")}</section>
          <section class="v5-chapter-right">
            <div class="v5-stage-label"><i></i>CHAPTER CLOSED</div>
            <div class="v5-nova-name">NOVA <small>FUTURE ARCHAEOLOGY BUREAU / RESEARCHER</small></div>
            <p class="v5-line">${novaFmt(ch.close)}</p>
            <div class="v5-quote">${esc(c.answer||"（你没有留下文字，但你的选择已经记录。）")}</div>
            <div class="v5-detail-strip"><span>YOUR RECORD · ${String(c.note||state.notes[a.id]||"").length} CHARS</span><span>DETAILS · ${found} / 06</span><span>BRANCH · ${esc((c.branch||"—").toUpperCase())}</span></div>
            ${chapterLinesHTML(c)}
            <div class="v5-next">
              <a class="btn btn-ghost" href="#/archive" data-link><span class="btn-cn">文物目录</span></a>
              ${next?`<a class="btn btn-primary" href="#/artifact/${next.id}" data-link><span class="btn-cn">下一章 · ${next.cn}</span><span>→</span></a>`
                     :`<a class="btn btn-primary" href="#/observation" data-link><span class="btn-cn">全部调查完成 · 下一阶段</span><span>→</span></a>`}
            </div>
          </section>
        </div>
      </div>`;
    }

    if(c.stage==="reflect"){
      var reflection = c.reflection || ch.reflect(found);
      return chapterScene(a,c,ch,`
        <div class="v5-stage-label"><i></i>DISCUSSION / 讨论</div>
        <div class="v5-nova-name">NOVA <small>REFLECTING ON YOUR FINDINGS</small></div>
        <p class="v5-line">${novaFmt(reflection)}</p>
        <div class="v5-quote">${esc(c.answer||"（你选择了沉默。）")}</div>
        <div class="v5-input">
          <div class="field-label"><span>把这一章的观察写进档案</span><span>${String(c.note||state.notes[a.id]||"").length} CHARS</span></div>
          <textarea id="chapter-note" rows="3" placeholder="你在透镜中发现了什么？它与 NOVA 的问题有什么关系？">${esc(c.note||state.notes[a.id]||"")}</textarea>
          <div class="v5-actions">
            <button class="v5-action primary" type="button" data-action="chapter-complete" data-id="${a.id}">完成本章并归档 / CLOSE CHAPTER →</button>
            <button class="v5-action" type="button" data-action="chapter-to-investigate" data-id="${a.id}">继续调查 / RE-EXPLORE</button>
          </div>
        </div>
        ${chapterLinesHTML(c)}`);
    }

    /* briefing — NOVA introduces the case and asks its question */
    return chapterScene(a,c,{title:"研究背景 / BRIEFING"},`
      <div class="v5-stage-label"><i></i>BRIEFING / 研究背景</div>
      <div class="v5-nova-name">NOVA <small>FUTURE ARCHAEOLOGY BUREAU / RESEARCHER</small></div>
      <p class="v5-line small">${novaFmt(ch.intro)}</p>
      <p class="v5-quote">${esc(ch.question)}</p>
      <div class="v5-choices">
        ${ch.choices.map(function(opt){
          return `<button class="v5-choice" type="button" data-action="chapter-choice" data-id="${a.id}" data-branch="${esc(opt.b)}" data-value="${esc(opt.v)}">${esc(opt.v)}<small>${opt.n}</small></button>`;
        }).join("")}
      </div>
      <div class="v5-input">
        <textarea id="chapter-answer" rows="2" placeholder="或者用自己的话回答……">${esc(c.answer||"")}</textarea>
        <div class="v5-actions">
          <button class="v5-action primary" type="button" data-action="chapter-send" data-id="${a.id}">回应并开始调查 / RESPOND →</button>
          <button class="v5-action" type="button" data-action="chapter-skip" data-id="${a.id}">暂时不回答 / SKIP</button>
        </div>
      </div>
      ${chapterLinesHTML(c)}`);
  }

  function viewArtifactInvestigate(id){
    var a = FAB.artifacts.filter(function(x){return x.id===id;})[0];
    if(!a) return `<div class="inner-page"><div class="locked-view"><h2>文物编号不存在</h2><p>该档案尚未收录于本局数据库。</p><a class="btn" href="#/archive" data-link>返回档案目录</a></div></div>`;
    var d = FAB.research[a.id];
    var done = state.completed.indexOf(a.id)>-1;
    var note = state.notes[a.id]||"";
    var next = FAB.artifacts[FAB.artifacts.indexOf(a)+1];
    var rail = FAB.artifacts.map(function(x){
      var xd = state.completed.indexOf(x.id)>-1;
      return `<a class="ex-item ${x.id===a.id?"active":""} ${xd?"done":""}" href="#/artifact/${x.id}" data-link>
        <span class="n">${x.num}</span><span class="nm"><b>${x.cn}</b><i>${x.en}</i></span><span class="st"></span></a>`;
    }).join("");
    return `
    <div class="research-page art-exhibit">
      <header class="ex-masthead">
        <div class="ex-meta-top">
          <span><a href="#/archive" data-link>← ARCHIVE INDEX</a> / 02 ARTIFACT ARCHIVE — RESEARCH TERMINAL</span>
          <span>ARCHIVE ID: 2026-OBJECT / ${a.code}</span>
          <span><b>${done?"RESEARCH COMPLETE":"RESEARCH ACTIVE"}</b> · SCAN 87.4% · MODEL READY</span>
        </div>
        <div class="ex-title-row">
          <div class="ex-title">
            <div class="ex-ghost" aria-hidden="true">${a.num}</div>
            <h2>${a.cn}<span>${a.en}</span></h2>
            <p>文物研究 · 主题 ${d.theme} / SUBJECT ${a.num} OF 05</p>
          </div>
          <div class="ex-progress"><b>${a.num}<span style="font-size:14px;color:var(--steel)"> / 05</span></b>
            ${FAB.artifacts.map(function(x){return `<i class="${state.completed.indexOf(x.id)>-1?"on":""}"></i>`;}).join("")}
          </div>
        </div>
      </header>

      <div class="ex-grid">
        <aside class="ex-rail">
          <div class="ex-rail-head">ARTIFACT INDEX<b>05 OBJECTS / 文物导航</b></div>
          ${rail}
          <div class="ex-rail-foot">ARCHIVED <b>${state.completed.length}</b> / 05</div>
        </aside>

        <div class="ex-center">
          <div class="ex-stage" id="artifact-stage">
            <div class="ex-corner a"></div><div class="ex-corner b"></div>
            <div class="ex-corner c"></div><div class="ex-corner d"></div>
            <div class="ex-ruler" aria-hidden="true"></div>
            <div class="ex-hud"><span>OBJECT <b>${a.num} / 05</b></span><span>MODE <b>3D · TIME-LENS STANDBY</b></span></div>
            <div class="ex-dial" aria-hidden="true"></div>
            <div class="ex-axis"></div><div class="ex-axis h"></div>
            <div class="stage-fallback" id="stage-fallback">${FAB.artifactSVG[a.id]}</div>
            <div id="model-mount" style="position:absolute;inset:0;z-index:2"></div>
            <div class="lens-field" id="lens-field" aria-hidden="true">
              <div class="lens-layer base" id="lens-base"></div>
              <div class="lens-layer" id="lens-layer-a"></div>
              <div class="lens-layer" id="lens-layer-b"></div>
            </div>
            <div class="lens-v2" id="lens-v2" aria-hidden="true">
              <div class="lens-ring">
                <div class="lens-ticks" aria-hidden="true"></div>
                <div class="lens-scan" aria-hidden="true"><i></i></div>
                <div class="lens-cross" aria-hidden="true"></div>
                <div class="lens-boot" aria-hidden="true"><i class="ring"></i><i class="bar"></i><i class="txt">CALIBRATING</i></div>
                <div class="lens-code" id="lens-code">2026 / ARCHIVE VISION</div>
                <div class="lens-hint" id="lens-hint" aria-live="polite"></div>
                <div class="lens-tag" id="lens-tag">2026 / S-1</div>
              </div>
            </div>
            <div class="v4-lens-feed" id="lens-feed" aria-live="polite"><b>NOVA / FIELD NOTE</b><span id="lens-feed-text"></span></div>
            <div class="ex-stage-foot">
              <span>拖动旋转 <b>DRAG</b> · 滚轮缩放 <b>SCROLL</b> · 开启透镜后在场景中取样</span>
              <span id="lens-scene-index">T 000 / 2026</span>
            </div>
            <div class="model-note" id="model-note">THREE.JS / PROCEDURAL MESH · RIM LIGHT ACTIVE</div>
          </div>

          <div class="lens-console" id="lens-console">
            <div class="lens-console-row">
              <div class="lens-console-id"><span class="lens-console-mark" aria-hidden="true"></span>
                <span>TEMPORAL LENS / <b id="lens-state-text">STANDBY</b></span>
                <span class="lens-console-sub" id="lens-console-sub">扫描 2026 年生活现场</span>
              </div>
              <button class="lens-toggle" id="lens-toggle" type="button" aria-pressed="false" aria-controls="lens-v2">
                <span class="lens-toggle-dot" aria-hidden="true"></span>
                <span id="lens-toggle-label">开启时间透镜</span>
                <span class="lens-toggle-key">/ T-LENS</span>
              </button>
            </div>
            <div class="lens-scene-bar">
              <span class="lens-scene-label" id="lens-scene-label">SCENE 01 / 0${d.scenes.length} · ${esc((d.scenes[0]&&d.scenes[0].time)||"2026")}</span>
              <span class="lens-progress" id="lens-progress">DISCOVERED <b>0</b> / ${d.scenes.reduce(function(n,s){return n+(s.spots?s.spots.length:1);},0)}</span>
              <div class="lens-scene-list" aria-label="场景索引 / 辅助切换">
                ${d.scenes.map(function(s,i){
                  return `<button class="lens-scene-btn ${i===0?"is-current":""}" type="button" data-lens-scene="${i}" aria-pressed="${i===0}" disabled title="${esc(s.label)}">
                    <i>S-${i+1}</i><time>${esc(s.time||"2026")}</time>
                  </button>`;
                }).join("")}
              </div>
              <button class="lens-next" id="lens-next" type="button" disabled>INVESTIGATE NEXT SCENE / 继续探索 →</button>
            </div>
          </div>

          <div class="ex-transport">
            <div class="rb-left">
              <div class="rb-count">PROGRESS <b>${state.completed.length}</b>/5</div>
              <div class="rb-track">${FAB.artifacts.map(function(x){return `<i class="${state.completed.indexOf(x.id)>-1?"on":""}"></i>`;}).join("")}</div>
              <div class="rb-hint">${done?"此文物已归档，可更新记录":"完成观察记录后点击「归档此文物」"}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn btn-ghost btn-sm" href="#/archive" data-link><span class="btn-cn">文物目录</span></a>
              ${next?`<button class="btn btn-sm" data-action="goto" data-hash="#/artifact/${next.id}"><span class="btn-cn">下一件 · ${next.cn}</span><span>→</span></button>`
                     :`<a class="btn btn-sm" href="#/observation" data-link><span class="btn-cn">全部完成 · 下一章</span><span>→</span></a>`}
            </div>
          </div>

          <section class="ex-record">
            <div class="ex-record-head"><b>观察记录 / YOUR OBSERVATION</b><span>${a.prompt}</span></div>
            <div class="field-label"><span>请写下你对未来研究员问题的回答</span><span id="artifact-note-count">${note.length} CHARS</span></div>
            <textarea id="artifact-note" placeholder="${esc(a.prompt)}">${esc(note)}</textarea>
            <div class="ex-record-foot">
              <span class="hint">${done?"记录会自动更新至最终档案":"所有观察仅保存在本地档案"}</span>
              <button class="btn btn-primary btn-sm" data-action="archive-artifact" data-id="${a.id}">
                <span class="btn-cn">${done?"更新归档记录":"归档此文物"}</span><span>→</span></button>
            </div>
          </section>
          ${done?`<div class="ex-review"><div class="data-label">ARCHIVED OBSERVATION / 你的归档记录</div><p>${esc(note)||"<span class='muted'>（尚未填写文字记录）</span>"}</p></div>`:""}
        </div>

        <aside class="ex-dossier">
          <div class="ex-doc-id">${a.code} / ARTIFACT ${a.num}</div>
          <h3>${a.cn}</h3>
          <div class="ex-doc-en">${a.en}</div>
          <div class="ex-theme">主题：${d.theme}</div>

          <div class="v4-researcher-voice">
            <span class="who">NOVA / INITIAL MISREADING · 初步误判</span>
            <p>“${esc(FAB.v4?FAB.v4.artifactNote(a.id):"初判：日常物品。")}”</p>
            <div class="ask">${esc(FAB.v4?FAB.v4.artifactQuestion(a.id):a.question)}</div>
          </div>

          <div class="ex-block">
            <div class="ex-block-head"><b>01</b><span>初步发现 / FIRST CONTACT</span></div>
            <p>${a.intro}</p>
          </div>
          <div class="ex-block">
            <div class="ex-block-head"><b>02</b><span>研究内容 / RESEARCH FOCUS</span></div>
            <p style="color:var(--accent)">${d.focus}</p>
            ${d.content.map(function(p){return `<p>${p}</p>`;}).join("")}
          </div>
          <div class="ex-block">
            <div class="ex-block-head"><b>03</b><span>扫描数据 / SCAN DATA</span></div>
            ${a.data.map(function(row){return `<div class="data-row"><span>${row[0]}</span><span>${row[1]}</span></div>`;}).join("")}
          </div>
          <div class="ex-block">
            <div class="ex-block-head"><b>04</b><span>研究员札记 / FIELD NOTE</span></div>
            <p>${a.notes}</p>
          </div>
          <div class="ex-block">
            <div class="ex-block-head"><b>05</b><span>时间透镜场景 / SCENES · 0${d.scenes.length}</span></div>
            ${d.scenes.map(function(s,i){return `<div class="ex-scene"><i>S-${i+1}</i><span>${s.label} — ${s.caption}</span></div>`;}).join("")}
          </div>
          <div class="ex-quote">
            <div class="ex-block-head" style="border-bottom:0;padding-bottom:0"><b>Q</b><span>未来研究员提问 / INQUIRY</span></div>
            <div class="qm">“</div>
            <p>${d.question}</p>
            <span class="by">— FUTURE RESEARCHER / 未来研究员</span>
          </div>
        </aside>
      </div>
    </div>`;
  }

  /* ---------------- PHASE 3: life observation ---------------- */
  function obsBrowsedCount(){
    var seen = state.observedStates||[];
    return FAB.observation.pairs.filter(function(p){
      return seen.indexOf(p.id+"-a")>-1 && seen.indexOf(p.id+"-b")>-1;
    }).length;
  }

  function viewObservationCompare(){
    var pairs = FAB.observation.pairs;
    var sel = state.obs||{id:pairs[0].id,side:"a"};
    var current = pairs.filter(function(p){return p.id===sel.id;})[0]||pairs[0];
    var choices = state.obsChoices||{};
    var answered = Object.prototype.hasOwnProperty.call(choices,current.id);
    var degree = answered ? Math.max(-2,Math.min(2,Math.round(Number(choices[current.id])||0))) : 0;
    var side = degree<0?0:1;
    var st = degree===0 ? (current.between||current.states[0]) : current.states[side];
    var ratio = (degree+2)/4;
    var urls = FAB.observationImages[current.id]||[];
    var seen = state.observedStates||[];
    var browsed = obsBrowsedCount();
    var complete = browsed===pairs.length;
    var degreeLabel = degree>0?"+"+degree:String(degree);

    var rail = pairs.map(function(p){
      var active = p.id===current.id;
      var done = seen.indexOf(p.id+"-a")>-1 && seen.indexOf(p.id+"-b")>-1;
      return `<button class="oc-rail-item ${active?"active":""} ${done?"done":""}" type="button" data-action="obs-artifact" data-id="${p.id}">
        <span class="ocr-num">${p.num}</span>
        <span class="ocr-name"><b>${p.cn}</b><i>${p.en}</i></span>
        <span class="ocr-status">${done?"●":"○"}</span></button>`;
    }).join("");

    var timeline = pairs.map(function(p){
      var active = p.id===current.id;
      return `<button class="ot-node ${active?"active":""}" type="button" data-action="obs-artifact" data-id="${p.id}" title="${p.cn}">
        <span class="ot-dot"></span><span class="ot-num">${p.num}</span><span class="ot-name">${p.cn}</span></button>`;
    }).join("");

    return `
    <div class="page-rail"></div>
    <div class="obs-compare">
      <div class="obs-head">
        <div><div class="eyebrow">03 / OBSERVATION — ${FAB.observation.en}</div>
          <h2>生活观察 · <span>重新观察 2026 年的生活</span></h2>
          <div class="sub">FIVE PAIRS / FIVE DEGREES / NO CORRECT ANSWER</div></div>
        <div class="obs-head-right"><span class="tag cyan">● COMPARISON ACTIVE</span>
          <div class="sub" style="margin-top:9px">${FAB.observation.intro}</div></div>
      </div>

      <div class="v4-narrative-strip v4-animate d1">
        <blockquote>“左边是你认为自己在过的生活。<br><em>右边，是未来研究员读到的证据。”</em></blockquote>
        <div class="side">NOVA / OBSERVATION NOTE<br><br>不必非此即彼。五个位置让你说出倾向的程度；停在中间也是一个被认真记录的选择。</div>
      </div>

      <div class="obs-grid">
        <aside class="obs-rail">
          <div class="obs-rail-head">ARTIFACT INDEX<b>0${pairs.length} PAIRS / 文物索引</b></div>
          ${rail}
          <div class="obs-rail-foot"><span>VIEWED PAIRS</span><b>${browsed} / ${pairs.length}</b></div>
        </aside>

        <div class="obs-center">
          <div class="obs-stage">
            <div class="stage-corner a"></div><div class="stage-corner b"></div>
            <div class="stage-corner c"></div><div class="stage-corner d"></div>
            <div class="obs-stage-hud"><span>SUBJECT <b>${current.num} / 05</b></span><span>DEGREE <b id="obs-degree-hud">${degreeLabel} / -2…+2</b></span></div>
            <div class="obs-image" id="obs-image" style="background-image:url('${urls[0]||""}')"></div>
            <div class="obs-image obs-image-b" id="obs-image-b" style="background-image:url('${urls[1]||""}');opacity:${ratio}"></div>
            <div class="obs-scan"></div>
            <div class="obs-image-tag" id="obs-image-tag">${st.tag} / ${st.en}</div>
          </div>

          <div class="obs-state-detail">
            <div class="osd-top">
              <div><div class="osd-kicker" id="obs-state-tag">${st.tag} — ${degree===0?"BETWEEN":(degree<0?"A SIDE":"B SIDE")}</div>
                <h3 id="obs-state-cn">${st.cn}</h3>
                <div class="osd-en" id="obs-state-en">${st.en}</div></div>
              <div class="osd-caption" id="obs-state-caption">${st.caption}</div>
            </div>
            <p class="osd-desc" id="obs-state-desc">${st.desc}</p>
            <div class="obs-degree-slider" data-degree="${degree}">
              <button class="sl-label ${degree<=-2?"on":""}" id="obs-side-a" data-obs-degree="-2" type="button">${current.states[0].cn}</button>
              <div class="sl-track">
                <input type="range" min="-2" max="2" step="1" value="${degree}" id="obs-range" aria-label="在两种生活状态之间选择程度，中间为有效答案">
                <div class="sl-ticks" aria-hidden="true"><i></i><i></i><i class="mid"></i><i></i><i></i></div>
                <span class="sl-mid-label">两者之间 / NEUTRAL</span>
              </div>
              <button class="sl-label ${degree>=2?"on":""}" id="obs-side-b" data-obs-degree="2" type="button">${current.states[1].cn}</button>
            </div>
            <div class="obs-slider-hint">五级程度选择 <b id="obs-degree-value">${answered?degreeLabel:"尚未选择"}</b> <span>0 也是有效答案</span></div>
            <div class="obs-degree-note" id="obs-degree-note">${answered?(current.degrees||[])[degree+2]||"":"拖动或点击五个位置之一。中间代表两者之间，同样会被真实保存。"}</div>
          </div>

          <div class="obs-timeline">
            <div class="ot-head"><span>SCENE TIMELINE / 场景时间轴</span><span>${browsed} / ${pairs.length} VIEWED</span></div>
            <div class="ot-track">${timeline}</div>
          </div>
        </div>

        <aside class="obs-panel">
          <div class="op-top"><div class="rid">${current.num} / OBSERVATION</div>
            <h3>${current.cn}</h3><div class="ren">${current.en}</div>
            <div class="rtheme">主题：${current.theme}</div>
            <div class="rfocus">${current.focus}</div></div>
          <div class="op-block">
            <div class="rp-label"><span>考古学家观察 / FIELD OBSERVATION</span><b>01</b></div>
            <p>${current.observation}</p></div>
          <div class="op-block">
            <div class="rp-label"><span>研究员提问 / INQUIRY</span><b>02</b></div>
            <div class="rp-question"><div class="qm">“</div><p>${current.question}</p>
              <div class="by">— FUTURE RESEARCHER / 未来研究员</div></div></div>
          <div class="op-block op-reflect">
            <div class="rp-label"><span>开放式提问 / REFLECTION</span><b>03</b></div>
            <p>${current.reflection}</p>
            <div class="op-note">没有标准答案。它只是一次提醒。</div></div>
        </aside>
      </div>

      <div class="obs-bottom">
        <div class="ob-left">
          <div class="ob-count">已对照 <b id="obs-count">${browsed}</b> / ${pairs.length} 组生活场景</div>
          <div class="ob-track">${pairs.map(function(p){
            var done = seen.indexOf(p.id+"-a")>-1 && seen.indexOf(p.id+"-b")>-1;
            return `<i class="${done?"on":""}" title="${p.cn}"></i>`;
          }).join("")}</div>
        </div>
        <div class="ob-actions">
          <a class="btn btn-ghost btn-sm" href="#/archive" data-link><span class="btn-cn">返回文物档案</span></a>
          <button class="btn btn-primary btn-sm" type="button" data-action="obs-next" id="obs-next" ${complete?"":"disabled"}>
            <span class="btn-cn">${complete?"继续研究":"浏览完五组后继续"}</span><span>→</span></button>
        </div>
      </div>
    </div>`;
  }

  function viewObservationInsight(){
    var o = FAB.observation.insight;
    var done = obsBrowsedCount();
    return `
    <div class="page-rail"></div>
    <div class="insight-page">
      <div class="insight-inner">
        <div class="eyebrow">${o.kicker} / LIFE INSPIRATION</div>
        <div class="insight-mark">⌖</div>
        <h2 class="insight-title"><span>${o.lines[0]}</span><span>${o.lines[1]}</span></h2>
        <div class="insight-rule"></div>
        <p class="insight-body"><span>${o.lines2[0]}</span><span>${o.lines2[1]}</span><span>${o.lines2[2]}</span></p>
        <div class="insight-meta"><span>OBSERVATION COMPLETE · ${done}/5</span><span>FROM OBJECTS TO LIFE / 从物品到生活</span></div>
        <div class="insight-actions">
          <a class="btn btn-ghost" href="#/observation" data-link><span class="btn-cn">返回场景对照</span></a>
          <a class="btn btn-primary" href="#/observation/directions" data-link><span class="btn-cn">${o.button}</span><span>/ CONTINUE</span><span class="btn-arrow">→</span></a>
        </div>
      </div>
      <aside class="insight-side">
        <div class="data-label">TRANSITION LOG</div>
        <div class="data-row"><span>FROM</span><span>03 / OBSERVATION</span></div>
        <div class="data-row"><span>TO</span><span>04 / REPORT</span></div>
        <div class="data-row"><span>PAIRS VIEWED</span><span>${done} / 5</span></div>
        <div class="data-row"><span>STATUS</span><span class="cyan">UNLOCKED</span></div>
        <div class="insight-side-note">研究不应该只停留在发现问题。接下来的选择，由你决定。</div>
      </aside>
    </div>`;
  }

  /* ---------------- VIEW: phase 4 — alternative ways of living ---------------- */
  function viewObservationDirections(){
    var chosen = state.directions||[];
    var chosenNames = chosen.map(function(k){
      var d = FAB.directions.filter(function(x){return x.key===k;})[0];
      return d?d.cn:"";
    }).filter(Boolean);

    var rows = FAB.directions.map(function(d){
      var on = chosen.indexOf(d.key)>-1;
      var open = expandedDirection===d.key;
      return `
      <div class="alt-module ${on?"selected":""} ${open?"open":""}">
        <div class="alt-row">
          <button class="alt-open" type="button" data-action="expand-direction" data-key="${d.key}" aria-expanded="${open}">
            <span class="alt-num">${d.num}</span>
            <span class="alt-title"><b>${d.cn}</b><i>${d.en}</i></span>
            <span class="alt-desc">${d.desc}</span>
            <span class="alt-plus">${open?"−":"+"}</span>
          </button>
          <button class="alt-pick ${on?"on":""}" type="button" data-action="toggle-direction" data-key="${d.key}" aria-pressed="${on}">
            <span class="alt-check">${on?"✓":""}</span><span>${on?"已选择":"选择"}</span>
          </button>
        </div>
        ${open?`<div class="alt-detail"><div class="alt-detail-grid">
          <div><div class="alt-dlabel">RESEARCH NOTE / 详细说明</div><p>${d.detail}</p></div>
          <div><div class="alt-dlabel">FIELD ACTION / 具体行动</div><p>${d.action}</p></div>
        </div></div>`:""}
      </div>`;
    }).join("");

    return `
    <div class="page-rail"></div>
    <div class="inner-page alt-page">
      <div class="section-head">
        <div><div class="eyebrow">03 / OBSERVATION — ALTERNATIVE WAYS OF LIVING</div>
          <h2 class="section-title">生活的其他可能 · <span>ALTERNATIVE WAYS OF LIVING</span></h2>
          <div class="section-sub">如果可以重新选择，你想把时间留给什么？</div></div>
        <div class="section-index">03</div>
      </div>

      <div class="v4-narrative-strip v4-animate d1">
        <blockquote>“如果未来的人重新打开这份档案，<br><em>他们会看见我们选择了什么吗？”</em></blockquote>
        <div class="side">NOVA / ALTERNATIVE PATHS<br><br>下面不是六张建议卡片，而是六条可以被重新走过的生活路径。选出三条，它们会成为对话的一部分。</div>
      </div>

      <div class="alt-intro">
        <div><p class="lead">没有一种生活方式是标准答案。下面六个方向来自这次研究的总结，它们只是六种重新感受生活的入口。</p>
          <p class="lead" style="margin-top:15px">点击任一方向展开研究与行动建议；选出<strong style="color:var(--cyan);font-weight:500">最想尝试的三项</strong>。你的选择会写入最终档案，并成为 NOVA 个性化反馈的参考。</p></div>
        <div class="panel alt-status"><div class="panel-head"><h3>SELECTION STATUS</h3><span>03 MAX</span></div>
          <div class="alt-count"><b>${chosen.length}</b><span>/ 3 已选择</span></div>
          <div class="alt-ticks">${[0,1,2].map(function(i){return `<i class="${i<chosen.length?"on":""}"></i>`;}).join("")}</div>
          <div class="data-row"><span>DIRECTIONS</span><span>${esc(chosenNames.join("、")||"—")}</span></div>
          <div class="data-row"><span>NOVA FEEDBACK</span><span>LINKED</span></div>
          <p class="alt-hint">可随时返回修改，不必一次做出完美决定。</p></div>
      </div>

      <div class="alt-list-head"><span>RESEARCH DIRECTIONS / 六个研究方向</span><span>CLICK TO EXPAND / 点击展开</span></div>
      <div class="alt-list">${rows}</div>

      <div class="alt-ending">
        <div class="alt-quote">
          <span>没有标准的生活方式，也不需要一次改变所有事情。</span>
          <span>选择一个你愿意尝试的方向，就已经是一个新的开始。</span>
        </div>
        <div class="alt-ending-actions">
          <a class="btn btn-ghost btn-sm" href="#/observation/insight" data-link><span class="btn-cn">返回生活启发</span></a>
          <button class="btn btn-primary btn-sm" data-action="goto" data-hash="#/report"><span class="btn-cn">进入最终研究报告</span><span>→</span></button>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- VIEW: report / NOVA ---------------- */
  var REPORT_FIELDS = [
    {k:"observation",n:"01",cn:"观察记录",en:"OBSERVATION",q:"研究五件文物后，你发现了当代人怎样的生活现象？",ph:"记录你对2026年生活方式的观察……"},
    {k:"thinking",n:"02",cn:"个人思考",en:"REFLECTION",q:"这些现象让你联想到自己的哪些经历？",ph:"写下你自己的经历、感受或想法……"},
    {k:"question",n:"03",cn:"研究疑问",en:"QUESTION",q:"对于当代人的生活，你还有什么想进一步探索的问题？",ph:"记录一个你暂时没有答案的问题……"},
    {k:"future",n:"04",cn:"未来展望",en:"FUTURE MESSAGE",q:"如果给2026年的人们留下一句话，你想说什么？",ph:"写下一句想留给未来的话……"}
  ];

  function viewReport(){
    if(!allDone()){
      return `<div class="page-rail"></div><div class="inner-page"><div class="section-head">
        <div><div class="eyebrow">04 / RESEARCH REPORT — ACCESS RESTRICTED</div><h2 class="section-title">研究报告 · <span>尚未解锁</span></h2></div><div class="section-index">04</div></div>
        <div class="locked-view">
          <svg class="locked-icon" viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="13" y="26" width="34" height="26" rx="2"/><path d="M21 26v-8a9 9 0 0 1 18 0v8"/><circle cx="30" cy="39" r="2"/></svg>
          <h2>研究报告通道处于锁定状态</h2>
          <p>研究报告需要完整的田野数据作为依据。请完成全部五件文物的观察与归档（当前 ${state.completed.length}/5），通道将自动解锁。</p>
          <a class="btn" href="#/archive" data-link><span class="btn-cn">前往文物档案</span><span>→</span></a>
        </div></div>`;
    }
    if(state.submitted) return viewNova();

    var totalChars = REPORT_FIELDS.reduce(function(n,f){return n+String(state.report[f.k]||"").length;},0);
    var filled = REPORT_FIELDS.filter(function(f){return String(state.report[f.k]||"").length;}).length;
    return `
    <div class="page-rail"></div>
    <div class="inner-page report-page-inner">
      <div class="section-head report-head">
        <div>
          <div class="eyebrow">04 / RESEARCH REPORT — ARCHAEOLOGICAL FIELD REPORT</div>
          <h2 class="section-title report-title">ARCHAEOLOGICAL <span>FIELD REPORT</span></h2>
          <div class="report-title-cn">2026年当代人类生活观察报告</div>
          <div class="section-sub">FORM FAB-R-04 / FOUR ENTRIES / AUTOSAVED LOCALLY</div>
        </div>
        <div class="report-docno"><b>FAB-2026-001-R</b><span>DOCUMENT / FIELD REPORT</span></div>
      </div>

      <div class="report-workbench">
        <form class="report-document" id="report-form" novalidate>
          <div class="report-doc-head">
            <span>ARCHAEOLOGICAL FIELD REPORT</span>
            <span>RESEARCHER / 考古员 001</span>
            <span>STATUS / ${state.submitted?"SUBMITTED":"DRAFT"}</span>
          </div>
          <p class="report-doc-intro">五件文物已经归档。请以考古员的身份完成这份观察报告，它将交由未来研究员 NOVA 阅读。你只需写下真实的观察与想法，无需填满所有栏目。</p>

          ${REPORT_FIELDS.map(function(f,i){var val=String(state.report[f.k]||"");return `<div class="report-entry">
            <div class="entry-index"><b>${f.n}</b><span>/ 04</span></div>
            <div class="entry-body">
              <div class="entry-title"><h3>${f.cn}</h3><span>/ ${f.en}</span></div>
              <p class="entry-question">${f.q}</p>
              <div class="entry-input">
                <textarea name="${f.k}" data-report-key="${f.k}" rows="5" placeholder="${esc(f.ph)}" aria-label="${f.cn}：${f.q}">${esc(val)}</textarea>
                <div class="entry-count"><span class="entry-saved">AUTOSAVED</span><span class="char-count" data-count-for="${f.k}">${val.length} CHARS</span></div>
              </div>
            </div>
          </div>`;}).join("")}

          <div class="report-doc-foot">
            <div class="report-autosave" id="report-autosave"><span class="save-dot"></span><span class="save-text">草稿已保存在本地 / DRAFT SAVED LOCALLY</span></div>
            <button class="btn btn-primary" type="submit"><span class="btn-cn">SUBMIT REPORT / 提交研究报告</span><span class="btn-arrow">→</span></button>
          </div>
        </form>

        <aside class="report-meta">
          <div class="meta-block"><div class="meta-k">REPORT STATUS</div><div class="meta-v">${state.submitted?"SUBMITTED":"DRAFT / UNFINISHED"}</div></div>
          <div class="meta-block"><div class="meta-k">ENTRIES COMPLETED</div><div class="meta-v">${String(filled).padStart(2,"0")} / 04</div></div>
          <div class="meta-block"><div class="meta-k">TEXT VOLUME</div><div class="meta-v">${totalChars} CHARS</div></div>
          <div class="meta-block"><div class="meta-k">DIRECTIONS LINKED</div><div class="meta-v">${String(state.directions.length).padStart(2,"0")} / 03</div></div>
          <div class="meta-note"><b>填写说明 / NOTE</b><p>四个问题均可多行输入，也可以只填写其中一部分。文字会在你输入时自动保存，离开本页后不会丢失。提交后仍可返回修改，并会在与 NOVA 的对话中继续读取这份报告与你选择的生活方向。</p></div>
          <a class="btn btn-ghost btn-sm report-back" href="#/observation/directions" data-link><span>←</span><span class="btn-cn">返回生活方向</span></a>
        </aside>
      </div>
    </div>`;
  }

  function pickNova(){
    if(FAB.novaEngine && FAB.novaEngine.detect){
      var p = FAB.novaEngine.detect(state);
      return {artifact:p.artifact,keyword:p.keyword};
    }
    var text = Object.keys(state.report).map(function(k){return state.report[k];}).join(" ");
    for(var i=0;i<FAB.artifacts.length;i++){
      var a = FAB.artifacts[i];
      for(var j=0;j<a.keywords.length;j++){
        if(text.indexOf(a.keywords[j])>-1) return {artifact:a,keyword:a.keywords[j]};
      }
    }
    return {artifact:null,keyword:"生活"};
  }

  /* Phase 4: the three saved directions become NOVA's personalized reference */
  function selectedDirections(){
    return FAB.directions.filter(function(d){return state.directions.indexOf(d.key)>-1;});
  }
  function lensFoundSummary(){
    var total = 0, found = 0;
    ALL_IDS.forEach(function(id){
      var scenes = (FAB.lensSpots&&FAB.lensSpots[id])||[];
      scenes.forEach(function(spots,i){
        spots.forEach(function(_,j){
          total++;
          if(state.lensFound&&state.lensFound[id+":"+i+":"+j]) found++;
        });
      });
    });
    return found+" / "+total+" DETAILS DISCOVERED";
  }
  function novaDirectionFeedback(){
    var list = selectedDirections();
    if(!list.length) return "你还没有选择方向。这不是问题——我不会替你决定，会等你自己愿意的时候再继续。";
    var names = list.map(function(d){return d.cn;}).join("、");
    return "我读取了你选择的方向："+names+"。它们不会被当作任务，只是三个可以随时修改的提议。<br><br>"+
      list.map(function(d){return d.nova;}).join("<br><br>");
  }

  function novaFmt(s){
    return esc(s||"").replace(/\[\[([\s\S]*?)\]\]/g,'<b class="nova-hl">$1</b>').replace(/\n/g,"<br>");
  }
  function storyFmt(s){
    return esc(s||"").replace(/\[\[([\s\S]*?)\]\]/g,'<em>$1</em>').replace(/\n/g,"<br>");
  }
  function captureV4Draft(){
    var ta = document.getElementById("v4-answer");
    if(ta) state.novaDraft = ta.value;
    var add = document.getElementById("v4-addition");
    if(add){
      state.story = state.story || (FAB.v4&&FAB.v4.story.default());
      state.story.userAddition = add.value;
    }
  }
  function advanceStory(input,mode,branch){
    var S = FAB.v4&&FAB.v4.story;
    if(!S) return null;
    var story = state.story||S.default();
    state.story = story;
    if(story.act<2||story.act>4) return story;
    var st = branch||S.stanceOf(input);
    if(!branch) story.branch = null;
    if(st) story.stance = st;
    if(branch) story.branch = branch;
    var ctx = FAB.novaEngine.buildContext(state);
    var next = story.act+1;
    var reply;
    if(next===3) reply = S.collisionText(story);
    else if(next===4) reply = S.understandingText(story);
    else reply = S.conclusionText();
    S.advance(story,next,mode);
    state.novaPhase = "story";
    novaAppend("nova",reply,"story",{act:story.act,emotion:story.emotion,scene:story.scene});
    state.novaDraft = "";
    save();
    return story;
  }
  function novaClip(s,n){
    var t=String(s||"").replace(/\s+/g," ").trim();
    return t.length>n?t.slice(0,n)+"…":t;
  }
  function novaDecisionText(s){
    if(!s||!s.status) return "未记录";
    return s.status==="accept"?"接受":s.status==="edit"?"已修改":"暂不采纳";
  }

  /* ---- NOVA v3 conversation helpers ---- */
  var NOVA_MIN_FOLLOWUPS = 3;
  var NOVA_MAX_FOLLOWUPS = 5;
  var NOVA_STAGES = {
    analysis:["01","报告分析","REPORT ANALYSIS"],
    angles:["02","三个视角","THREE PERSPECTIVES"],
    angle:["02","视角讨论","PERSPECTIVE DIALOGUE"],
    conclusion:["03","共同结论","CO-AUTHORED CONCLUSION"],
    suggestions:["04","行动建议","THREE PROPOSALS"],
    closing:["05","档案封存","ARCHIVE SEALED"]
  };

  function novaIsClosed(){
    return !!(state.novaEnded||state.novaClosing||state.novaPhase==="closing"||(state.story&&state.story.act===6));
  }
  function novaActiveStep(){
    var p = state.novaPhase||"analysis";
    if(p==="angles"||p==="angle") return 3;
    if(p==="conclusion") return 4;
    if(p==="suggestions"||p==="closing") return 5;
    return 2;
  }
  function novaAppend(role,text,kind,extra){
    state.novaChat = Array.isArray(state.novaChat)?state.novaChat:[];
    var msg = {
      role:role,
      text:String(text||""),
      kind:kind||"message",
      stage:state.novaPhase||"analysis",
      at:new Date().toISOString()
    };
    if(extra) Object.keys(extra).forEach(function(k){ msg[k]=extra[k]; });
    state.novaChat.push(msg);
    save();
    return msg;
  }
  function novaLastUserText(){
    var list = state.novaChat||[];
    for(var i=list.length-1;i>=0;i--){
      if(list[i]&&list[i].role==="user"&&list[i].kind!=="skip") return list[i].text;
    }
    return "";
  }
  function novaCount(role,kind){
    return (state.novaChat||[]).filter(function(m){
      return m&&m.role===role&&(!kind||m.kind===kind);
    }).length;
  }
  function novaCaptureDraft(){
    var ta = document.getElementById("nova-answer");
    if(ta) state.novaDraft = ta.value;
  }
  function novaConclusionHTML(c){
    if(!c) return "";
    var rows = [
      ["YOUR WORDS / 你的原始观察",c.observation,"user"],
      ["YOUR WORDS / 对话中逐渐明确",c.clarified,"user"],
      ["NOVA ANALYSIS / NOVA 的整理",c.thinking,"nova"],
      ["NOVA ANALYSIS / 仍然存在的疑问",c.question,"nova"],
      ["NOVA PROPOSAL / 可尝试的方向",c.action,"nova"]
    ];
    return `<div class="nova-conclusion">
      ${rows.map(function(r){
        return `<div class="nc-row ${r[2]}"><span>${r[0]}</span><p>${novaFmt(r[1])}</p></div>`;
      }).join("")}
      <div class="nc-credit">CREDIT / ${esc(c.credit||"")}</div>
    </div>`;
  }
  function novaInputHTML(label,meta,placeholder,extraActions){
    return `<form class="nova-input" id="nova-reply-form">
      <div class="ni-head"><span>${label}</span><span>${meta}</span></div>
      <textarea name="nova-answer" id="nova-answer" rows="3" placeholder="${esc(placeholder)}">${esc(state.novaDraft||"")}</textarea>
      <div class="ni-foot"><span>你的回答会被完整保存在对话记录中</span>
        <div class="ni-actions">
          <button class="ni-action send" type="submit">发送 / TRANSMIT →</button>
          ${extraActions||""}
        </div>
      </div>
    </form>`;
  }
  function novaAnglesHTML(){
    var angles = FAB.novaEngine.angles(FAB.novaEngine.buildContext(state));
    return `<div class="nova-angle-grid">`+angles.map(function(a){
      return `<button class="na-card" type="button" data-action="nova-angle" data-key="${a.key}">
        <span class="na-n">${a.n}</span><b>${esc(a.k)}</b><i>${esc(a.title)}</i><p>${esc(a.desc)}</p><em>选择这个方向 / DISCUSS →</em>
      </button>`;
    }).join("")+`</div>`;
  }
  function novaSuggestionsHTML(list){
    if(!list||!list.length) return "";
    var allDecided = list.length===3 && list.every(function(s){return !!s.status;});
    var html = list.map(function(s,i){
      var statusLabel = s.status==="accept"?"ACCEPT / 接受":s.status==="edit"?"EDIT / 已修改":"SKIP / 暂不采纳";
      var controls = s.status
        ? `<div class="sg-decided"><span>DECISION / ${String(i+1).padStart(2,"0")}</span><b>${statusLabel}</b>${s.editText?`<p>${novaFmt(s.editText)}</p>`:""}<button class="sg-reset" type="button" data-action="nova-reset" data-index="${i}">重新选择</button></div>`
        : `<div class="sg-actions">
            <button type="button" data-action="nova-decide" data-index="${i}" data-choice="accept">ACCEPT / 接受</button>
            <button type="button" data-action="nova-decide" data-index="${i}" data-choice="edit">EDIT / 修改</button>
            <button type="button" data-action="nova-decide" data-index="${i}" data-choice="skip">SKIP / 暂不采纳</button>
          </div>`;
      var editor = novaEditing===i ? `<div class="sg-editor"><textarea id="nova-edit-${i}" rows="3">${esc(s.editText||s.action)}</textarea><button class="btn btn-primary btn-sm" type="button" data-action="nova-save-edit" data-index="${i}">保存修改 / SAVE</button></div>` : "";
      return `<div class="suggestion">
        <div class="sg-num">${esc(s.n)}</div>
        <div class="sg-body"><div class="sg-source">${esc(s.source)}</div>
          <h4>${esc(s.title)}</h4><p>${novaFmt(s.text)}</p>
          <div class="sg-action"><span>具体行动 / ACTION</span><div>${novaFmt(s.action)}</div></div>
          ${controls}${editor}</div>
      </div>`;
    }).join("");
    html += `<div class="nova-own">
      <div class="nova-own-head">你自己的补充行动 / YOUR OWN ACTION · OPTIONAL</div>
      <textarea id="nova-own-action" rows="2" placeholder="如果上面三条都不完全适合你，在这里写下你愿意尝试的一件事……">${esc(state.novaOwnAction||"")}</textarea>
      <button class="btn btn-ghost btn-sm" type="button" data-action="nova-own-save">保存补充行动 / SAVE</button>
    </div>`;
    html += `<div class="nova-end-row">
      <span>${allDecided?"三项决定已记录，可以结束这次对话。":"三项建议都需要作出接受、修改或暂不采纳的决定。"}</span>
      <button class="btn btn-primary btn-sm" type="button" data-action="nova-end" ${allDecided?"":"disabled"}>结束对话 / END DIALOGUE →</button>
    </div>`;
    return html;
  }

  function viewNova(){
    var S = FAB.v4&&FAB.v4.story;
    if(!S) return `<div class="inner-page"><div class="locked-view"><h2>叙事模块未加载</h2></div></div>`;
    var story = state.story||S.default();
    state.story = story;
    var chat = Array.isArray(state.novaChat)?state.novaChat:[];
    var act = Math.max(1,Math.min(6,story.act||1));
    var meta = S.ACTS[act-1];
    var scene = story.scene||S.sceneFor(act);
    var emotion = story.emotion||meta.emotion;

    if(!chat.length){
      state.novaPhase = "story";
      novaAppend("nova",S.arrivalText(),"arrival",{act:1,emotion:"calm",scene:"briefing"});
      chat = state.novaChat;
    }else if(chat.length>1&&story.act===1&&!state.novaEnded){
      story.act = 2; story.phase = "contact"; story.scene = "report"; story.emotion = "focused";
      act = 2; meta = S.ACTS[1]; scene = "report"; emotion = "focused";
    }else if((state.novaEnded||state.novaClosing)&&act!==6){
      story.act = 6; story.phase = "farewell"; story.scene = "farewell"; story.emotion = "farewell"; act = 6;
      meta = S.ACTS[5]; scene = "farewell"; emotion = "farewell";
    }

    var focus = null;
    for(var i=chat.length-1;i>=0;i--){
      if(chat[i]&&chat[i].role==="nova"&&(chat[i].kind==="arrival"||chat[i].kind==="story"||chat[i].kind==="revision"||chat[i].kind==="closing"||chat[i].kind==="conclusion")){ focus=chat[i]; break; }
    }
    if(!focus) focus = {role:"nova",text:S.arrivalText()};

    var choices = (act>=2&&act<=4)?S.choicesFor(act,story):[];
    var points = act===5?S.keyPoints(state,story):[];
    if(act===5 && FAB.v5){
      FAB.v5.chapterLines(state).forEach(function(l){
        points.push({n:"C"+l.num,text:"在第"+l.num+"章「"+l.cn+"」里，你说：「"+l.answer+"」"});
      });
    }
    var suggestions = Array.isArray(state.novaSuggestions)?state.novaSuggestions:[];
    var actsHTML = S.ACTS.map(function(a){
      return `<div class="v4-act ${a.n===act?"on":a.n<act?"done":""}"><b>${String(a.n).padStart(2,"0")}</b> ${a.title}<br>${a.en}</div>`;
    }).join("");

    var control = "";
    if(act===1){
      control = `<div class="v4-final-line">${storyFmt(focus.text)}</div>
        <div class="v4-actions"><button class="v4-action primary" type="button" data-action="story-start">开始交流 / BEGIN DIALOGUE →</button>
        <button class="v4-action" type="button" data-action="story-history">查看已有记录 / HISTORY</button></div>`;
    }else if(act>=2&&act<=4){
      control = `<div class="v4-speaker"><b>NOVA</b><span>${esc(meta.en)} / ${esc(emotion).toUpperCase()}</span></div>
        <div class="v4-line-big">${storyFmt(focus.text)}</div>
        <div class="v4-scene-note">NOVA 正在等待你的回答 · 你可以自由输入，也可以选择一种观点</div>
        <div class="v4-choices">${choices.map(function(c){
          return `<button class="v4-choice" type="button" data-action="story-choice" data-branch="${esc(c.b)}" data-value="${esc(c.v)}">${esc(c.v)}<small>${c.n}</small></button>`;
        }).join("")}</div>
        <div class="v4-input">
          <textarea id="v4-answer" rows="3" placeholder="写下你的回答……">${esc(state.novaDraft||"")}</textarea>
          <div class="v4-actions">
            <button class="v4-action primary" type="button" data-action="story-send">回应 / RESPOND →</button>
            <button class="v4-action" type="button" data-action="story-skip">暂时不回答 / SKIP</button>
            <button class="v4-action" type="button" data-action="story-ask">追问 NOVA / ASK</button>
            <button class="v4-action" type="button" data-action="story-history">返回查看对话 / HISTORY</button>
          </div>
        </div>`;
    }else if(act===5){
      control = `<div class="v4-speaker"><b>NOVA</b><span>CO-AUTHOR / ${esc(emotion).toUpperCase()}</span></div>
        <div class="v4-line-big">${storyFmt(focus.text)}</div>
        <div class="v4-key-points">${points.map(function(pt){
          return `<div class="v4-key-point"><b>${pt.n}</b><p>${esc(pt.text)}</p></div>`;
        }).join("")}</div>
        ${state.novaConclusion?`<div class="v4-conclusion-card">${novaConclusionHTML(state.novaConclusion)}</div>`:""}
        ${suggestions.length?novaSuggestionsHTML(suggestions):`<div class="v4-input">
          <textarea id="v4-addition" rows="3" placeholder="补充、修正，或写下你希望被保留的一句话……">${esc(state.story.userAddition||"")}</textarea>
          <div class="v4-actions">
            <button class="v4-action primary" type="button" data-action="story-confirm">确认并生成结论 / CONFIRM →</button>
            <button class="v4-action" type="button" data-action="story-history">返回查看对话 / HISTORY</button>
          </div>
        </div>`}`;
    }else{
      control = `<div class="v4-speaker"><b>NOVA</b><span>FAREWELL / ${esc(emotion).toUpperCase()}</span></div>
        <div class="v4-final-line">${storyFmt(S.CLOSING)}</div>
        <div class="v4-actions"><a class="btn btn-primary" href="#/final" data-link><span class="btn-cn">进入最终档案</span><span>/ OPEN FINAL ARCHIVE</span><span class="btn-arrow">→</span></a>
        <button class="v4-action" type="button" data-action="story-history">重读全部对话 / REPLAY</button></div>`;
    }

    var historyHTML = "";
    if(novaHistoryOpen){
      historyHTML = `<div class="v4-history">
        <div class="v4-history-head"><span>TRANSMISSION HISTORY / 完整对话记录 · ${chat.length} ENTRIES</span><button class="v4-action" type="button" data-action="story-history-close">关闭 / CLOSE</button></div>
        ${chat.map(function(msg,i){
          return `<div class="v4-history-row ${msg.role==="user"?"user":""}"><b>${String(i+1).padStart(2,"0")} / ${esc(msg.role).toUpperCase()}<br>${esc(msg.kind||"")} · A${esc(msg.act||"—")}</b><p>${novaFmt(msg.text)}</p></div>`;
        }).join("")}
      </div>`;
    }

    return `
    <div class="v4-nova v4-scene-${esc(scene)}">
      <header class="v4-nova-head v4-animate">
        <div><div class="eyebrow">04 / NOVA — A DIALOGUE ACROSS TIME</div><h2>与 <span>NOVA</span> 的对话</h2></div>
        <div class="meta">ACT ${act} / 06 · ${esc(meta.en)}<br>SESSION FAB-2026-001-R · FULL HISTORY SAVED</div>
      </header>
      <div class="v4-nova-stage">
        <section class="v4-nova-left" aria-label="NOVA 场景">
          <div class="v4-nova-bg"></div>
          ${novaMarkup("dialogue",novaStateOf(emotion))}
        </section>
        <section class="v4-nova-right">
          <div class="v4-act-rail">${actsHTML}</div>
          <div class="v4-dialogue-scene">${control}</div>
        </section>
      </div>
      ${historyHTML}
    </div>`;
  }

  /* ---------------- VIEW: report read-only ---------------- */
  function viewReportReadonly(){
    var fields = [
      {k:"observation",n:"01",cn:"观察记录",en:"OBSERVATION",q:"研究五件文物后，你发现了当代人怎样的生活现象？"},
      {k:"thinking",n:"02",cn:"个人思考",en:"REFLECTION",q:"这些现象让你联想到自己的哪些经历？"},
      {k:"question",n:"03",cn:"研究疑问",en:"QUESTION",q:"对于当代人的生活，你还有什么想进一步探索的问题？"},
      {k:"future",n:"04",cn:"未来展望",en:"FUTURE MESSAGE",q:"如果给2026年的人们留下一句话，你想说什么？"}
    ];
    return `
    <div class="page-rail"></div>
    <div class="inner-page final-page-inner">
      <div class="section-head">
        <div><div class="eyebrow">04 / ARCHAEOLOGICAL FIELD REPORT — READ ONLY</div>
          <h2 class="section-title">考古员原始研究报告 · <span>完整回看</span></h2>
          <div class="section-sub">SUBMITTED RECORD / FAB-2026-001-R / UNCHANGED</div></div>
        <div class="section-index">04</div>
      </div>
      <div class="readonly-doc">
        <div class="readonly-head"><span>ARCHAEOLOGICAL FIELD REPORT</span><span>2026年当代人类生活观察报告</span></div>
        ${fields.map(function(f){
          var v=state.report[f.k];
          return `<div class="readonly-entry"><div class="re-num">${f.n}<span>${f.en}</span></div>
            <div class="re-body"><h4>${f.cn}</h4><p class="re-q">${f.q}</p>
              <div class="re-a ${v?"":"empty"}">${v?esc(v):"（未填写）"}</div></div></div>`;
        }).join("")}
        <div class="readonly-foot"><span>档案副本 / 内容与你提交时一致</span>
          <a class="btn btn-primary btn-sm" href="#/final" data-link><span class="btn-cn">返回最终档案</span><span>→</span></a></div>
      </div>
    </div>`;
  }

  /* ---------------- FINAL ARCHIVE: data ---------------- */
  function finalArchiveSections(print){
    var ctx = FAB.novaEngine.buildContext(state);
    var sugg = state.novaSuggestions||[];
    var chosen = selectedDirections();
    var picked = pickNova();
    var legacyAdvice = state.novaChoice==="revise"&&state.novaRework?state.novaRework:(picked.artifact?picked.artifact.nova:FAB.novaDefault);
    var reportFields = [
      {k:"observation",n:"01",cn:"观察记录",q:"研究五件文物后，你发现了当代人怎样的生活现象？"},
      {k:"thinking",n:"02",cn:"个人思考",q:"这些现象让你联想到自己的哪些经历？"},
      {k:"question",n:"03",cn:"研究疑问",q:"对于当代人的生活，你还有什么想进一步探索的问题？"},
      {k:"future",n:"04",cn:"未来展望",q:"如果给2026年的人们留下一句话，你想说什么？"}
    ];
    var sections = [];

    sections.push({
      id:"report",n:"01",cn:"考古员原始研究报告",en:"ARCHAEOLOGIST'S FIELD REPORT",meta:"04 FIELDS / UNEDITED",
      body:reportFields.map(function(f){
        var v=state.report[f.k];
        return `<div class="fa-qa"><div class="fa-q"><b>${f.n}</b><span>${f.cn} / ${f.q}</span></div>
          <div class="fa-a ${v?"":"empty"}">${v?esc(v):"（未填写）"}</div></div>`;
      }).join("")+`<div class="fa-footnote">原文照录。你可在下方工具栏选择「重新查看完整报告」。</div>`
    });

    sections.push({
      id:"analysis",n:"02",cn:"NOVA 的研究分析",en:"NOVA / REPORT ANALYSIS",meta:"FUTURE RESEARCHER / LINKED",
      body:`<div class="fa-prose">${novaFmt(FAB.novaEngine.analysis(ctx))}</div>
        <div class="fa-kv"><span>识别主题</span><b>${esc(ctx.picked.artifact?ctx.view.theme:"生活的多个侧面")}</b></div>
        <div class="fa-kv"><span>文献依据</span><b>${esc(ctx.echo||"报告整体语气")}</b></div>
        <div class="fa-divider">共同结论 / CO-AUTHORED CONCLUSION</div>
        ${state.novaConclusion?novaConclusionHTML(state.novaConclusion):`<div class="fa-empty">这次对话还没有生成共同结论；你仍可以返回 NOVA 继续完成。</div>`}
        ${(function(){
          var rows=(FAB.v5?FAB.v5.chapterLines(state):[]).filter(function(l){
            var c=state.chapters&&state.chapters[FAB.artifacts.filter(function(a){return a.num===l.num;})[0].id];
            return c&&c.stage==="done";
          });
          if(!rows.length) return "";
          return `<div class="fa-divider">五章调查记录 / FIVE FIELD CHAPTERS</div>`+rows.map(function(l){
            var art=FAB.artifacts.filter(function(a){return a.num===l.num;})[0];
            var c=state.chapters[art.id]||{};
            return `<div class="v5-chapter-excerpt"><span>${art.num} · ${art.cn} / BRANCH ${esc((c.branch||"—").toUpperCase())} / ${c.discovered||0} DETAILS</span>
              <p>${esc(l.answer)}</p>${c.note?`<p style="opacity:.78">${esc(c.note)}</p>`:""}</div>`;
          }).join("");
        })()}`
    });

    var keyMessages = (state.novaChat||[]).filter(function(m){
      return m&&(m.role==="user"||m.kind==="story"||m.kind==="conclusion");
    }).slice(-4);
    var excerptHTML = keyMessages.length
      ? `<div class="fa-divider">关键对话摘录 / DIALOGUE EXCERPTS</div>`+keyMessages.map(function(m){
          return `<div class="fa-quote-excerpt"><span>${esc(m.role==="user"?"ARCHAEOLOGIST / 你":"NOVA / ACT "+(m.act||"—"))}</span><p>${novaFmt(m.text)}</p></div>`;
        }).join("")
      : "";
    sections.push({
      id:"perspectives",n:"03",cn:"关键对话与三个补充视角",en:"DIALOGUE & THREE PERSPECTIVES",meta:"04 EXCERPTS / 03 VIEWS",
      body:excerptHTML+FAB.novaEngine.perspectives(ctx).map(function(p){
        return `<div class="fa-persp"><div class="fa-persp-head"><span>${p.n}</span><b>${p.k}</b><i>${p.title}</i></div>
          <p>${novaFmt(p.text)}</p></div>`;
      }).join("")
    });

    var proposalBody = sugg.length ? sugg.map(function(s,i){
      var action = s.status==="edit"&&s.editText ? s.editText : s.action;
      var editor = (!print && finalEditing===i) ? `<div class="fa-editor">
          <div class="fa-editor-label">修改你的行动 / EDIT YOUR ACTION</div>
          <textarea id="final-action-edit-${i}" rows="3">${esc(action)}</textarea>
          <div class="fa-editor-actions"><button class="btn btn-primary btn-sm" data-action="final-save-action" data-index="${i}">保存修改 / SAVE</button>
            <button class="btn btn-ghost btn-sm" data-action="final-cancel-edit">取消 / CANCEL</button></div></div>` : "";
      return `<div class="fa-item"><div class="fa-item-head"><span>${s.n}</span><b>${esc(s.title)}</b><i>${esc(s.source)}</i></div>
          <p class="fa-reason">${novaFmt(s.text)}</p>
          <div class="fa-action"><span>具体行动 / ACTION</span><div>${novaFmt(action)}</div></div>
          <div class="fa-item-foot"><span>DECISION / ${novaDecisionText(s)}</span>
            ${print?"":`<button class="fa-mini" data-action="final-edit-action" data-index="${i}">修改行动 / EDIT</button>`}</div>
          ${editor}</div>`;
    }).join("") : `<div class="fa-prose">${esc(legacyAdvice)}</div><div class="fa-footnote">这份档案来自较早版本的对话记录。</div>`;
    sections.push({id:"proposals",n:"04",cn:"NOVA 提供的生活建议",en:"THREE PROPOSALS",meta:(sugg.length?String(sugg.length):"—")+" ITEMS / FIELD NOTES",body:proposalBody});

    var accepted = sugg.filter(function(s){return s.status==="accept"||s.status==="edit";});
    var actionsBody = accepted.length ? accepted.map(function(s){
      var finalText = s.status==="edit"&&s.editText ? s.editText : s.action;
      return `<div class="fa-action-card"><div class="fa-action-num">${s.n}</div>
        <div><div class="fa-kv"><span>${esc(s.title)}</span><b>${novaDecisionText(s)}</b></div>
          <p>${novaFmt(finalText)}</p></div></div>`;
    }).join("") : `<p class="fa-empty">你尚未接受或修改任何建议。未采纳的建议仍完整保留在上一节，随时可以重新决定。</p>`;
    if(chosen.length){
      actionsBody += `<div class="fa-divider">自主选择的方向 / SELECTED DIRECTIONS</div>`+chosen.map(function(d){
        return `<div class="fa-kv"><span>${d.num} · ${d.cn} / ${d.en}</span><b>${esc(d.action)}</b></div>`;
      }).join("");
    }
    if(state.novaOwnAction){
      actionsBody += `<div class="fa-divider">你自己补充的行动 / YOUR OWN ACTION</div>
        <div class="fa-action-card"><div class="fa-action-num">YOU</div><div><p>${novaFmt(state.novaOwnAction)}</p></div></div>`;
    }
    sections.push({id:"actions",n:"05",cn:"你最终接受和修改的行动",en:"ACCEPTED & MODIFIED ACTIONS",meta:(accepted.length+(state.novaOwnAction?1:0))+" KEPT / "+chosen.length+" DIRECTIONS",body:actionsBody});

    var future = state.report.future||"";
    sections.push({
      id:"future",n:"06",cn:"你写给未来的一句话",en:"FUTURE MESSAGE",meta:"01 LINE / YOUR WORDS",
      body:`<blockquote class="fa-future">${future?"「"+esc(future)+"」":"（你留白了这一栏。有些话也可以暂时不说。）"}</blockquote>
        <div class="fa-kv"><span>写于</span><b>2026 / 本次研究</b></div>`
    });
    return sections;
  }

  function finalSectionHTML(sec,print){
    var collapsed = !print && finalCollapsed[sec.id]===true;
    var head = print
      ? `<div class="fa-head"><span class="fa-n">${sec.n}</span><span class="fa-title"><b>${sec.cn}</b><i>${sec.en}</i></span><span class="fa-meta">${sec.meta}</span></div>`
      : `<button class="fa-head" type="button" data-action="final-toggle" data-id="${sec.id}" aria-expanded="${!collapsed}">
          <span class="fa-n">${sec.n}</span><span class="fa-title"><b>${sec.cn}</b><i>${sec.en}</i></span>
          <span class="fa-meta">${sec.meta}</span><span class="fa-toggle">${collapsed?"+":"−"}</span></button>`;
    return `<section class="fa-section ${collapsed?"collapsed":""}">${head}<div class="fa-body">${sec.body}</div></section>`;
  }

  /* ---------------- VIEW: final archive ---------------- */
  function viewFinal(){
    if(!state.submitted){
      return `<div class="page-rail"></div><div class="inner-page"><div class="section-head">
        <div><div class="eyebrow">05 / FINAL ARCHIVE — PERSONAL DOSSIER</div><h2 class="section-title">最终档案 · <span>尚未生成</span></h2></div><div class="section-index">05</div></div>
        <div class="locked-view"><div class="seal" style="opacity:.4">FAB<br><b>∞</b>ARCHIVE</div>
          <h2>最终档案尚未建立</h2><p>请先在「04 研究报告」中提交你的观察报告，并与 NOVA 完成对话。你的报告、选择与建议会被整合为一份可导出的个人最终档案。</p>
          <a class="btn" href="#/report" data-link><span class="btn-cn">前往研究报告</span><span>→</span></a></div></div>`;
    }
    var sections = finalArchiveSections(false);
    var savedAt = state.archiveSavedAt ? new Date(state.archiveSavedAt).toLocaleString("zh-CN",{hour12:false}) : "尚未保存";
    var chosen = selectedDirections();
    return `
    <div class="page-rail"></div>
    <div class="inner-page final-page-inner">
      <div class="fa-masthead">
        <div>
          <div class="eyebrow">05 / FINAL ARCHIVE — PERSONAL DOSSIER</div>
          <h1 class="fa-main-title">FINAL ARCHIVE</h1>
          <div class="fa-main-cn">2026年当代生活观察与个人行动档案</div>
          <div class="fa-main-en">A DIALOGUE ACROSS TIME / 来自未来的对话</div>
        </div>
        <div class="fa-mast-right">
          <div class="fa-stamp">FAB<b>2026</b>ARCHIVE</div>
          <div class="fa-stamp-label">ARCHIVE COMPLETED</div>
          <div class="fa-file-id">FILE / FAB-2026-001-R</div>
        </div>
      </div>

      <div class="fa-closing">
        <p class="fa-c1">研究报告已完成。</p>
        <p class="fa-c2">有些物品会随着时间消失，<br>但它们所承载的生活值得被记住。</p>
        <p class="fa-c3">我们研究过去，是为了<em>重新理解现在</em>。</p>
      </div>

      <div class="fa-facts">
        <div><span>ARTIFACTS</span><b>05 / 05 ARCHIVED</b></div>
        <div><span>DIRECTIONS</span><b>${chosen.length} / 3 SELECTED</b></div>
        <div><span>DIALOGUE</span><b>NOVA v4.0 / ACT ${(state.story&&state.story.act)||6} / ${(state.novaChat||[]).length} ENTRIES</b></div>
        <div><span>LENS</span><b>${lensFoundSummary()}</b></div>
        <div><span>LAST SAVED</span><b>${esc(savedAt)}</b></div>
      </div>

      <div class="fa-toolbar">
        <span>ARCHIVE DOCUMENT / 六项档案内容 · 点击标题展开或收起</span>
        <div class="fa-toolbar-actions">
          <button class="btn btn-sm" data-action="save-archive"><span class="btn-cn">保存档案</span><span>/ SAVE</span></button>
          <button class="btn btn-sm" data-action="export-pdf"><span class="btn-cn">导出 PDF</span><span>/ PDF</span></button>
          <button class="btn btn-ghost btn-sm" data-action="export"><span class="btn-cn">导出 TXT</span><span>/ EXPORT</span></button>
        </div>
      </div>

      <div class="fa-document">${sections.map(function(s){return finalSectionHTML(s);}).join("")}</div>

      <div class="fa-bottom-actions">
        <a class="btn btn-ghost btn-sm" href="#/report/view" data-link><span class="btn-cn">重新查看完整报告</span></a>
        <a class="btn btn-ghost btn-sm" href="#/nova" data-link><span class="btn-cn">返回 NOVA 对话</span></a>
        <a class="btn btn-ghost btn-sm" href="#/home" data-link><span class="btn-cn">返回首页</span></a>
        <button class="btn btn-ghost btn-sm" data-action="reset"><span class="btn-cn">重新开始研究</span></button>
      </div>

      <footer class="fa-footer">
        <span>FUTURE ARCHAEOLOGY BUREAU</span>
        <span>ARCHIVE COMPLETED</span>
        <span>2026 — BEYOND TIME</span>
      </footer>
    </div>`;
  }

  /* ---------------- interactions ---------------- */
  function bindView(view,param){
    if(view==="artifact"){
      var stage = document.getElementById("artifact-stage");
      var mount = document.getElementById("model-mount");
      var fallback = document.getElementById("stage-fallback");
      var lens = document.getElementById("lens-v2");
      var lensField = document.getElementById("lens-field");
      var lensBase = document.getElementById("lens-base");
      var lensLayerA = document.getElementById("lens-layer-a");
      var lensLayerB = document.getElementById("lens-layer-b");
      var lensImg = document.getElementById("lens-layer-a"); // legacy alias for harness
      var lensTag = document.getElementById("lens-tag");
      var lensHint = document.getElementById("lens-hint");
      var lensSceneIndex = document.getElementById("lens-scene-index");
      var lensSceneLabel = document.getElementById("lens-scene-label");
      var lensProgress = document.getElementById("lens-progress");
      var lensFeed = document.getElementById("lens-feed");
      var lensFeedText = document.getElementById("lens-feed-text");
      var modelNote = document.getElementById("model-note");
      var a = FAB.artifacts.filter(function(x){return x.id===param;})[0];
      if(!stage||!a) return;

      // Chapter answer drafts survive a refresh or route change.
      var chAnswer = document.getElementById("chapter-answer");
      if(chAnswer) chAnswer.addEventListener("input",function(){
        var cc = chapterOf(param); cc.answer = chAnswer.value; state.chapters[param]=cc; save();
      });
      var chNote = document.getElementById("chapter-note");
      if(chNote) chNote.addEventListener("input",function(){
        var cc = chapterOf(param); cc.note = chNote.value; state.chapters[param]=cc; save();
      });

      // Observation text is saved while typing, not only when archiving.
      var noteEl = document.getElementById("artifact-note");
      if(noteEl) noteEl.addEventListener("input",function(){
        state.notes[a.id] = noteEl.value;
        var counter = document.getElementById("artifact-note-count");
        if(counter) counter.textContent = noteEl.value.length+" CHARS";
        save();
      });

      // Three.js model: graceful SVG fallback if WebGL is unavailable
      if(mount && typeof FAB.createModel==="function"){
        activeModel = FAB.createModel(a.id,mount);
        if(activeModel){
          if(fallback) fallback.style.display="none";
        }else if(modelNote){
          modelNote.textContent="WEBGL UNAVAILABLE / 已切换线框备用模式";
        }
      }

      // Time lens: an exploratory aperture. The base layer and the revealed
      // layer are the SAME scene image at the SAME scale/position — only the
      // circular clip and the instrument ring move, so inside/outside always
      // correspond. Motion is eased with a single rAF loop that stops on close.
      var lensToggle = document.getElementById("lens-toggle");
      var lensToggleLabel = document.getElementById("lens-toggle-label");
      var lensStateText = document.getElementById("lens-state-text");
      var lensConsoleSub = document.getElementById("lens-console-sub");
      var lensCode = document.getElementById("lens-code");
      var lensNext = document.getElementById("lens-next");
      var lensSceneButtons = Array.prototype.slice.call(document.querySelectorAll("[data-lens-scene]"));
      var hudMode = stage.querySelector(".ex-hud span:last-child b");
      if(lens&&lensField&&lensToggle){
        lens.style.left = "0px"; lens.style.top = "0px";
        var scenes = (FAB.sceneImages&&FAB.sceneImages[a.id])||[];
        var lensMeta = FAB.research[a.id].scenes;
        var lensScene = 0, frontIsA = true, lensEnabled = false;
        var target = {x:0,y:0}, current = {x:0,y:0}, lensRaf = 0, bootTimer = 0, hintTimer = 0, feedTimer = 0, activeSpot = "";
        var bound = {w:0,h:0,half:98,minX:0,maxX:0,minY:0,maxY:0};

        function measure(){
          var box = stage.getBoundingClientRect();
          bound.w = box.width||stage.clientWidth||600;
          bound.h = box.height||stage.clientHeight||500;
          bound.half = (lens.offsetWidth||196)/2;
          bound.minX = bound.half+10; bound.maxX = Math.max(bound.minX,bound.w-bound.half-10);
          bound.minY = bound.half+30; bound.maxY = Math.max(bound.minY,bound.h-bound.half-30);
        }
        function sceneImage(idx){
          var art = scenes[idx];
          var fallbackArt = FAB.sceneFallbacks && FAB.sceneFallbacks[a.id] && FAB.sceneFallbacks[a.id][idx];
          if(!art && !fallbackArt) return "";
          if(art && fallbackArt) return 'url("'+art+'"), url("'+fallbackArt+'")';
          return 'url("'+(art||fallbackArt)+'")';
        }
        function spots(){ return (FAB.lensSpots&&FAB.lensSpots[a.id]&&FAB.lensSpots[a.id][lensScene])||[]; }
        function spotKey(i){ return a.id+":"+lensScene+":"+i; }
        function updateProgress(){
          if(!lensProgress) return;
          var list = spots(), found = 0;
          list.forEach(function(_,i){ if(state.lensFound&&state.lensFound[spotKey(i)]) found++; });
          lensProgress.innerHTML = "DISCOVERED <b>"+found+"</b> / "+list.length;
          if(lensNext){
            lensNext.disabled = !(list.length && found===list.length);
            lensNext.textContent = (lensScene>=lensMeta.length-1)
              ? "REVIEW FIRST SCENE / 重新探索 →"
              : "INVESTIGATE NEXT SCENE / 继续探索 →";
          }
        }
        function showHint(tag,text){
          if(!lensHint) return;
          lensHint.innerHTML = "<b>"+esc(tag)+"</b>"+esc(text);
          lensHint.classList.add("show");
          clearTimeout(hintTimer);
          hintTimer = setTimeout(function(){ if(lensHint) lensHint.classList.remove("show"); },3800);
        }
        function showNovaFeedback(i){
          if(!lensFeed||!lensFeedText||!FAB.v4) return;
          var note = FAB.v4.story.lensFeedback(a.id,lensScene,i);
          lensFeedText.textContent = note[0]+" "+note[1];
          lensFeed.classList.add("show");
          clearTimeout(feedTimer);
          feedTimer = setTimeout(function(){ if(lensFeed) lensFeed.classList.remove("show"); },5600);
        }
        function probe(x,y){
          var list = spots();
          for(var i=0;i<list.length;i++){
            var sp = list[i], sx = sp.x*bound.w, sy = sp.y*bound.h;
            if(Math.abs(x-sx)<56 && Math.abs(y-sy)<56){
              if(activeSpot!==spotKey(i)){
                activeSpot = spotKey(i);
                state.lensFound = state.lensFound || {};
                if(!state.lensFound[spotKey(i)]){ state.lensFound[spotKey(i)] = true; save(); }
                showHint(sp.t,sp.d); showNovaFeedback(i); updateProgress();
              }
              return;
            }
          }
          activeSpot = "";
        }
        function showScene(idx,immediate){
          lensScene = Math.max(0,Math.min(lensMeta.length-1,idx));
          var bg = sceneImage(lensScene);
          var meta = lensMeta[lensScene]||{};
          if(lensBase) lensBase.style.backgroundImage = bg;
          if(lensField) lensField.style.setProperty("--lens-scene",bg||"none");
          var incoming = frontIsA?lensLayerB:lensLayerA;
          var outgoing = frontIsA?lensLayerA:lensLayerB;
          if(immediate || !lensEnabled){
            if(lensLayerA) lensLayerA.style.backgroundImage = bg;
            if(lensLayerB) lensLayerB.style.backgroundImage = bg;
            if(lensLayerA) lensLayerA.classList.add("is-active");
            if(lensLayerB) lensLayerB.classList.remove("is-active");
            frontIsA = true;
          }else{
            if(incoming) incoming.style.backgroundImage = bg;
            if(incoming) incoming.classList.add("is-active");
            if(outgoing) outgoing.classList.remove("is-active");
            frontIsA = !frontIsA;
          }
          var short = String(meta.label||"").split(" / ")[0]||"S-"+(lensScene+1);
          if(lensTag) lensTag.textContent = "2026 / "+short+" · "+(meta.time||"");
          if(lensCode) lensCode.textContent = "2026 / ARCHIVE VISION · "+(meta.time||"");
          if(lensSceneIndex) lensSceneIndex.textContent = "T "+String(lensScene+1).padStart(3,"0")+" / 2026 · S-"+(lensScene+1)+" · "+(meta.time||"");
          if(lensSceneLabel) lensSceneLabel.textContent = "SCENE "+String(lensScene+1).padStart(2,"0")+" / "+String(lensMeta.length).padStart(2,"0")+" · "+(meta.time||"2026");
          lensSceneButtons.forEach(function(b){
            var on = Number(b.getAttribute("data-lens-scene"))===lensScene;
            b.classList.toggle("is-current",on); b.setAttribute("aria-pressed",on?"true":"false");
          });
          activeSpot = "";
          if(lensHint) lensHint.classList.remove("show");
          if(lensFeed) lensFeed.classList.remove("show");
          clearTimeout(feedTimer);
          updateProgress();
        }
        function applyLens(){
          var x = Math.max(bound.minX,Math.min(bound.maxX,current.x));
          var y = Math.max(bound.minY,Math.min(bound.maxY,current.y));
          var half = bound.half;
          lens.style.transform = "translate3d("+(x-half)+"px,"+(y-half)+"px,0)";
          if(lensField){
            lensField.style.setProperty("--lens-x",x.toFixed(1)+"px");
            lensField.style.setProperty("--lens-y",y.toFixed(1)+"px");
            lensField.style.setProperty("--lens-r",(half-6)+"px");
          }
          probe(x,y);
        }
        function tick(){
          lensRaf = 0;
          if(!lensEnabled) return;
          current.x += (target.x-current.x)*.19;
          current.y += (target.y-current.y)*.19;
          applyLens();
          if(Math.abs(target.x-current.x)>.5||Math.abs(target.y-current.y)>.5) queueLens();
        }
        function queueLens(){ if(lensEnabled&&!lensRaf) lensRaf = requestAnimationFrame(tick); }
        function pointTo(e){
          var box = stage.getBoundingClientRect();
          target.x = e.clientX-box.left; target.y = e.clientY-box.top;
          queueLens();
        }
        function onEnter(){ if(!lensEnabled) return; stage.classList.remove("lens-parked"); }
        function onMove(e){ if(!lensEnabled) return; stage.classList.remove("lens-parked"); pointTo(e); }
        function onDown(e){ if(!lensEnabled) return; stage.classList.remove("lens-parked"); pointTo(e); if(e.pointerType==="touch"&&e.preventDefault) e.preventDefault(); }
        function onLeave(){ if(!lensEnabled) return; stage.classList.add("lens-parked"); target.x = current.x; target.y = current.y; }

        function setLens(on){
          if(on){
            if(lensEnabled) return;
            measure();
            lensEnabled = true;
            stage.classList.add("lens-on"); stage.classList.remove("lens-parked");
            lens.setAttribute("aria-hidden","false");
            lensToggle.setAttribute("aria-pressed","true");
            if(lensToggleLabel) lensToggleLabel.textContent = "关闭时间透镜";
            if(lensStateText) lensStateText.textContent = "ACTIVE";
            if(lensConsoleSub) lensConsoleSub.textContent = "移动透镜，发现 2026 年生活细节";
            if(hudMode) hudMode.textContent = "3D · TIME-LENS ACTIVE";
            lensSceneButtons.forEach(function(b){ b.disabled = false; });
            showScene(lensScene,true);
            var box = stage.getBoundingClientRect();
            current.x = target.x = box.width/2; current.y = target.y = box.height/2;
            applyLens(); queueLens();
            stage.addEventListener("pointerenter",onEnter);
            stage.addEventListener("pointermove",onMove);
            stage.addEventListener("pointerdown",onDown);
            stage.addEventListener("pointerleave",onLeave);
            stage.classList.add("lens-booting");
            clearTimeout(bootTimer);
            bootTimer = setTimeout(function(){
              stage.classList.remove("lens-booting");
              if(lensConsoleSub) lensConsoleSub.textContent = "移动透镜，发现 2026 年生活细节";
            },900);
          }else{
            if(!lensEnabled) return;
            lensEnabled = false;
            if(lensRaf){ cancelAnimationFrame(lensRaf); lensRaf=0; }
            clearTimeout(bootTimer); clearTimeout(hintTimer); clearTimeout(feedTimer);
            if(lensFeed) lensFeed.classList.remove("show");
            stage.classList.remove("lens-on","lens-parked","lens-booting");
            stage.removeEventListener("pointerenter",onEnter);
            stage.removeEventListener("pointermove",onMove);
            stage.removeEventListener("pointerdown",onDown);
            stage.removeEventListener("pointerleave",onLeave);
            lens.setAttribute("aria-hidden","true");
            lensToggle.setAttribute("aria-pressed","false");
            if(lensToggleLabel) lensToggleLabel.textContent = "开启时间透镜";
            if(lensStateText) lensStateText.textContent = "STANDBY";
            if(lensConsoleSub) lensConsoleSub.textContent = "扫描 2026 年生活现场";
            if(hudMode) hudMode.textContent = "3D · TIME-LENS STANDBY";
            lensSceneButtons.forEach(function(b){ b.disabled = true; });
            if(lensHint) lensHint.classList.remove("show");
            if(lensSceneIndex) lensSceneIndex.textContent = "T 000 / 2026";
          }
        }

        lensToggle.addEventListener("click",function(){ setLens(!lensEnabled); });
        if(lensNext) lensNext.addEventListener("click",function(){
          if(lensNext.disabled) return;
          showScene((lensScene+1)%lensMeta.length,false);
          toast("已发现新的生活场景 / SCENE "+(lensScene+1));
        });
        lensSceneButtons.forEach(function(btn){
          btn.addEventListener("click",function(){
            if(!lensEnabled) return;
            showScene(Number(btn.getAttribute("data-lens-scene"))||0,false);
          });
        });
        window.addEventListener("resize",measure);
        showScene(0,true);
        updateProgress();
        activeLensTeardown = function(){
          setLens(false);
          window.removeEventListener("resize",measure);
        };
      }
    }
    /* Phase 3: life-state comparison slider + browse tracking */
    if(view==="observation" && (!param || param==="scenes")){
      var range = document.getElementById("obs-range");
      var imageEl = document.getElementById("obs-image");
      var imageB = document.getElementById("obs-image-b");
      var sliderWrap = document.querySelector(".obs-degree-slider");
      var degreeHud = document.getElementById("obs-degree-hud");
      var degreeValue = document.getElementById("obs-degree-value");
      var degreeNote = document.getElementById("obs-degree-note");
      var cnEl = document.getElementById("obs-state-cn");
      var enEl = document.getElementById("obs-state-en");
      var tagEl = document.getElementById("obs-state-tag");
      var imgTagEl = document.getElementById("obs-image-tag");
      var captionEl = document.getElementById("obs-state-caption");
      var descEl = document.getElementById("obs-state-desc");
      var sideA = document.getElementById("obs-side-a");
      var sideB = document.getElementById("obs-side-b");
      var pair = FAB.observation.pairs.filter(function(p){
        return p.id===((state.obs&&state.obs.id)||FAB.observation.pairs[0].id);
      })[0]||FAB.observation.pairs[0];

      function markViewed(id,key){
        var arr = state.observedStates||(state.observedStates=[]);
        var k = id+"-"+key;
        if(arr.indexOf(k)<0){ arr.push(k); return true; }
        return false;
      }
      function refreshProgress(){
        var c = obsBrowsedCount(), total = FAB.observation.pairs.length;
        var countEl = document.getElementById("obs-count");
        if(countEl) countEl.textContent = c;
        var nextBtn = document.getElementById("obs-next");
        if(nextBtn){
          var complete = c===total;
          nextBtn.disabled = !complete;
          var label = nextBtn.querySelector(".btn-cn");
          if(label) label.textContent = complete?"继续研究":"浏览完五组后继续";
        }
        document.querySelectorAll(".ob-track i").forEach(function(el,i){
          var p = FAB.observation.pairs[i], seen = state.observedStates||[];
          el.classList.toggle("on",seen.indexOf(p.id+"-a")>-1 && seen.indexOf(p.id+"-b")>-1);
        });
      }
      function applyDegree(v,remember){
        var d = Math.max(-2,Math.min(2,Math.round(Number(v)||0)));
        var ratio = (d+2)/4;
        var st = d===0?(pair.between||pair.states[0]):pair.states[d<0?0:1];
        var urls = FAB.observationImages[pair.id]||[];
        state.obs = {id:pair.id,side:d>0?"b":"a"}; /* legacy field kept in sync */
        if(remember){
          state.obsChoices=state.obsChoices||{};
          state.obsChoices[pair.id]=d; /* zero is saved as a real answer */
          markViewed(pair.id,"a"); markViewed(pair.id,"b");
        }
        if(imageEl && urls[0]) imageEl.style.backgroundImage='url("'+urls[0]+'")';
        if(imageB){
          if(urls[1]) imageB.style.backgroundImage='url("'+urls[1]+'")';
          imageB.style.opacity=String(ratio);
        }
        if(cnEl) cnEl.textContent=st.cn;
        if(enEl) enEl.textContent=st.en;
        if(tagEl) tagEl.textContent=st.tag+" — "+(d===0?"BETWEEN":(d<0?"A SIDE":"B SIDE"));
        if(imgTagEl) imgTagEl.textContent=st.tag+" / "+st.en;
        if(captionEl) captionEl.textContent=st.caption;
        if(descEl) descEl.textContent=st.desc;
        if(sideA) sideA.classList.toggle("on",d<0);
        if(sideB) sideB.classList.toggle("on",d>0);
        if(range) range.value=String(d);
        if(sliderWrap) sliderWrap.dataset.degree=String(d);
        var label=d>0?"+"+d:String(d);
        if(degreeHud) degreeHud.textContent=label+" / -2…+2";
        if(degreeValue) degreeValue.textContent=remember||Object.prototype.hasOwnProperty.call(state.obsChoices||{},pair.id)?label:"尚未选择";
        if(degreeNote) degreeNote.textContent=Object.prototype.hasOwnProperty.call(state.obsChoices||{},pair.id)?((pair.degrees||[])[d+2]||""):"拖动或点击五个位置之一。中间代表两者之间，同样会被真实保存。";
        if(FAB.nova3d) FAB.nova3d.pulse("listening",420);
        refreshProgress();
        if(remember) save();
      }
      if(range){
        range.addEventListener("input",function(){ applyDegree(range.value,true); });
        range.addEventListener("change",function(){ applyDegree(range.value,true); });
      }
      if(sideA) sideA.addEventListener("click",function(){ applyDegree(-2,true); });
      if(sideB) sideB.addEventListener("click",function(){ applyDegree(2,true); });
      applyDegree(Object.prototype.hasOwnProperty.call(state.obsChoices||{},pair.id)?state.obsChoices[pair.id]:0,false);
    }
    if((view==="report"||view==="nova")&&!state.submitted){
      var form = document.getElementById("report-form");
      if(form){
        var saveIndicator = document.getElementById("report-autosave");
        function syncField(ta){
          var k = ta.getAttribute("data-report-key");
          if(!k) return;
          state.report[k] = ta.value;
          var counter = form.querySelector('[data-count-for="'+k+'"]');
          if(counter) counter.textContent = ta.value.length+" CHARS";
          save();
          if(saveIndicator){
            saveIndicator.classList.remove("flash");
            void saveIndicator.offsetWidth;
            saveIndicator.classList.add("flash");
          }
        }
        form.addEventListener("input",function(e){
          if(e.target && e.target.tagName==="TEXTAREA") syncField(e.target);
        });
        form.addEventListener("change",function(e){
          if(e.target && e.target.tagName==="TEXTAREA") syncField(e.target);
        });
        form.addEventListener("submit",function(e){
          e.preventDefault();
          if(submitting) return;
          var areas = form.querySelectorAll("textarea[data-report-key]");
          for(var i=0;i<areas.length;i++) state.report[areas[i].getAttribute("data-report-key")] = areas[i].value.trim();
          save();
          runReportSubmit();
        });
      }
    }
    if(view==="nova"){
      var v4Answer = document.getElementById("v4-answer");
      if(v4Answer) v4Answer.addEventListener("input",function(){ state.novaDraft = v4Answer.value; save(); });
      var v4Addition = document.getElementById("v4-addition");
      if(v4Addition) v4Addition.addEventListener("input",function(){
        state.story = state.story || (FAB.v4&&FAB.v4.story.default());
        state.story.userAddition = v4Addition.value;
        save();
      });
    }
  }

  /* ---------------- global delegated actions ---------------- */
  document.addEventListener("click",function(e){
    var el = e.target.closest("[data-action]");
    if(!el) return;
    var act = el.dataset.action;

    if(act==="start"){
      state.started = true; save(); toast("任务协议已签署 / PROTOCOL ACCEPTED");
    }
    if(act==="goto"){ goto(el.dataset.hash); }

    /* ---------- V5 chapter flow: dialogue -> investigation -> discussion ---------- */
    if(act==="chapter-choice"||act==="chapter-send"||act==="chapter-skip"){
      var cid = el.dataset.id;
      var ch = FAB.v5.chapter(cid);
      var c = chapterOf(cid);
      var text = act==="chapter-choice" ? (el.dataset.value||"")
        : act==="chapter-skip" ? "（我暂时不回答，先去调查。）"
        : (((document.getElementById("chapter-answer")||{}).value||"").trim());
      var branch = act==="chapter-choice" ? (el.dataset.branch||"") :
        (FAB.v5.chapter(cid).choices.filter(function(o){return FAB.v4.story.stanceOf(text)===o.b;})[0]||{}).b || "unclear";
      var reply = (act==="chapter-skip")
        ? "好。我们先去看物品本身。等你回来，再告诉我这些细节与你有什么关系。"
        : (ch.reply[branch]||ch.reply[ch.choices[0].b]);
      c.answer = text;
      c.branch = branch;
      c.stage = "investigate";
      c.emotion = ({
        distance:"puzzled",signal:"curious",self:"reflective",shelter:"acknowledge",calm:"reflective",miss:"puzzled",
        fast:"puzzled",taste:"curious",care:"acknowledge",fear:"reflective",share:"curious",stay:"acknowledge",
        careful:"acknowledge",unique:"curious",wait:"reflective",unclear:"thinking"
      })[branch]||"curious";
      c.dialogue = Array.isArray(c.dialogue)?c.dialogue:[];
      c.dialogue.push({role:"user",text:text||"（暂时不回答）",kind:"answer"});
      c.dialogue.push({role:"nova",text:reply,kind:"response"});
      state.chapters[cid]=c;
      save(); rerenderKeepScroll();
      toast("NOVA 已回应，调查开始 / CHAPTER OPENED");
      return;
    }
    if(act==="chapter-to-investigate"){
      var iid = el.dataset.id;
      var ic = chapterOf(iid);
      ic.stage="investigate"; state.chapters[iid]=ic;
      save(); rerenderKeepScroll(); return;
    }
    if(act==="chapter-to-reflect"){
      var rid = el.dataset.id;
      var rch = FAB.v5.chapter(rid);
      var rc = chapterOf(rid);
      var n = chapterFound(rid);
      rc.discovered = n;
      rc.reflection = rch.reflect(n);
      rc.stage = "reflect";
      rc.emotion = n>=4?"acknowledge":"reflective";
      rc.dialogue.push({role:"nova",text:rc.reflection,kind:"after-investigation"});
      state.chapters[rid]=rc;
      save(); rerenderKeepScroll();
      toast("NOVA 正在读你的发现 / FIELD NOTES LINKED");
      return;
    }
    if(act==="chapter-complete"){
      var xid = el.dataset.id;
      var xc = chapterOf(xid);
      var noteTa = document.getElementById("chapter-note");
      xc.note = noteTa?noteTa.value.trim():"";
      state.notes[xid] = xc.note;
      if(state.completed.indexOf(xid)<0) state.completed.push(xid);
      xc.discovered = chapterFound(xid);
      xc.stage = "done";
      xc.emotion = "acknowledge";
      xc.dialogue.push({role:"nova",text:FAB.v5.chapter(xid).close,kind:"chapter-close"});
      state.chapters[xid]=xc;
      save(); rerenderKeepScroll();
      toast("本章已归档 / CHAPTER ARCHIVED");
      return;
    }

    if(act==="archive-artifact"){
      var id = el.dataset.id;
      var ta = document.getElementById("artifact-note");
      var val = ta?ta.value.trim():"";
      state.notes[id]=val;
      if(state.completed.indexOf(id)<0) state.completed.push(id);
      save();
      var a = FAB.artifacts.filter(function(x){return x.id===id;})[0];
      toast(a.cn+" · 观察记录已归档 / ARTIFACT ARCHIVED");
      rerenderKeepScroll();
      return;
    }

    if(act==="obs-artifact"){
      state.obs = {id:el.dataset.id,side:"a"};
      save(); rerenderKeepScroll(); return;
    }
    if(act==="obs-next"){
      if(obsBrowsedCount()===FAB.observation.pairs.length) goto("#/observation/insight");
      else toast("请先浏览全部五组生活对照 / 5 PAIRS REQUIRED");
      return;
    }

    if(act==="expand-direction"){
      var ek = el.dataset.key;
      expandedDirection = expandedDirection===ek ? null : ek;
      rerenderKeepScroll(); return;
    }

    if(act==="toggle-direction"){
      var k = el.dataset.key;
      var i = state.directions.indexOf(k);
      if(i>-1) state.directions.splice(i,1);
      else{
        if(state.directions.length>=3){ toast("最多选择三项 / MAXIMUM 3"); return; }
        state.directions.push(k);
      }
      save(); rerenderKeepScroll();
    }

    if(act==="story-start"){
      var S = FAB.v4&&FAB.v4.story;
      var ctx = FAB.novaEngine.buildContext(state);
      state.story = S?S.default():state.story;
      state.novaPhase = "story";
      S.advance(state.story,2,"start");
      novaAppend("nova",S.reportText(ctx),"story",{act:2,emotion:state.story.emotion,scene:state.story.scene});
      save(); rerenderKeepScroll();
      toast("NOVA 开始阅读你的报告 / REPORT LINKED");
      return;
    }
    if(act==="story-choice"){
      captureV4Draft();
      var choiceText = el.dataset.value||"";
      var choiceBranch = el.dataset.branch||"";
      novaAppend("user",choiceText,"choice",{act:(state.story&&state.story.act)||2,branch:choiceBranch});
      advanceStory(choiceText,"choice",choiceBranch);
      rerenderKeepScroll();
      toast("你的观点已记录 / VIEWPOINT RECORDED");
      return;
    }
    if(act==="story-send"){
      captureV4Draft();
      var reply = (document.getElementById("v4-answer")||{}).value||"";
      reply = reply.trim();
      novaAppend("user",reply||"（你选择留白，没有写下文字。）","reply",{act:(state.story&&state.story.act)||2});
      advanceStory(reply,"send",null);
      rerenderKeepScroll();
      toast("NOVA 已收到你的回答 / RESPONSE RECORDED");
      return;
    }
    if(act==="story-skip"){
      captureV4Draft();
      novaAppend("user","我暂时不回答。","skip",{act:(state.story&&state.story.act)||2});
      advanceStory("","skip","unclear");
      rerenderKeepScroll();
      toast("已跳过，这个停顿也会保留在档案里 / SKIPPED");
      return;
    }
    if(act==="story-ask"){
      captureV4Draft();
      var askText = ((document.getElementById("v4-answer")||{}).value||"").trim();
      if(askText) novaAppend("user","我想追问："+askText,"question",{act:(state.story&&state.story.act)||2});
      var storyAct = (state.story&&state.story.act)||2;
      if(state.story){ state.story.emotion = "thinking"; }
      novaAppend("nova",FAB.v4.story.askBack(storyAct),"regen",{act:storyAct,emotion:"thinking",scene:state.story&&state.story.scene});
      state.novaDraft = "";
      save(); rerenderKeepScroll();
      toast("NOVA 停了下来，重新组织语言 / NOVA PAUSED");
      return;
    }
    if(act==="story-history"){
      captureV4Draft();
      novaHistoryOpen = !novaHistoryOpen;
      save(); rerenderKeepScroll();
      return;
    }
    if(act==="story-history-close"){
      novaHistoryOpen = false;
      rerenderKeepScroll();
      return;
    }
    if(act==="story-confirm"){
      captureV4Draft();
      var SC = FAB.v4&&FAB.v4.story;
      var sctx = FAB.novaEngine.buildContext(state);
      var conclusion = SC.conclusion(state,state.story||SC.default());
      state.novaConclusion = conclusion;
      state.novaPhase = "story";
      state.story.conclusionReady = true;
      novaAppend("nova","这是我们一起确认过的结论。你的原话与我的分析分开保存，没有被合并。","conclusion",{act:5,emotion:"acknowledge",scene:"conclusion",conclusion:conclusion});
      if(!state.novaSuggestions||state.novaSuggestions.length!==3){
        state.novaSuggestions = FAB.novaEngine.suggestions(sctx,state.novaChat||[]);
      }
      save(); rerenderKeepScroll();
      toast("共同结论与三项行动已生成 / CONCLUSION READY");
      return;
    }
    if(act==="nova-decide"){
      var idx = parseInt(el.dataset.index,10);
      var choice = el.dataset.choice;
      if(state.novaSuggestions && state.novaSuggestions[idx]){
        state.novaSuggestions[idx].status = choice;
        state.novaChoice = state.novaChoice || choice;
        if(choice==="edit"){ novaEditing = idx; }
        else{
          novaEditing = null;
          if(choice==="accept") state.novaSuggestions[idx].editText = "";
        }
        state.novaClosing = false; state.novaEnded = false;
        save(); rerenderKeepScroll();
        toast("决定已记录，结束对话后写入档案 / DECISION SAVED");
      }
      return;
    }
    if(act==="nova-save-edit"){
      var ei = parseInt(el.dataset.index,10);
      var ta = document.getElementById("nova-edit-"+ei);
      if(state.novaSuggestions && state.novaSuggestions[ei]){
        state.novaSuggestions[ei].editText = ta?ta.value.trim():"";
        state.novaSuggestions[ei].status = "edit";
        state.novaRework = state.novaSuggestions[ei].editText;
        if(!state.novaChoice) state.novaChoice = "edit";
      }
      novaEditing = null;
      state.novaClosing = false; state.novaEnded = false;
      save(); rerenderKeepScroll(); toast("修改已保存 / REVISION SAVED");
      return;
    }
    if(act==="nova-reset"){
      var ri = parseInt(el.dataset.index,10);
      if(state.novaSuggestions && state.novaSuggestions[ri]){
        state.novaSuggestions[ri].status = null;
        state.novaSuggestions[ri].editText = "";
        state.novaClosing = false; state.novaEnded = false;
        if(!state.novaSuggestions.some(function(s){return !!s.status;})) state.novaChoice=null;
        novaEditing = null; save(); rerenderKeepScroll();
      }
      return;
    }
    if(act==="nova-own-save"){
      var own = document.getElementById("nova-own-action");
      state.novaOwnAction = own?own.value.trim():"";
      save(); rerenderKeepScroll();
      toast("补充行动已保存 / OWN ACTION SAVED");
      return;
    }
    if(act==="nova-end"){
      var complete = (state.novaSuggestions||[]).length===3 &&
        state.novaSuggestions.every(function(s){return !!s.status;});
      if(!complete){ toast("请先完成三项建议的决定 / 3 DECISIONS REQUIRED"); return; }
      state.story = state.story || (FAB.v4&&FAB.v4.story.default());
      state.story.act = 6; state.story.phase = "farewell";
      state.story.scene = "farewell"; state.story.emotion = "farewell";
      state.novaPhase = "closing"; state.novaEnded = true; state.novaClosing = true;
      if(!(state.novaChat||[]).some(function(msg){return msg&&msg.kind==="closing";})){
        novaAppend("nova",FAB.v4?FAB.v4.story.CLOSING:"这次研究让我明白，物品能够留下一个时代的痕迹，却无法代替那个时代的人讲述自己的生活。","closing",{act:6,emotion:"farewell",scene:"farewell"});
      }
      save(); rerenderKeepScroll();
      toast("研究结束，最终档案已生成 / ARCHIVE READY");
      return;
    }
    if(act==="edit-report"){
      state.submitted = false;
      novaHistoryOpen = false;
      novaEditing = null;
      save(); rerenderKeepScroll();
      toast("报告已解锁，可重新编辑 / REPORT UNLOCKED");
      return;
    }
    if(act==="final-toggle"){
      var sid = el.dataset.id;
      finalCollapsed[sid] = finalCollapsed[sid]!==true;
      rerenderKeepScroll();
      return;
    }
    if(act==="final-edit-action"){
      finalEditing = parseInt(el.dataset.index,10);
      rerenderKeepScroll();
      var editor = document.getElementById("final-action-edit-"+finalEditing);
      if(editor && editor.focus) editor.focus();
      return;
    }
    if(act==="final-cancel-edit"){
      finalEditing = null; rerenderKeepScroll(); return;
    }
    if(act==="final-save-action"){
      var fi = parseInt(el.dataset.index,10);
      var field = document.getElementById("final-action-edit-"+fi);
      var newText = field?field.value.trim():"";
      if(!newText){ toast("行动内容不能为空 / ACTION REQUIRED"); return; }
      if(state.novaSuggestions && state.novaSuggestions[fi]){
        state.novaSuggestions[fi].editText = newText;
        state.novaSuggestions[fi].status = "edit";
        state.novaRework = newText;
        if(!state.novaChoice) state.novaChoice = "edit";
        save();
      }
      finalEditing = null; rerenderKeepScroll();
      toast("行动已更新并写入档案 / ACTION UPDATED");
      return;
    }
    if(act==="save-archive"){
      state.archiveSavedAt = new Date().toISOString();
      save(); rerenderKeepScroll();
      toast("档案已保存 / ARCHIVE SAVED");
      return;
    }
    if(act==="export-pdf"){ exportPdf(); return; }
    if(act==="export"){ exportArchive(); }
    if(act==="reset"){
      if(window.confirm("确定要清除全部研究记录并重新开始吗？此操作不可撤销。")){
        state = defaultState(); save(); goto("#/home"); toast("研究记录已清除 / ARCHIVE RESET");
      }
    }
  });

  document.addEventListener("keydown",function(e){
    /* Observation terminal owns Escape (overlays, lens, explode collapse).
       The legacy global shortcut must not tear down an active 3D session. */
    if(e.key==="Escape" && document.body.dataset.route!=="artifact" &&
       location.hash!=="#/archive" && location.hash!=="#/home"){
      goto("#/archive");
    }
  });

  /* PDF export uses the browser's print pipeline: a clean archival print
     sheet is generated from the same state, no third-party dependency. */
  function buildPrintArchive(){
    var sections = finalArchiveSections(true);
    var savedAt = state.archiveSavedAt
      ? new Date(state.archiveSavedAt).toLocaleString("zh-CN",{hour12:false})
      : "—";
    return `
      <div class="ps-head">
        <div><div class="ps-eyebrow">FINAL ARCHIVE / FAB-2026-001-R</div>
          <h1>FINAL ARCHIVE</h1>
          <p>2026年当代生活观察与个人行动档案</p>
          <div class="ps-sub">A DIALOGUE ACROSS TIME / 来自未来的对话</div></div>
        <div class="ps-mark">FAB<br><b>2026</b><br>ARCHIVE</div>
      </div>
      <div class="ps-closing">
        <p>研究报告已完成。</p>
        <p>有些物品会随着时间消失，但它们所承载的生活值得被记住。</p>
        <p>我们研究过去，是为了重新理解现在。</p>
      </div>
      <div class="ps-meta">
        <span>ARTIFACTS 05 / 05</span><span>DIALOGUE NOVA v2.6</span>
        <span>DIRECTIONS ${selectedDirections().length} / 3</span><span>LAST SAVED ${esc(savedAt)}</span>
      </div>
      ${sections.map(function(s){return finalSectionHTML(s,true);}).join("")}
      <div class="ps-footer">
        <span>FUTURE ARCHAEOLOGY BUREAU</span><span>ARCHIVE COMPLETED</span><span>2026 — BEYOND TIME</span>
      </div>`;
  }

  function exportPdf(){
    var sheet = document.getElementById("print-sheet");
    if(!sheet) return;
    sheet.innerHTML = buildPrintArchive();
    document.body.classList.add("printing-pdf");
    var cleanup = function(){
      document.body.classList.remove("printing-pdf");
      if(window.removeEventListener) window.removeEventListener("afterprint",cleanup);
      sheet.innerHTML = "";
    };
    if(window.addEventListener) window.addEventListener("afterprint",cleanup);
    setTimeout(function(){
      if(typeof window.print==="function") window.print(); else cleanup();
    },60);
    toast("正在生成 PDF / 请在打印窗口中选择「另存为 PDF」");
  }

  function exportArchive(){
    var chosen = selectedDirections();
    var picked = pickNova();
    var advice = state.novaChoice==="revise"&&state.novaRework?state.novaRework:(picked.artifact?picked.artifact.nova:FAB.novaDefault);
    var lines = [
      "========================================================",
      "FUTURE ARCHAEOLOGY BUREAU / 未来考古局",
      "PERSONAL FINAL ARCHIVE / 个人最终档案",
      "FILE ID: FAB-2026-001-R",
      "========================================================",
      "",
      "【核心表达】我们研究过去，是为了重新理解现在。",
      "",
      "一、已归档文物 / ARTIFACTS (5/5)"
    ];
    FAB.artifacts.forEach(function(a){
      lines.push("  "+a.num+" "+a.cn+" / "+a.en+" ["+a.code+"]");
      lines.push("     观察记录: "+(state.notes[a.id]||"（未填写）"));
    });
    lines.push("  时间透镜发现: "+lensFoundSummary());
    FAB.artifacts.forEach(function(a){
      var c=(state.chapters||{})[a.id];
      if(c&&c.answer) lines.push("     第"+a.num+"章你的回答: "+c.answer+" [分支 "+(c.branch||"—")+" / 发现 "+(c.discovered||0)+"]");
      if(c&&c.note) lines.push("     第"+a.num+"章调查记录: "+c.note);
    });
    lines.push("","二、2026年当代人类生活观察报告 / REPORT");
    [["观察记录","observation"],["个人思考","thinking"],["研究疑问","question"],["未来展望","future"]].forEach(function(f){
      lines.push("  ["+f[0]+"] "+(state.report[f[1]]||"（未填写）"));
    });
    lines.push("","三、生活行动方向 / SELECTED DIRECTIONS");
    chosen.forEach(function(d){ lines.push("  "+d.cn+" / "+d.en+" → "+d.action); });
    if(!chosen.length) lines.push("  （未选择）");
    lines.push("","四、NOVA 个性化反馈 / PERSONALIZED FEEDBACK");
    chosen.forEach(function(d){ lines.push("  ["+d.cn+"] "+d.nova); });
    if(!chosen.length) lines.push("  （未选择方向，未生成个性化反馈）");
    lines.push("","五、与 NOVA 的完整对话 / FULL DIALOGUE HISTORY");
    lines.push("  叙事状态: ACT "+((state.story&&state.story.act)||"—")+" / STANCE "+((state.story&&state.story.stance)||"—"));
    var chat = Array.isArray(state.novaChat)?state.novaChat:[];
    if(chat.length){
      chat.forEach(function(msg,i){
        lines.push("  ["+String(i+1).padStart(2,"0")+"] "+String(msg.role||"").toUpperCase()+" / "+(msg.stage||"—")+" / "+(msg.kind||"—"));
        lines.push("      "+(msg.text||"").replace(/\n/g,"\n      "));
        if(msg.conclusion){
          lines.push("      共同结论 / CO-AUTHORED CONCLUSION");
          [["你的原始观察",msg.conclusion.observation],["对话中逐渐明确",msg.conclusion.clarified],
           ["你产生的新思考",msg.conclusion.thinking],["仍然存在的疑问",msg.conclusion.question],
           ["你愿意尝试的行动",msg.conclusion.action],["归属说明",msg.conclusion.credit]].forEach(function(row){
            lines.push("        ["+row[0]+"] "+(row[1]||""));
          });
        }
      });
    }else{
      lines.push("  你的回答: "+(state.novaAnswer||"（未回复）"));
    }
    if(state.novaConclusion&&!chat.some(function(msg){return msg&&msg.conclusion;})){
      lines.push("  共同结论 / CO-AUTHORED CONCLUSION");
      lines.push("  [你的原始观察] "+(state.novaConclusion.observation||""));
      lines.push("  [NOVA 的整理] "+(state.novaConclusion.thinking||""));
      lines.push("  [归属说明] "+(state.novaConclusion.credit||""));
    }
    lines.push("","六、NOVA 三条建议 / THREE PROPOSALS");
    if(state.novaSuggestions.length){
      state.novaSuggestions.forEach(function(s){
        lines.push("  ["+s.n+"] "+s.title);
        lines.push("      来源: "+s.source);
        lines.push("      理由: "+s.text);
        lines.push("      具体行动: "+s.action);
        if(s.status==="edit"&&s.editText) lines.push("      你的修改: "+s.editText);
        lines.push("      决定: "+novaDecisionText(s));
      });
    }else{
      lines.push("  "+advice);
      lines.push("  你的决定: "+(state.novaChoice==="accept"?"接受":state.novaChoice==="revise"?"已修改":state.novaChoice==="hold"?"暂不采纳":"未记录"));
    }
    if(state.novaOwnAction) lines.push("  你自己补充的行动: "+state.novaOwnAction);
    lines.push("","七、NOVA 结束语 / CLOSING MESSAGE");
    FAB.novaEngine.CLOSING.split("\n").forEach(function(l){lines.push("  "+l);});
    lines.push("","--------------------------------------------------------",
      "FUTURE ARCHAEOLOGY BUREAU / ARCHIVE COMPLETED",
      "2026 — BEYOND TIME",
      "Generated by FUTURE ARCHAEOLOGY BUREAU / A Dialogue Across Time",
      "========================================================");
    var blob = new Blob(["\ufeff"+lines.join("\n")],{type:"text/plain;charset=utf-8"});
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href=url; a.download="未来考古局-个人最终档案-FAB-2026-001-R.txt";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(url);},1200);
    toast("个人档案已导出 / ARCHIVE EXPORTED");
  }

  /* ---------------- ambient particle field ---------------- */
  function initParticles(){
    var canvas = document.getElementById("particle-canvas");
    if(!canvas) return;
    var ctx = canvas.getContext("2d");
    var w=0,h=0,pts=[],dpr=Math.min(window.devicePixelRatio||1,2);
    function resize(){
      w=window.innerWidth; h=window.innerHeight;
      canvas.width=w*dpr; canvas.height=h*dpr;
      canvas.style.width=w+"px"; canvas.style.height=h+"px";
      ctx.setTransform(dpr,0,0,dpr,0,0);
      var count = Math.min(84,Math.max(38,Math.floor(w*h/24000)));
      pts = [];
      for(var i=0;i<count;i++){
        pts.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.4+.35,
          vx:(Math.random()-.5)*.16,vy:(Math.random()-.5)*.12,a:Math.random()*.4+.12});
      }
    }
    function tick(){
      ctx.clearRect(0,0,w,h);
      for(var i=0;i<pts.length;i++){
        var p=pts[i];
        p.x+=p.vx; p.y+=p.vy;
        if(p.x<-10)p.x=w+10; if(p.x>w+10)p.x=-10;
        if(p.y<-10)p.y=h+10; if(p.y>h+10)p.y=-10;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle="rgba(131,185,255,"+p.a+")"; ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    resize(); window.addEventListener("resize",resize); tick();
  }

  function initClock(){
    var el = document.getElementById("system-time");
    function upd(){
      var d=new Date();
      el.textContent=[d.getHours(),d.getMinutes(),d.getSeconds()].map(function(n){return String(n).padStart(2,"0");}).join(":");
    }
    upd(); setInterval(upd,1000);
  }

  /* ---------------- boot ---------------- */
  window.addEventListener("hashchange",function(){
    transact();
    setTimeout(render,210); // swap content while the deconstruction slices cover the screen
  });
  document.addEventListener("DOMContentLoaded",function(){
    if(!location.hash) location.hash="#/start";
    initParticles(); initClock(); render();
  });
})();
