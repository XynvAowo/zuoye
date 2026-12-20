/* ============================================================
   FAB / V8 — APPLICATION LAYER
   Renders the whole experience through app.js's render hook.
   Reuses: FAB.artifacts / research / scenes / lensSpots / v5
   chapters+portrait / v4 story feedback / existing localStorage
   state shape. Owns: home, first-contact, archive table, darkroom
   dual-mode research, time lens, and editorial final archive.
   ============================================================ */
(function(){
  "use strict";
  var FAB = window.FAB; if(!FAB) return;
  var esc = function(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); };
  var DEBUG_MODE = /[?&]debug=1/.test(location.search);

  var ctx=null, term=null, lens=null, modeOverride=null, indexOpen=false;
  var currentId=null, keyHandler=null, audio=null, audioOn=false, pendingPart=null;
  /* V11.2 — same-route re-renders are local interactions; keep the reader's
     position. Only a different view/param starts from the top. */
  var lastRenderKey=null;
  var startScroll=null, currentArtifact=null;
  var connTimers=[], connRaf=0, connRunning=false, connMode="begin";
  var pendingLensOpen=false, pendingCue=null, cueClickBound=false, stageClickBound=false, lastArtifactParam=null;

  /* V11 — one research path, shared by the terminal, the lens and the
     dialogue. Stages remain freely selectable; nothing is gated. */
  var STAGES=[
    {n:"01",zh:"文物选择",en:"OBJECT SELECTION"},
    {n:"02",zh:"三维考察",en:"STRUCTURAL OBSERVATION"},
    {n:"03",zh:"时间透镜",en:"TIME LENS"},
    {n:"04",zh:"研究对话",en:"RESEARCH DIALOGUE"},
    {n:"05",zh:"文物归档",en:"ARCHIVE"}
  ];
  /* V11.1 — the terminal NOVA speaks from the artifact and what the visitor
     has actually done. Several lines per artifact avoid repeating one script. */
  var NOVA_TIPS={
    phone:[
      "可以试着观察屏幕之外的部分。它与使用者之间还有哪些联系？",
      "注意那些看不见的接缝。它们决定了一块玻璃如何被交付到手里。",
      "你已经读过零件档案。若把通知声音也算作结构的一部分，会发生什么？"
    ],
    earbuds:[
      "注意观察耳机的结构，它如何帮助人们建立自己的空间？",
      "充电盒反复开合的动作，也许比耳机本身更能说明使用的节奏。",
      "如果边界可以随身携带，人们什么时候会愿意把它摘下来？"
    ],
    takeout:[
      "除了食物本身，包装还记录了哪些生活过程？",
      "看一眼封口与折痕：这顿饭在抵达你之前，经过了几次交接？",
      "时间被压缩得越短，被省下来的那段去了哪里？"
    ],
    photo:[
      "除了照片中的人物，画面里的环境是否也值得关注？",
      "纸张的边缘和背面的痕迹，有时比正面说得更诚实。",
      "如果这张照片没有被保存下来，那一天会以什么方式留在记忆里？"
    ],
    letter:[
      "试着观察信纸、信封和文字之间的关系。",
      "折痕会记住阅读的次数。纸张本身也参与了这段交流。",
      "墨迹的深浅与涂改，是即时消息会自动抹去的部分。"
    ]
  };
  var NOVA_VIEWS={
    phone:[
      "我原本以为手机只是接收信息的工具。现在我开始想：它也在替人决定什么时候可以被打扰。",
      "这些精密组件让距离变短，却没有自动让注意力变得完整。"
    ],
    earbuds:[
      "它可以将声音传递到一个人的耳边。我更想知道，人们为什么会如此需要一个属于自己的声音空间。",
      "边界本身没有好坏。我关心的是，它是被选择的，还是被默认的。"
    ],
    takeout:[
      "这个容器的结构并不复杂，却连接着一套庞大而沉默的生活系统。",
      "便利让过程从眼前消失。可那些被省略的动作，仍然由某个人完成。"
    ],
    photo:[
      "我原本以为，保存一张照片就等于保存了一段记忆。现在我开始怀疑，照片之外的声音和感受，是否才是更难被保存的部分。",
      "同一道菜拍了三十次，留下的是三十个角度，还是一次被延后的品尝？"
    ],
    letter:[
      "纸张、墨迹和折痕都可以被归档，但一封信真正传递的东西，似乎并不完全存在于材料之中。",
      "速度解决了抵达的问题，却没有解决被理解的问题。这让我很好奇。"
    ]
  };
  var STAGE_COPY={
    phone:"我们已经看到了它精密的内部结构。但那些电子组件如何改变了人们的注意力和联系方式？时间透镜也许能提供新的线索。",
    earbuds:"它可以将声音传递到一个人的耳边。不过，我更想知道，人们为什么会如此需要一个属于自己的声音空间。",
    takeout:"这个容器的结构并不复杂，但它背后似乎连接着一个更加复杂的生活系统。让我们看看食物是如何抵达使用者手中的。",
    photo:"我们可以分析纸张和印刷材料，却无法仅凭这些结构理解照片为何值得保存。也许需要重新进入它所记录的那个时代。",
    letter:"纸张、墨迹和折痕都可以被归档。但一封信真正传递的东西，似乎并不完全存在于材料之中。"
  };
  function v11State(id){
    var s=state(); if(!s) return {done:[false,false,false,false,false],cue:{}};
    s.v11Ops=s.v11Ops||{}; s.v11Cues=s.v11Cues||{};
    var op=s.v11Ops[id]||{}, cue=s.v11Cues[id]||{};
    var pr=artifactProgress(id), ch=(s.chapters||{})[id]||{};
    return {
      done:[true,!!(op.rotated||op.exploded||op.viewed||pr.read>0),pr.found>0,
        ch.stage==="reflect"||ch.stage==="done",pr.done],
      cue:cue, progress:pr, chapter:ch
    };
  }
  function stageNavHTML(id,active){
    var v=v11State(id), s=state();
    return '<nav class="v11-stages" aria-label="研究阶段 / RESEARCH PATH">'+
      '<span class="v11-stages-label">RESEARCH PATH <i>/ 研究路径</i></span>'+
      '<div class="v11-stage-list">'+STAGES.map(function(st,i){
        var done=v.done[i] && i!==active;
        return '<button type="button" class="v11-stage'+(i===active?" current":"")+(done?" done":"")+'" '+
          'data-v11-stage="'+st.n+'" data-id="'+esc(id)+'" '+(i===active?'aria-current="step"':'')+'>'+
          '<span class="n">'+st.n+'</span><span class="zh">'+st.zh+'</span><span class="en">'+st.en+'</span>'+
          '<i class="mark">'+(done?"✓":i===active?"●":"○")+'</i></button>';
      }).join("")+'</div>'+
      '<span class="v11-stages-status">'+(s&&s.completed.indexOf(id)>-1?"ARCHIVED":"自由研究 / OPEN")+'</span>'+
    '</nav>';
  }
  function cueState(id){
    var s=state(); if(!s) return null;
    s.v11Cues=s.v11Cues||{};
    return s.v11Cues[id]=s.v11Cues[id]||{};
  }
  function cueHTML(kind,id){
    var close='<button type="button" class="v11-cue-dismiss" data-v11-cue-action="dismiss" data-kind="'+kind+'" aria-label="关闭引导">✕</button>';
    if(kind==="3d"){
      return '<div class="v11-cue-text"><b>NOVA / 下一步建议</b><p>“'+esc(STAGE_COPY[id]||STAGE_COPY.phone)+'”</p></div>'+
        '<div class="v11-cue-actions"><button type="button" class="v11-cue-primary" data-v11-cue-action="lens" data-id="'+esc(id)+'">进入时间透镜 <span>ENTER TIME LENS →</span></button>'+
        '<button type="button" data-v11-cue-action="continue" data-kind="3d">继续三维观察</button>'+
        '<button type="button" data-v11-cue-action="switch">切换其他文物</button></div>'+close;
    }
    if(kind==="lens"){
      return '<div class="v11-cue-text"><b>NOVA / 生活现场</b><p>“这些生活现场提供了许多仅凭物品结构无法获得的信息。也许现在，我们可以尝试讨论这件物品对当时的人们意味着什么。”</p></div>'+
        '<div class="v11-cue-actions"><button type="button" class="v11-cue-primary" data-v11-cue-action="dialogue" data-id="'+esc(id)+'">与 NOVA 讨论研究发现 <span>RESEARCH DIALOGUE →</span></button>'+
        '<button type="button" data-v11-cue-action="continue" data-kind="lens">继续探索生活场景</button>'+
        '<button type="button" data-v11-cue-action="back3d">返回三维观察</button></div>'+close;
    }
    return '';
  }
  function showCue(kind,id,host){
    if(!host||!ctx||!id) return;
    var c=cueState(id); if(!c||c[kind]) return;
    c[kind]=true; ctx.save();
    var old=host.querySelector(".v11-nova-cue"); if(old) old.remove();
    var box=document.createElement("aside");
    box.className="v11-nova-cue cue-"+kind;
    box.setAttribute("role","status");
    box.innerHTML=cueHTML(kind,id);
    host.appendChild(box);
    if(FAB.nova3d){ FAB.nova3d.state(kind==="lens"?"discovery":"speaking"); FAB.nova3d.pulse("discovery",1000); }
  }
  function noteOp(id,kind){
    var s=state(); if(!s||!id) return;
    s.v11Ops=s.v11Ops||{};
    var op=s.v11Ops[id]=s.v11Ops[id]||{};
    if(!op[kind]){ op[kind]=true; ctx.save(); }
    if(kind!=="rotated" && !cueState(id)["3d"] && v11State(id).done[1]) showCue("3d",id,document.querySelector("#v8-term"));
  }
  function state(){ return ctx?ctx.state:null; }
  function ids(){ return FAB.artifacts.map(function(a){return a.id;}); }
  function art(id){ return FAB.artifacts.filter(function(x){return x.id===id;})[0]||FAB.artifacts[0]; }
  function found(id,c){ return c?c.chapterFound(id):0; }

  /* --------------------------------------------------- START SCREEN (V9) */
  function startHTML(){
    var s=state();
    var started=!!(s.started||s.completed.length||Object.keys(s.chapters||{}).length||s.submitted);
    var imgs=((FAB.sceneImages&&FAB.sceneImages.phone)||[]).map(function(u){return String(u).replace(/"/g,"");});
    var scenes=[imgs[0]||'assets/scenes/phone-01.jpg',imgs[1]||'assets/scenes/phone-02.jpg',
      (FAB.sceneImages&&FAB.sceneImages.letter&&FAB.sceneImages.letter[2])||'assets/scenes/letter-03.jpg'];
    window.FAB.coverScenes=scenes;
    return '<div class="v91-cover-page">'+
      '<section class="v91-cover" id="v91-cover">'+
        '<div class="v91-cover-space" id="v91-cover-space" aria-hidden="true"></div>'+
        /* V11.1 — the flat photo strata are gone; the fragments live inside
           the real WebGL MEMORY CORE instead of on 2-D background plates. */
        '<div class="v102-cover-ghost" aria-hidden="true">2026</div>'+
        '<div class="v102-cover-core" aria-hidden="true">'+
          '<span class="v102-core-mark">◈ MEMORY CORE / 记忆核心</span>'+
          '<span class="v102-core-line"></span>'+
          '<span class="v102-core-read">05 ARTIFACT FRAGMENTS → NOVA<br>SIGNAL / STABLE · 2026—∞</span></div>'+
        '<div class="v102-cover-rail" aria-hidden="true"><span>来自未来的对话</span><span>A CONVERSATION FROM THE FUTURE</span></div>'+
        '<div class="v11-cover-apparatus" aria-hidden="true">'+
          '<div class="v11-apparatus-rings"><i></i><i></i><i></i></div>'+
          '<div class="v11-apparatus-slice s1"></div><div class="v11-apparatus-slice s2"></div>'+
          '<div class="v11-apparatus-scan"></div>'+
          '<div class="v11-apparatus-trace"><i></i><i></i><i></i><i></i></div>'+
          '<div class="v11-apparatus-index">'+FAB.artifacts.map(function(a,i){
            return '<span class="ai'+i+'"><b>0'+(i+1)+'</b>'+FAB.artifactGlyphs[a.id]+'</span>';
          }).join("")+'</div>'+
        '</div>'+
        '<div class="v11-cover-meta" aria-hidden="true"><span>FAB / DIGITAL ARCHIVE</span><span>TEMPORAL LINK / 2026</span>'+
          '<span>OBJECT COLLECTION / 05</span><span>NOVA SIGNAL / ONLINE</span></div>'+
        '<div class="v91-cover-noise" aria-hidden="true"></div>'+
        '<nav class="v91-cover-nav"><span class="mark">▣ FAB / FUTURE ARCHAEOLOGY BUREAU</span>'+
          '<span class="edition">EDITIONS / 2026 · VOLUME 001</span>'+
          '<span class="live">● SIGNAL ACTIVE</span></nav>'+
        '<div class="v91-cover-stage">'+
          '<div class="v91-cover-kicker">A CONVERSATION FROM THE FUTURE / 来自未来的对话</div>'+
          '<h1 class="v91-cover-word" id="v91-cover-word">FUTURE<span class="v11-title-outline" aria-hidden="true">FUTURE</span></h1>'+
          '<div class="v91-cover-word2"><span>ARCHAEOLOGY<i class="v11-title-rule" aria-hidden="true"></i></span><span>BUREAU</span></div>'+
          '<div class="v91-cover-cn">未来考古局 <small>FAB / 001</small></div>'+
          '<div class="v91-cover-nova" data-nova="cover" aria-hidden="true"></div>'+
          '<p class="v91-cover-line">2026 — THE ARCHIVE OF EVERYDAY LIFE<br><span>从未来回望，我们如何重新理解今天的生活？</span></p>'+
        '</div>'+
        '<div class="v91-cover-bottom">'+
          '<div class="v91-cover-caption"><b>Meet five ordinary things.</b><span>The future remembers what the present overlooked.</span></div>'+
          '<button class="v91-cover-scroll" id="v91-cover-scroll">SCROLL TO EXPLORE 05 ARTIFACTS <i>→</i></button>'+
          '<div class="v91-cover-actions">'+
            (started?'<button class="v91-cover-enter" data-v9-begin="resume"><b>继续研究</b><span>RESUME EXPLORATION →</span></button>'+
                     '<button class="v91-cover-replay" data-v9-begin="cover">REPLAY COVER</button>'
                    :'<button class="v91-cover-enter" data-v9-begin="begin"><b>开启研究</b><span>BEGIN EXPLORATION →</span></button>')+
          '</div>'+
        '</div>'+
        '<div class="v91-cover-index">01 PHONE · 02 AUDIO · 03 CONTAINER · 04 PHOTO · 05 LETTER</div>'+
      '</section>'+
      '<div class="v91-cover-tail" id="v91-cover-tail"><div class="tail-inner">'+
        '<span>FIVE OBJECTS / ONE DIALOGUE</span><span>FAB-2026-001 · LOCAL PROGRESS AUTOSAVES</span>'+
      '</div></div></div><div class="v9-cover-mask" id="v9-cover-mask"></div>';
  }

  function bindStart(){
    var cover=document.querySelector("#v91-cover");
    if(!cover) return;
    var space=cover.querySelector("#v91-cover-space");
    if(space&&FAB.cover3d) FAB.cover3d.mount(space,FAB.coverScenes||[]);
    var novaMount=cover.querySelector('[data-nova="cover"]');
    if(novaMount&&FAB.nova3d) FAB.nova3d.mount(novaMount,{theme:"cover",state:"idle"});
    var stage=cover.querySelector(".v91-cover-stage");
    cover.addEventListener("pointermove",function(e){
      var x=(e.clientX/window.innerWidth-.5)*2, y=(e.clientY/window.innerHeight-.5)*2;
      if(stage){ stage.style.setProperty("--mx",(x*9)+"px"); stage.style.setProperty("--my",(y*6)+"px"); }
      if(FAB.cover3d) FAB.cover3d.pointer(x,y);
    });
    var onScroll=function(){
      var p=Math.min(1,Math.max(0,window.scrollY/Math.max(1,window.innerHeight*.9)));
      cover.style.setProperty("--p",p.toFixed(3));
      if(FAB.cover3d) FAB.cover3d.progress(p);
    };
    if(startScroll) window.removeEventListener("scroll",startScroll);
    startScroll=onScroll;
    window.addEventListener("scroll",startScroll,{passive:true}); onScroll();
    var scrollBtn=cover.querySelector("#v91-cover-scroll");
    if(scrollBtn) scrollBtn.addEventListener("click",function(){ window.scrollTo({top:window.innerHeight*.75,behavior:"smooth"}); });
    document.querySelectorAll("[data-v9-begin]").forEach(function(b){
      b.addEventListener("click",function(){
        var mode=b.dataset.v9Begin;
        if(mode==="cover"){
          cover.classList.remove("leaving"); void cover.offsetWidth; cover.classList.add("leaving");
          setTimeout(function(){cover.classList.remove("leaving");},860); return;
        }
        var mask=document.getElementById("v9-cover-mask");
        cover.classList.add("leaving"); if(mask) mask.classList.add("run");
        if(FAB.cover3d&&FAB.cover3d.dissolve) FAB.cover3d.dissolve();
        if(FAB.nova3d) FAB.nova3d.pulse("discovery",1400);
        connMode=mode;
        setTimeout(function(){ if(ctx) ctx.goto("#/connection"); },540);
      });
    });
  }

  /* One shared sculpture is moved into whichever view mounts it.
     The cover handles its own NOVA composition inside bindStart(). */
  function mountActiveNova(host,view){
    if(view==="start"||view==="connection"||!FAB.nova3d) return;
    var node=host.querySelector("[data-nova]"); if(!node) return;
    var kind=node.dataset.nova||"";
    var theme=(kind==="terminal"?"terminal":(kind==="archive"?"archive":(kind==="final"?"farewell":(kind==="prologue"?"connecting":"warm"))));
    var st=node.dataset.state||(kind==="dialogue"?"thinking":"idle");
    FAB.nova3d.mount(node,{theme:theme,state:st});
    FAB.nova3d.state(st);
  }

  /* --------------------------------------------------- THE MEMORY CONNECTION
     A four-beat spatial transition: cover typography deconstructs, archive
     fragments stream past, NOVA assembles, then the research system opens. */
  function connectionHTML(){
    var imgs=[];
    ["phone","earbuds","takeout","photo","letter"].forEach(function(id,i){
      var list=(FAB.sceneImages&&FAB.sceneImages[id])||[];
      var u=list[i%list.length]||"assets/scenes/"+id+"-01.jpg";
      imgs.push('<figure class="v10-frag f'+i+'" style="--i:'+i+'"><img src="'+esc(String(u).replace(/"/g,""))+'" alt=""><figcaption>0'+(i+1)+' / '+
        ['PHONE','AUDIO','CONTAINER','PHOTO','LETTER'][i]+'</figcaption></figure>');
    });
    var glyphs=FAB.artifacts.map(function(a,i){
      return '<span class="v10-glyph g'+i+'">'+FAB.artifactGlyphs[a.id]+'</span>';
    }).join("");
    var lattice=Array.from({length:18},function(_,i){
      var pos=i%3===0?'left:'+(4+(i%5)*3)+'%;top:'+(8+Math.floor(i/3)*15)+'%;'
        :i%3===1?'right:'+(5+(i%4)*3)+'%;top:'+(11+Math.floor(i/3)*14)+'%;'
        :'left:'+(42+(i%6)*2)+'%;top:'+(6+Math.floor(i/3)*15)+'%;';
      return '<b style="'+pos+'">'+String(i+1).padStart(2,"0")+'</b>';
    }).join("");
    return '<section class="v10-conn" id="v10-conn" data-phase="0">'+
      '<div class="v10-conn-grid" aria-hidden="true"></div>'+
      '<div class="v11-conn-spectrum" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
      '<div class="v11-conn-lattice" aria-hidden="true">'+lattice+'</div>'+
      '<div class="v10-conn-stream" aria-hidden="true">'+imgs+glyphs+'</div>'+
      '<div class="v10-conn-noise" aria-hidden="true"></div>'+
      '<div class="v10-conn-nova" data-nova="connection" aria-hidden="true"></div>'+
      '<div class="v10-conn-stage">'+
        '<div class="v10-conn-mark">▣ FAB / FUTURE ARCHAEOLOGY BUREAU <span>THE MEMORY CONNECTION</span></div>'+
        '<div class="v10-conn-title" data-caption="0"><b>INITIALIZING CONNECTION</b><span>正在建立连接</span></div>'+
        '<div class="v10-conn-title" data-caption="1"><b>ACCESSING ARCHIVE / 2026</b><span>正在读取 2026 年生活档案</span></div>'+
        '<div class="v10-conn-title" data-caption="2"><b>CO-RESEARCHER NOVA</b><span>SIGNAL DETECTED · 辅助研究员 NOVA 已连接</span></div>'+
        '<div class="v10-conn-title" data-caption="3"><b>RESEARCH SYSTEM ONLINE</b><span>研究系统已开启</span></div>'+
        '<div class="v10-conn-lines" data-caption="2"><p>连接成功。你好，我是 NOVA，未来考古局的辅助研究员。</p>'+
          '<p>在我们的时代，这些曾经普通的日常物品，已经成为理解 2026 年人类生活的重要线索。</p></div>'+
      '</div>'+
      '<div class="v10-conn-foot"><span data-v10-phase>01 / 04 · DECONSTRUCT</span>'+
        '<div class="v10-conn-track"><i></i></div>'+
        '<button type="button" data-v10-skip>SKIP / 跳过 <b>→</b></button></div>'+
      '</section>';
  }

  function connClear(){
    connTimers.forEach(clearTimeout); connTimers=[];
    if(connRaf){ cancelAnimationFrame(connRaf); connRaf=0; }
    connRunning=false;
  }
  function bindConnection(){
    var root=document.getElementById("v10-conn"); if(!root) return;
    connClear(); connRunning=true;
    var reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
    var novaHost=root.querySelector('[data-nova="connection"]');
    if(FAB.nova3d&&novaHost){ FAB.nova3d.mount(novaHost,{theme:"connecting",state:"formation",formation:0}); }
    var track=root.querySelector(".v10-conn-track i");
    var label=root.querySelector("[data-v10-phase]");
    var phases=["01 / 04 · DECONSTRUCT","02 / 04 · TIME TRAVEL","03 / 04 · NOVA FORMATION","04 / 04 · SYSTEM ONLINE"];
    var marks=[0,.19,.42,.78,1];
    function setPhase(n){
      root.dataset.phase=String(n);
      if(label) label.textContent=phases[Math.min(3,n)];
      if(FAB.nova3d){ if(n>=2) FAB.nova3d.state("connecting"); else FAB.nova3d.state("formation"); }
    }
    var DUR=reduced?900:4800;
    var t0=performance.now();
    function tick(now){
      if(!connRunning||!document.contains(root)) return;
      var p=Math.min(1,(now-t0)/DUR);
      var seg=p<.19?0:p<.42?1:p<.78?2:3;
      if(Number(root.dataset.phase)!==seg) setPhase(seg);
      if(track) track.style.transform="scaleX("+p.toFixed(3)+")";
      /* NOVA formation is the spine of the transition: 12% -> 100%. */
      var form=Math.max(.12,Math.min(1,(p-.18)/.6));
      if(FAB.nova3d) FAB.nova3d.formation(form);
      connRaf=requestAnimationFrame(tick);
    }
    connRaf=requestAnimationFrame(tick);
    setPhase(0);
    var finish=function(){
      if(!connRunning) return;
      connClear();
      var s=state();
      var target=connMode==="resume"?"#/archive":"#/prologue";
      if(s&&!s.started){ s.started=true; if(ctx) ctx.save(); }
      if(ctx) ctx.goto(target);
    };
    root.querySelector("[data-v10-skip]").addEventListener("click",finish);
    if(reduced){
      connTimers.push(setTimeout(function(){ setPhase(3); if(FAB.nova3d) FAB.nova3d.formation(1); },250));
      connTimers.push(setTimeout(finish,900));
    }else{
      [820,2100,3900].forEach(function(t,idx){ connTimers.push(setTimeout(function(){ setPhase(idx+1); },t)); });
      connTimers.push(setTimeout(finish,DUR+220));
    }
  }

  /* --------------------------------------------------- HOME */
  function homeHTML(){
    var frag="";
    var labels=["OBJECT 00 / MOBILE","SIGNAL 02.4GHz","COORD 31.23N","FRAGMENT 0x1F","2026 → ∞","FILE FAB-26-001","SCAN 87.4%","ARCHIVE / OPEN","LENS STANDBY","05 RELICS"];
    for(var i=0;i<10;i++){
      var top=8+((i*37)%78), left=4+((i*29)%82);
      frag+='<div class="v8-frag '+(i%3===0?"hot":"")+'" style="top:'+top+'%;left:'+left+'%">'+labels[i]+'<span class="bar"></span></div>';
    }
    var cards=FAB.artifacts.map(function(a){
      return '<a class="v8-artifact-card" href="#/artifact/'+a.id+'" data-link>'+
        '<span class="go">OPEN ↗</span>'+
        '<div class="fig">'+FAB.artifactGlyphs[a.id]+'</div>'+
        '<div><div class="num">'+a.num+'</div><h3>'+a.cn+'</h3><div class="en">'+a.en+'</div><div class="tag">'+a.tagline+'</div></div></a>';
    }).join("");
    var started=state().started;
    return '<section class="v8-home">'+
      '<div class="v8-home-masthead"><span class="brand"><i></i>FUTURE ARCHAEOLOGY BUREAU</span>'+
        '<nav class="v8-home-nav"><a href="#/start" data-link title="返回封面">COVER</a><a href="#/prologue" data-link>ABOUT</a><a href="#/archive" data-link>ARCHIVE</a>'+
        '<span class="sound" data-v8-sound>SOUND / '+(audioOn?"ON":"OFF")+'</span><a href="'+(started?"#/archive":"#/prologue")+'" data-link>START</a></nav></div>'+
      '<section class="v8-home-section"><div class="v8-hero-fragments">'+frag+'</div>'+
        '<div class="v8-hero"><div class="v8-hero-kicker">ARCHIVE 2026 · TRANSMISSION 001 / A DIALOGUE ACROSS TIME</div>'+
          '<h1 class="v8-hero-title"><span>FUTURE</span><span class="l2">ARCHAEOLOGY</span><span class="l3">BUREAU</span></h1>'+
          '<div class="v8-hero-cn">未来考古局 · 来自未来的对话</div>'+
          '<div class="v8-hero-sub">五件来自 2026 年的日常遗物，一场跨越时间的共同研究。</div></div>'+
        '<div class="v8-hero-meta">ARCHIVE 2026<br>OBJECTS FOUND <b>05</b><br>RESEARCH STATUS <b>READY</b><br>TIME COORDINATE <b>2026</b></div>'+
        '<div class="v8-home-cue">SCROLL TO EXPLORE<i></i></div></section>'+
      '<section class="v8-home-section"><div class="v8-sec-head"><div><div class="n">01 / THE COLLECTION</div><h2>FIVE ORDINARY<br>THINGS</h2></div>'+
        '<p>未来的人能识别它们的结构和用途，却无法理解它们背后的人。这五次调查需要来自 2026 年的你。</p></div>'+
        '<div class="v8-artifact-strip">'+cards+'</div></section>'+
      '<section class="v8-home-section"><div class="v8-mission-grid">'+
        '<div class="v8-mission-big">我们研究过去，<br>是为了<em>重新看见</em><br>现在的生活。</div>'+
        '<div class="v8-mission-copy"><p>这不是一份关于对错的报告。每一件普通物品里，都藏着一段认真生活的故事。</p>'+
        '<p>你会与未来研究员 NOVA 一起：观察三维文物、读取零件档案、用时间透镜回到 2026 年的生活现场，并把只有亲历者才知道的细节讲给她听。</p>'+
        '<div class="v8-mission-stats"><div><b>05</b><span>FIELD CHAPTERS</span></div><div><b>06</b><span>RECORDS / OBJECT</span></div>'+
        '<div><b>04</b><span>VANTAGE POINTS</span></div><div><b>01</b><span>DIALOGUE ACROSS TIME</span></div></div></div></div></section>'+
      '<section class="v8-home-section v8-cta-block"><div class="glyph">04 / BEGIN THE EXPEDITION</div>'+
        '<a class="v8-cta-btn" href="'+(started?"#/archive":"#/prologue")+'" data-link><span>START EXPLORATION</span><span>→</span></a>'+
        '<div class="v8-cta-foot">FAB-2026-001 · LOCAL ARCHIVE · YOUR PROGRESS SAVES AUTOMATICALLY</div></section>'+
    '</section>';
  }

  /* --------------------------------------------------- NOVA / THE PROLOGUE
     Three stages continue the connection animation without a mode change:
     confirm link → define a research perspective → accept co-researcher role.
     Choices are stored, never used to lock the open archive. */
  var PROLOGUE={
    connection:{
      A:{reply:"太好了。跨时间连接似乎比我预想的稳定。请允许我正式介绍自己。",state:"speaking"},
      B:{reply:"这里是未来考古局的数字研究空间。我们正在尝试重新理解你所处的时代。",state:"speaking"},
      C:{reply:"我是 NOVA，一名负责研究过去生活的数字研究员。很高兴能够与你建立连接。",state:"speaking"}
    },
    perspective:{
      A:{reply:"便利是一条重要的研究线索。不过，也许我们还应该观察便利背后的生活变化。",state:"thinking"},
      B:{reply:"这是档案数据很难直接记录的部分。也许物品的意义并不完全存在于它的物理结构中。",state:"reflection"},
      C:{reply:"有趣。也许正因为它们太普通，才更容易被忽略。对于未来的我们而言，这些普通物品恰好十分珍贵。",state:"thinking"},
      D:{reply:"那么，我们拥有相同的研究目标。或许连身处这个时代的人，也会在重新观察时发现新的东西。",state:"discovery"}
    },
    tutorial:[
      ["三维观察","理解物品结构。拖动旋转，滚轮缩放，点击零件定位档案。"],
      ["时间透镜","观察物品曾经参与的生活场景。光点停留片刻，NOVA 会记录发现。"],
      ["研究档案","保存你与 NOVA 的观察及判断。所有文物从一开始就向你开放。"]
    ]
  };
  function choiceButtons(kind,list){
    return list.map(function(o){
      return '<button class="v8-choice-btn v101-choice" data-v101-choice="'+kind+'" data-v101-value="'+esc(o[0])+'">'+
        '<span class="k">'+esc(o[0])+'</span>'+esc(o[1])+'</button>';
    }).join("");
  }
  function prologueHTML(){
    var s=state(), p=s.v8Prologue||{stage:0};
    var stage=Number(p.stage)||0, meta="", speaker="", lines="", choices="", action="", novaState="listening";
    if(stage===10){
      var r=PROLOGUE.connection[p.connectionResponse]||PROLOGUE.connection.A;
      novaState=r.state; speaker="NOVA · RESPONSE / "+esc(p.connectionResponse||"A");
      lines='<p>'+esc(r.reply)+'</p>';
      action='<button class="v8-choice-btn v101-next" data-v101-next="1"><span class="k">→</span>继续 / CONTINUE</button>';
      meta="SIGNAL ESTABLISHED · TEMPORAL LINK / 2026";
    }else if(stage===1){
      speaker="NOVA · RESEARCH QUESTION / 002";
      lines='<p>我们发现了五件来自 2026 年的日常物品。</p>'+
        '<p>我可以分析它们的材料、内部结构及使用方式，却很难理解，人类为什么会赋予它们如此不同的意义。</p>'+
        '<p>对于你而言，这些物品意味着什么？</p>';
      choices=choiceButtons("perspective",[
        ["A","它们让生活变得更加方便。"],["B","它们承载着我的记忆和情感。"],
        ["C","它们只是普通的生活用品。"],["D","我也想重新认识它们。"]]);
      meta="RESEARCH CHANNEL / 002 · AWAITING YOUR PERSPECTIVE";
    }else if(stage===11){
      var r2=PROLOGUE.perspective[p.initialResearchPerspective]||PROLOGUE.perspective.D;
      novaState=r2.state; speaker="NOVA · RESPONSE / "+esc(p.initialResearchPerspective||"D");
      lines='<p>'+esc(r2.reply)+'</p>';
      action='<button class="v8-choice-btn v101-next" data-v101-next="2"><span class="k">→</span>继续 / CONTINUE</button>';
      meta="PERSPECTIVE RECORDED · NO FIXED RESEARCH ORDER";
    }else if(stage===2){
      speaker="NOVA · CO-RESEARCHER INVITATION / 003";
      lines='<p>我想邀请你成为这次研究的共同研究员。</p>'+
        '<p>你不需要遵循固定的研究顺序，也不需要给出标准答案。</p>'+
        '<p>我们可以从任何一件物品开始，观察它的结构、使用场景，以及它与人类生活之间的联系。</p>';
      choices=choiceButtons("role",[["start","开启共同研究。"],["tutorial","我想先了解如何使用研究设备。"]]);
      meta="SIGNAL STABLE · CO-RESEARCHER STATUS PENDING";
    }else if(stage===3){
      speaker="NOVA / FIELD EQUIPMENT BRIEFING";
      lines='<div class="v101-tutorial">'+PROLOGUE.tutorial.map(function(t,i){
        return '<div class="v101-tut-row"><span class="n">0'+(i+1)+'</span><div><b>'+esc(t[0])+'</b><p>'+esc(t[1])+'</p></div></div>';
      }).join("")+'</div>';
      action='<button class="v8-choice-btn v101-next" data-v101-next="archive"><span class="k">→</span>进入档案目录 / ENTER ARCHIVE</button>';
      meta="EQUIPMENT BRIEFING · ARCHIVE UNLOCKED"; novaState="speaking";
    }else{
      speaker="NOVA · CO-RESEARCHER / 001";
      lines='<p>连接成功。这里是未来考古局。</p><p>你能够接收到我的信号吗？</p>';
      choices=choiceButtons("connection",[
        ["A","可以，我能听见你。"],["B","这里是什么地方？"],["C","你是谁？"]]);
      meta="SIGNAL ESTABLISHED · TEMPORAL LINK / 2026 · NOVA / CO-RESEARCHER";
    }
    return '<section class="v8-nova v10-prologue v101-prologue" data-stage="'+stage+'">'+
      '<div class="v101-prologue-grid" aria-hidden="true"></div>'+
      '<div class="v101-prologue-trace" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
      '<div class="v10-nova-word" aria-hidden="true">NOVA</div><div class="v10-nova-slices" aria-hidden="true"><i></i><i></i><i></i></div>'+
      '<div class="v8-nova-stage">'+
        '<div class="v8-nova-portrait"><div class="halo"></div>'+
          '<div class="v91-nova-portrait" data-nova="prologue" data-state="'+novaState+'" aria-hidden="true"></div>'+
          '<div class="name-tag">NOVA / CO-RESEARCHER</div></div>'+
        '<div class="v8-nova-dialogue"><div class="v8-nova-head"><span>'+esc(meta)+'</span><span>REPLAY AVAILABLE IN ARCHIVE</span></div>'+
          '<div class="v8-nova-speaker">'+speaker+'</div>'+
          '<div class="v8-nova-lines">'+lines+'</div>'+
          (choices?'<div class="v8-nova-choices">'+choices+'</div>':'')+
          (action?'<div class="v8-nova-choices">'+action+'</div>':'')+
          '<button class="v101-reveal" data-v101-reveal type="button">立即显示完整文字 / SHOW ALL</button>'+
          '<div class="v8-nova-task"><span>LINK <b>STABLE</b></span><span>ROLE <b>'+(stage>=2?"CO-RESEARCHER":"PENDING")+'</b></span><span>ARCHIVE <b>OPEN</b></span></div>'+
        '</div></div></section>';
  }

  /* --------------------------------------------------- ARCHIVE TABLE */
  function archiveHTML(){
    var rows=FAB.artifacts.map(function(a,i){
      var done=state().completed.indexOf(a.id)>-1;
      var p=artifactProgress(a.id);
      var preview='assets/object-previews/'+a.id+'.webp';
      return '<a class="v10-archive-card c'+i+' '+(done?"done":"")+'" href="#/artifact/'+a.id+'" data-link>'+
        '<div class="v10-ac-img v101-ac-img"><img src="'+esc(preview)+'" alt="'+esc(a.cn)+'三维模型预览"><span class="v10-ac-crop"></span></div>'+
        '<div class="v10-ac-glyph">'+FAB.artifactGlyphs[a.id]+'</div>'+
        '<div class="v10-ac-head"><b>'+a.num+'</b><h3>'+a.cn+'</h3><span>'+a.en+' / '+a.code+'</span></div>'+
        '<div class="v10-ac-meta"><span>'+a.tagline+'</span><span>'+FAB.v8Data.archive[a.id].parts[0].material+'</span></div>'+
        '<div class="v10-ac-progress"><i style="width:'+Math.round(p.read/p.total*100)+'%"></i></div>'+
        '<div class="v10-ac-foot"><span>CLUES '+p.found+' / 15</span><span>'+(done?"ARCHIVED ✓":"OPEN ↗")+'</span></div></a>';
    }).join("");
    return '<section class="v8-archive v10-archive"><div class="v8-archive-mast"><div><div class="k">02 / ARTIFACT ARCHIVE — RESEARCH INDEX</div>'+
      '<h1>ARCHIVE<br>2026</h1></div><div class="meta"><div class="v91-nova-mini" data-nova="archive" aria-hidden="true"></div>FIVE OBJECTS / ONE DIALOGUE<br>SESSION FAB-26-001<br>STATUS '+(state().started?"ACTIVE":"PENDING")+'<br><a href="#/start" data-link style="color:var(--v8-sand)">← COVER / 返回封面</a><br><button class="v101-text-link" data-v101-replay>重听初次连接 / REPLAY</button></div></div>'+
      '<div class="v10-archive-lead"><span>FIELD INDEX / 001—005</span><p>五个普通物件，十五条生活线索。<br>所有档案从一开始就向你开放。</p><span>SELECT ANY OBJECT →</span></div>'+
      '<div class="v10-archive-grid">'+rows+'</div>'+
      '<p class="v8-archive-note">每一件物品都可以独立进入。读取零件时，观察室会把无关的部分变成半透明，只留下你正在观察的那一块真实材质。</p></section>';
  }

  /* --------------------------------------------------- TERMINAL */
  function sheetHTML(rec,cursor,current){
    var isReading=(cursor===current);
    return '<div class="v8-sheet-inner">'+
      '<div class="v8-sheet-crumb">INTERNAL DATABASE / <b>'+esc(rec.t)+'</b> · '+esc(rec.en)+'</div>'+
      '<div class="v8-sheet-num">'+esc(rec.n)+'</div>'+
      '<div class="v8-sheet-title">'+esc(rec.t)+'</div>'+
      '<div class="v8-sheet-en">'+esc(rec.en)+'</div>'+
      '<div class="v8-sheet-desc">'+esc(rec.note)+'</div>'+
      '<div class="v8-sheet-sec"><h5>REFERENCE AREA / 规格</h5>'+
        rec.specs.map(function(r){return '<div class="v8-spec-row"><span class="k">'+esc(r[0])+'</span><span class="dots"></span><span class="v">'+esc(r[1])+'</span></div>';}).join("")+
      '</div>'+
      '<div class="v8-sheet-sec"><h5>MATERIAL & STRUCTURE</h5><div class="note">'+esc(rec.material)+'<br>'+esc(rec.structure)+'</div></div>'+
      '<div class="v8-sheet-sec"><h5>FIELD NOTE / 使用</h5><div class="note">'+esc(rec.use)+'</div></div>'+
      '<button class="v8-sheet-read" data-v8-read>'+(isReading?"已读取 / READING":"读取此档案 / READ RECORD")+' <span>↵</span></button>'+
    '</div>';
  }

  function artifactProgress(id){
    var read=((state().v8Read&&state().v8Read[id])||[]).length;
    var archive=FAB.v8Data.archive[id];
    var total=archive?archive.parts.length:6;
    var found=0; var spots=(FAB.v9Lens&&FAB.v9Lens.spots&&FAB.v9Lens.spots[id])||[];
    spots.forEach(function(list,i){ list.forEach(function(_,j){
      var k=FAB.v9Lens.key?FAB.v9Lens.key(id,i,j):(id+":"+i+":"+j);
      if(state().lensFound&&state().lensFound[k]) found++;
    }); });
    var ch=state().chapters&&state().chapters[id];
    var done=state().completed.indexOf(id)>-1;
    return {read:read,total:total,found:found,done:done,stage:ch&&ch.stage||"open",
      pct:Math.round((read/total*.45+found/15*.55)*100)};
  }

  function switchStrip(current){
    return '<div class="v91-switch-strip" role="tablist" aria-label="文物快速切换">'+
      '<span class="strip-label">COLLECTION / 05</span>'+
      FAB.artifacts.map(function(a,i){
        var p=artifactProgress(a.id);
        return '<button class="v91-switch-item '+(a.id===current?"on":"")+'" data-v91-switch="'+a.id+'" '+
          'role="tab" aria-selected="'+(a.id===current)+'" title="'+esc(a.cn)+' · '+esc(a.en)+'">'+
          '<span class="n">'+a.num+'</span><span class="glyph">'+FAB.artifactGlyphs[a.id]+'</span>'+
          '<span class="t">'+esc(a.cn)+'</span><span class="en">'+esc(a.en.split(" ")[0])+'</span>'+
          '<span class="dot '+(p.done?"done":p.found||p.read?"live":"")+'"></span></button>';
      }).join("")+'</div>';
  }

  function objectIndexHTML(current){
    return '<div class="v91-object-index" id="v91-object-index"><div class="v91-oi-inner">'+
      '<div class="v91-oi-head"><span>OBJECT INDEX / 文物索引 · 五件遗物始终开放</span>'+
        '<button class="v8-term-btn" data-v91-oi-close>CLOSE ✕</button></div>'+
      '<div class="v91-oi-grid">'+FAB.artifacts.map(function(a){
        var p=artifactProgress(a.id);
        return '<button class="v91-oi-card v101-oi-card '+(a.id===current?"on":"")+'" data-v91-oi="'+a.id+'">'+
          '<span class="v91-oi-preview"><img src="assets/object-previews/'+a.id+'.webp" alt="'+esc(a.cn)+'模型预览"></span>'+
          '<span class="oi-num">'+a.num+'</span><span class="oi-glyph">'+FAB.artifactGlyphs[a.id]+'</span>'+
          '<span class="oi-name">'+esc(a.cn)+'</span><span class="oi-en">'+esc(a.en)+'</span>'+
          '<span class="oi-meta">'+(a.id===current?'当前考察 · ':'研究状态 · ')+p.pct+'% · 线索 '+p.found+' / 15</span>'+
          '<span class="oi-status">'+(a.id===current?'SELECTED ●':'自由进入 ↗')+(p.done?' · 已归档':'')+'</span></button>';
      }).join("")+'</div>'+
      '<div class="v91-oi-foot">选择后直接进入同一台观察终端 · 数字键 1–5 快速切换 · O 打开 / 收起</div>'+
      '</div></div>';
  }

  function partIndexHTML(id){
    var archive=FAB.v8Data.archive[id];
    return archive.parts.map(function(p,i){
      var read=state().v8Read&&state().v8Read[id]&&state().v8Read[id].indexOf(i)>-1;
      return '<button class="v8-idx-item '+(i===0?"current":"")+' '+(read?"read":"")+'" data-v8-cursor="'+i+'">'+
        '<span class="n">'+esc(p.n)+'</span><span class="t">'+esc(p.t)+'</span><span class="dot"></span></button>';
    }).join("")+'<div class="v8-idx-foot">↑ ↓ 浏览 · ENTER 读取<br>点击零件定位档案</div>';
  }
  function terminalHTML(id){
    var a=art(id), archive=FAB.v8Data.archive[id];
    return '<div class="v8-term v91-term v101-term" id="v8-term">'+
      '<header class="v8-term-head"><div class="left"><span class="brand">FUTURE ARCHAEOLOGY BUREAU</span>'+
        '<span class="obj" id="v91-obj-line">OBJECT <b>'+a.num+'</b> / '+esc(a.cn)+' · '+esc(a.en)+' · '+esc(a.code)+'</span></div>'+
        '<div class="actions">'+
          '<button class="v8-term-btn" data-v91-object-index>文物索引 <small>O</small></button>'+
          '<button class="v8-term-btn v101-env" data-v8-light-mode title="切换 STUDIO / DARKROOM"><i>◐</i> <b id="v8-mode-name">STUDIO</b></button>'+
          '<button class="v8-term-btn" data-v8-more>MORE <small>···</small></button>'+
        '</div></header>'+
      stageNavHTML(id,1)+
      switchStrip(id)+
      '<div class="v8-term-grid">'+
        '<aside class="v8-term-index" id="v8-part-index"><div class="v8-idx-head">PARTS / '+archive.parts.length+' RECORDS</div>'+partIndexHTML(id)+'</aside>'+
        '<div class="v8-term-stage">'+
          '<div class="v8-stage" id="v8-stage"><div id="v8-mount"></div></div>'+
          '<div class="v8-stage-hud">SESSION AUTHORIZED<br>OBJECT <b id="v91-hud-num">'+a.num+'/05</b><br>LIGHT <b id="v8-mode-label">STUDIO</b></div>'+
          '<button class="v91-nova-terminal v11-nova-trigger" data-nova="terminal" data-nova-trigger type="button" aria-label="点击与 NOVA 交流" aria-expanded="false"><span>NOVA / CO-RESEARCHER</span><i>TALK ↗</i></button>'+
          '<aside class="v11-nova-panel" id="v11-nova-panel" aria-hidden="true">'+
            '<div class="v11-np-head"><span>NOVA / FIELD CHANNEL</span><button type="button" data-nova-panel-close aria-label="关闭面板">✕</button></div>'+
            '<div class="v11-np-body"><div class="v11-np-kicker">观察提示 / OBSERVATION</div><p data-np-tip></p>'+
              '<div class="v11-np-kicker">NOVA 的看法 / PERSPECTIVE</div><p data-np-view></p>'+
              '<div class="v11-np-kicker">当前研究 / PROGRESS</div><div class="v11-np-progress" data-np-progress></div></div>'+
            '<div class="v11-np-foot"><button type="button" data-nova-panel-close>继续观察 / CONTINUE →</button></div>'+
          '</aside>'+
          '<div class="v8-stage-coord">MODEL / PBR · REAL LIGHTS<br>FAB-2026-001</div>'+
          '<div class="v8-stage-hint" id="v8-hint"></div>'+
        '</div>'+
        '<aside class="v8-sheet-wrap"><div class="v8-sheet" id="v8-sheet">'+sheetHTML(archive.parts[0],0,0)+'</div>'+
          '<button class="v8-sheet-fold" data-v8-fold>收起档案纸 / FOLD</button></aside>'+
      '</div>'+
      '<button class="v8-expand-tab" data-v8-fold>展开档案 / OPEN</button>'+
      '<div class="v8-term-console v101-console"><div class="v8-console-left"><span class="lbl">ARCHIVE</span>'+
        '<span class="sel" id="v8-sel">00 / '+esc(archive.parts[0].t)+'</span><span class="count" id="v8-count">READ —</span></div>'+
        '<div class="v101-console-main">'+
          '<button class="v101-tool" data-v8-explode><span>◫</span><b>拆解</b><small>EXPLODE</small></button>'+
          '<button class="v101-tool" data-v8-view><span>◉</span><b>视角</b><small>VIEW · <i id="v8-vantage-label">01 / 04</i></small></button>'+
          '<button class="v101-tool" data-v8-reset><span>↺</span><b>复位</b><small>RESET</small></button>'+
          '<button class="v101-tool v101-tool-lens" data-v8-lens><span>◎</span><b>时间透镜</b><small>TIME LENS</small></button>'+
        '</div></div>'+
      '<div class="v101-view-menu" id="v8-view-menu">'+
        ['等轴 · ISOMETRIC','正视 · FRONT','俯视 · TOP','细节 · DETAIL'].map(function(v,i){
          return '<button data-v8-vantage="'+i+'">0'+(i+1)+' / '+v+'</button>';
        }).join('')+'<button data-v8-flip>翻面 · FLIP</button></div>'+
      '<div class="v8-shortcuts"><span>拖动旋转 · 滚轮缩放 · 1–5 切换文物</span>'+
        '<button type="button" data-v8-more>快捷键与更多设置 ↗</button></div>'+
      '<div class="v8-settings-overlay" id="v8-settings"><div class="v8-settings-panel"><div class="v8-index-top"><span>MORE_/_观察设置</span>'+
        '<button class="v8-term-btn" data-v8-settings-close>CLOSE ✕</button></div>'+
        '<label class="v8-pref"><span><b>AUTO ORBIT</b><i>自动巡览</i></span><input type="checkbox" data-v8-pref="auto"></label>'+
        '<label class="v8-pref"><span><b>REDUCED MOTION</b><i>减少动态效果</i></span><input type="checkbox" data-v8-pref="motion"></label>'+
        '<label class="v8-pref"><span><b>KEY LEGEND</b><i>底部手势提示</i></span><input type="checkbox" data-v8-pref="keys" checked></label>'+
        '<div class="v101-more-links"><button class="v8-term-btn" data-v8-index>全部零件索引 / I</button>'+
          '<button class="v8-term-btn" data-v8-reload>重载模型 / RELOAD</button>'+
          '<a class="v8-term-btn" href="#/report" data-link>研究报告 / REPORT</a>'+
          '<a class="v8-term-btn" href="#/connection" data-link>重看连接动画</a>'+
          '<a class="v8-term-btn" href="#/prologue" data-link>重访初次对话</a></div>'+
        '<div class="v101-more-keys">拖动旋转 · 滚轮缩放 · 点击零件 · 1–5 切换 · ↑↓ 档案 · ←→ 机位 · ENTER 读取 · E 拆解 · T 透镜</div>'+
        '</div></div>'+
      '<div class="v8-index-overlay" id="v8-index"><div class="v8-index-panel"><div class="v8-index-top"><span>ARCHIVE INDEX_/_全部档案目录</span>'+
        '<button class="v8-term-btn" data-v8-index-close>CLOSE ✕</button></div><div class="v8-index-grid" id="v8-index-grid"></div></div></div>'+
      objectIndexHTML(id)+
    '</div>';
  }
  function dialogueHTML(id){
    var a=art(id), c=ctx.chapterOf(id), ch=FAB.v5.chapter(id), dn=ctx.chapterFound(id);
    var next=FAB.artifacts[FAB.artifacts.indexOf(a)+1];
    var stat=c.stage||"briefing";
    var log=(c.dialogue||[]).map(function(m){return '<p><b style="color:var(--v8-sand)">'+(m.role==="user"?"YOU":"NOVA")+' / </b>'+ctx.novaFmt(m.text)+'</p>';}).join("");
    var body="";
    if(stat==="briefing"){
      body='<div class="v8-nova-speaker">CHAPTER '+a.num+' / BRIEFING</div>'+
        '<div class="v8-nova-lines"><p>'+ctx.novaFmt(ch.intro)+'</p><p>'+esc(ch.question)+'</p></div>'+
        '<div class="v8-nova-choices">'+ch.choices.map(function(o){
          return '<button class="v8-choice-btn" data-action="chapter-choice" data-id="'+a.id+'" data-branch="'+esc(o.b)+'" data-value="'+esc(o.v)+'"><span class="k">'+o.n+'</span>'+esc(o.v)+'</button>';
        }).join("")+'</div>'+
        '<div class="v8-nova-choices"><textarea id="chapter-answer" rows="2" placeholder="或者用自己的话回答……">'+esc(c.answer||"")+'</textarea>'+
        '<button class="v8-choice-btn" data-action="chapter-send" data-id="'+a.id+'"><span class="k">↵</span>回应并开始调查 / RESPOND</button></div>';
    }else if(stat==="reflect"){
      var rf=c.reflection||ch.reflect(dn);
      body='<div class="v8-nova-speaker">AFTER INVESTIGATION / 讨论</div>'+
        '<div class="v8-nova-lines"><p>'+ctx.novaFmt(rf)+'</p></div>'+
        '<div class="v8-nova-choices"><textarea id="chapter-note" rows="3" placeholder="你在透镜里发现了什么？">'+esc(c.note||state().notes[a.id]||"")+'</textarea>'+
        '<button class="v8-choice-btn" data-action="chapter-complete" data-id="'+a.id+'"><span class="k">↵</span>完成本章并归档 / CLOSE CHAPTER</button>'+
        '<button class="v8-choice-btn" data-action="chapter-to-investigate" data-id="'+a.id+'"><span class="k">↩</span>继续调查 / RE-EXPLORE</button></div>';
    }else if(stat==="done"){
      body='<div class="v8-nova-speaker">CHAPTER CLOSED / 已归档</div>'+
        '<div class="v8-nova-lines"><p>'+ctx.novaFmt(ch.close)+'</p></div>'+
        '<div class="v8-nova-choices">'+
          '<button class="v8-choice-btn v11-primary" data-v11-cue-action="next" data-id="'+a.id+'"><span class="k">→</span>选择下一件文物 / NEXT ARTIFACT</button>'+
          '<button class="v8-choice-btn" data-v11-cue-action="report" data-id="'+a.id+'"><span class="k">▤</span>生成当前研究报告 / REPORT</button>'+
          (next?'<a class="v8-choice-btn" href="#/artifact/'+next.id+'" data-link><span class="k">↗</span>下一章 · '+next.cn+'</a>':'<a class="v8-choice-btn" href="#/observation" data-link><span class="k">→</span>全部调查完成 · 下一阶段</a>')+
        '</div>';
    }else{
      body='<div class="v8-nova-speaker">INVESTIGATION / 调查进行中</div>'+
        '<div class="v8-nova-lines"><p>'+ctx.novaFmt((c.branch&&ch.reply[c.branch])||ch.intro)+'</p></div>'+
        '<div class="v8-nova-choices"><button class="v8-choice-btn" data-v8-mode="investigation"><span class="k">3D</span>进入暗房继续观察 / INVESTIGATION</button>'+
        '<button class="v8-choice-btn" data-action="chapter-to-reflect" data-id="'+a.id+'"><span class="k">→</span>带着发现返回对话 / RETURN TO NOVA</button></div>';
    }
    return '<section class="v8-nova v11-dialogue">'+stageNavHTML(id,stat==="done"?4:3)+'<div class="v8-nova-stage">'+
      '<div class="v8-nova-portrait"><div class="halo"></div>'+'<div class="v91-nova-portrait" data-nova="dialogue" data-state="'+(c.stage==="reflect"?"reflection":c.stage==="done"?"idle":"thinking")+'" aria-hidden="true"></div>'+'<div class="name-tag">NOVA / '+esc(stat.toUpperCase())+'</div></div>'+
      '<div class="v8-nova-dialogue"><div class="v8-nova-head"><span>CHAPTER '+a.num+' / '+esc(a.cn)+' · '+esc(a.en)+'</span><span>DETAILS FOUND '+dn+' / 06</span></div>'+
        body+(log?'<div class="v8-nova-task" style="display:block;max-height:160px;overflow:auto">'+log+'</div>':'')+
      '</div></div></section>';
  }

  /* --------------------------------------------------- FINAL / FIELD NOTES */
  function fieldNotesHTML(s){
    var found=s.lensFound||{}, V=FAB.v9Lens||{};
    var artifacts=(s.completed||[]).filter(function(id){ return FAB.artifacts.some(function(a){return a.id===id;}); });
    var scenesSeen={}, total=0, quotes=[], byId={};
    Object.keys(found).forEach(function(k){
      if(!found[k]) return;
      total++;
      var p=k.split(":"), aid=p[0], si=Number(p[1]), sj=Number(p[2]);
      if(!scenesSeen[aid]) scenesSeen[aid]={};
      scenesSeen[aid][si]=true;
      var list=(V.spots&&V.spots[aid]&&V.spots[aid][si])||[];
      var sp=list[sj];
      if(sp&&sp.nova&&quotes.length<4){
        quotes.push({a:aid,id:sp.id||k,t:sp.t,text:sp.nova});
      }
      if(sp) (byId[aid]=byId[aid]||[]).push(sp.t);
    });
    var seenScenes=Object.keys(scenesSeen).reduce(function(n,a){return n+Object.keys(scenesSeen[a]).length;},0);
    var maxScenes=artifacts.length*3;
    /* cross-artifact themes only from genuinely completed artifacts */
    var themes=[];
    var cross=(V.cross||[]).filter(function(c){
      return (c.need||[]).every(function(a){return artifacts.indexOf(a)>-1;});
    });
    cross.slice(-2).forEach(function(c){ themes.push(c.text); });
    var userNotes=artifacts.map(function(id){
      var c=(s.chapters||{})[id];
      return c&&c.answer?{id:id,text:c.answer}:null;
    }).filter(Boolean);

    var h='<div class="v8-fsec v9-fieldnotes"><h3><span>07 / FIELD NOTES</span><span>生活现场观察记录 · 来自你真实发现的内容</span></h3>'+
      '<div class="v9-fn-grid">'+
        '<div class="v9-fn-stat"><b>'+artifacts.length+'</b><span>ARTIFACTS INVESTIGATED / 已调查文物</span></div>'+
        '<div class="v9-fn-stat"><b>'+seenScenes+(maxScenes?"/"+maxScenes:"")+'</b><span>SCENES VISITED / 已访问场景</span></div>'+
        '<div class="v9-fn-stat"><b>'+total+'</b><span>OBSERVATIONS FOUND / 已发现热点</span></div>'+
        '<div class="v9-fn-stat"><b>'+quotes.length+'</b><span>NOVA FIELD NOTES / 观察片段</span></div>';
    if(!total&&!artifacts.length){
      h+='<div class="v9-fn-empty">你还没有进入暗房或使用时间透镜。这一节会在你开始发现生活现场后，逐渐填入只属于你的观察记录。</div>';
    }else{
      if(quotes.length){
        h+='<div class="v9-fn-quotes">'+quotes.map(function(q){
          var a=FAB.artifacts.filter(function(x){return x.id===q.a;})[0];
          return '<div class="v9-fn-quote"><div class="src">NOVA / '+esc(q.id)+' · '+(a?esc(a.cn):"")+' · '+esc(q.t)+'</div>'+
            '<p>“'+esc(q.text)+'”</p></div>';
        }).join("")+'</div>';
      }
      if(userNotes.length){
        h+='<div class="v9-fn-quotes">'+userNotes.map(function(n){
          var a=FAB.artifacts.filter(function(x){return x.id===n.id;})[0];
          return '<div class="v9-fn-quote" style="border-left-color:var(--v8-teal)"><div class="src">YOUR JUDGEMENT / 你的判断 · '+(a?esc(a.cn):"")+'</div><p>“'+esc(n.text)+'”</p></div>';
        }).join("")+'</div>';
      }
      if(themes.length){
        h+='<div class="v9-fn-themes"><b>跨文物主题关联 / CONNECTIONS</b><br>'+themes.map(function(t){return '<em>'+esc(t)+'</em>';}).join('<br>')+'</div>';
      }
    }
    var perspective=({A:"它们让生活变得更加方便。",B:"它们承载着我的记忆和情感。",
      C:"它们只是普通的生活用品。",D:"我也想重新认识它们。"})[(s.v8Prologue||{}).initialResearchPerspective];
    if(perspective){
      h+='<div class="v9-fn-quote v101-perspective"><div class="src">RESEARCH PERSPECTIVE / 序章研究视角</div><p>“'+esc(perspective)+'”</p></div>';
    }
    h+='</div><div style="font-family:var(--v8-font-s,serif);font-size:12px;line-height:2;color:var(--v8-umber);margin-top:18px">'+
      '技术并不必然让生活变得更好或更坏。人类依然可以主动决定如何分配注意力、理解便利、保存记忆、选择独处并认真对待彼此。</div></div>';
    return h;
  }

  /* --------------------------------------------------- FINAL */
  function finalHTML(){
    var s=state(), lines=FAB.v5.chapterLines(s);
    var cards=FAB.artifacts.map(function(a){
      var c=s.chapters&&s.chapters[a.id];
      var ans=c&&c.answer?c.answer:"（未留下文字记录）";
      return '<div class="v8-fcard"><div class="n">'+a.num+'</div><div class="t">'+a.cn+'</div><div class="q">“'+esc(ans)+'”</div></div>';
    }).join("");
    var r=s.report||{};
    var choices=s.obsChoices||{};
    var degreeRows=FAB.observation.pairs.filter(function(p){
      return Object.prototype.hasOwnProperty.call(choices,p.id);
    }).map(function(p){
      var d=Math.max(-2,Math.min(2,Math.round(Number(choices[p.id])||0)));
      var label=d>0?"+"+d:String(d);
      var side=d===0?"两者之间":(d<0?"偏向左侧":"偏向右侧");
      var reply=d===0
        ? "你把两份生活都留在视野里，没有急着站到某一侧。这是一个被认真记录的答案。"
        : (Math.abs(d)===1
          ? "你只是稍有倾向，同时仍然理解另一种可能。这种迟疑本身也是观察的一部分。"
          : (d<0?"你明确地认同了左边的状态。"+p.states[0].caption:"你明确地认同了右边的状态。"+p.states[1].caption));
      return '<div class="v11-fdegree"><div class="fd-top"><b>'+esc(p.cn)+'</b><span>DEGREE '+label+' / '+side+'</span></div>'+
        '<p class="fd-text">'+esc((p.degrees||[])[d+2]||"")+'</p>'+
        '<p class="fd-nova"><i>NOVA /</i> '+esc(reply)+'</p></div>';
    }).join("");
    if(!degreeRows) degreeRows='<div class="v11-f-empty">你还没有在「生活观察」中留下程度选择。中间位置同样是有效答案。</div>';
    return '<section class="v8-final"><div class="v8-final-hero"><div class="k">ARCHIVE 2026 / FINAL REPORT</div>'+
      '<h1>FINAL <span>ARCHIVE</span></h1><div class="cn">最终研究档案 · 来自未来的对话</div></div>'+
      '<div class="v8-final-grid">'+
        '<div class="v8-fsec"><h3><span>01 / FIVE OBJECTS</span><span>你的五段记录</span></h3><div class="v8-fcards">'+cards+'</div></div>'+
        '<div class="v8-fsec"><h3><span>02 / MOST RESONANT</span><span>最让你共鸣的文物</span></h3><div class="body">'+esc(r.observation||"（未填写）")+'</div></div>'+
        '<div class="v8-fsec"><h3><span>03 / WORTH KEEPING</span><span>最值得未来保存的细节</span></h3><div class="body">'+esc(r.thinking||"（未填写）")+'</div></div>'+
        '<div class="v8-fsec"><h3><span>04 / REDISCOVERED</span><span>这次调查重新发现了什么</span></h3><div class="body">'+esc(r.question||"（未填写）")+'</div></div>'+
        '<div class="v8-fsec"><h3><span>05 / MESSAGE TO THE FUTURE</span><span>留给未来的人</span></h3><div class="body">'+esc(r.future||"（未填写）")+'</div></div>'+
        '<div class="v8-fsec"><h3><span>06 / NOVA\'S ADDITION</span><span>研究员的补充</span></h3><div class="body">'+ctx.novaFmt(FAB.novaEngine.analysis(FAB.novaEngine.buildContext(s)))+'</div></div>'+
        fieldNotesHTML(s)+
        '<div class="v8-fsec v11-fdegrees"><h3><span>08 / LIFE OBSERVATION</span><span>生活观察 · 五级选择</span></h3>'+
          '<div class="v11-fdegree-list">'+degreeRows+'</div></div>'+
      '</div><div class="v8-fquote"><div class="v11-quote-mark" aria-hidden="true">ARCHIVE / 2026 → ∞</div>也许未来的人会通过这些物品了解我们的时代，而我们也通过这次调查，重新看见了那些习以为常的生活瞬间。<small>THE END · FUTURE ARCHAEOLOGY BUREAU · CO-RESEARCHER NOVA</small></div>'+
      '<section class="v11-farewell" id="v11-farewell">'+
        '<div class="v11-farewell-nova">'+(FAB.nova3d&&FAB.nova3d.markup?FAB.nova3d.markup("final","farewell"):'<div class="v91-nova-portrait" data-nova="final" data-state="farewell"></div>')+'</div>'+
        '<div class="v11-farewell-copy"><div class="k">NOVA / FAREWELL · 谢幕</div>'+
          '<p>这次调查到这里就结束了。</p>'+
          '<p>我们从几件普通的物品出发，重新看见了它们背后的生活、记忆与情感。</p>'+
          '<p>或许未来的人会通过这些物品了解我们的时代，而我也因为你的分享，对 2026 年有了更完整的认识。</p>'+
          '<p>谢谢你愿意与我一起完成这次调查。</p>'+
          '<p>我是 NOVA。希望下一次，当我们再次谈起这个时代时，还能发现一些新的故事。</p>'+
          '<span class="fw-sign">CO-RESEARCHER NOVA · SIGNAL CLOSING</span></div></section>'+
      '<div class="v11-final-actions">'+
        '<button class="v11-final-btn end" data-final-action="end"><b data-final-end-label>完成研究</b><span>END SESSION</span></button>'+
        '<button class="v11-final-btn restart" data-final-action="restart"><b>重新开始</b><span>START AGAIN</span></button>'+
        '<button class="v11-final-btn archive" data-final-action="archive"><b>返回档案</b><span>BACK TO ARCHIVE</span></button></div>'+
      (s.sessionEnded?'<div class="v11-session-ended">SESSION COMPLETE / 本次研究已正式结束 · 档案仍然保留</div>':'')+
      '<div class="v11-final-tools">'+
        '<button class="v8-term-btn" data-action="save-archive">保存档案</button>'+
        '<button class="v8-term-btn" data-action="export-pdf">导出 PDF</button>'+
        '<button class="v8-term-btn" data-action="export">导出 TXT</button></div>'+
      '<div class="v11-final-modal" id="v11-final-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="重新开始确认">'+
        '<div class="v11-final-modal-card"><div class="k">CONFIRM / 重新开始确认</div>'+
          '<h3>要怎样重新开始？</h3>'+
          '<p>你可以保留当前档案，直接回到标题首页；也可以清除全部研究进度后重新开始。取消不会改变任何数据。</p>'+
          '<div class="v11-final-modal-actions">'+
            '<button data-final-modal="keep">保留进度并返回首页</button>'+
            '<button data-final-modal="reset">清除进度并重新开始</button>'+
            '<button data-final-modal="cancel">取消 / CANCEL</button></div></div></div></section>';
  }

  /* --------------------------------------------------- LENS inside terminal (V9 spatial narrative) */
  function initLens(id,host){
    var V=FAB.v9Lens||{};
    var meta=(FAB.research[id]&&FAB.research[id].scenes)||[];
    var images=(FAB.sceneImages&&FAB.sceneImages[id])||[];
    var fallbacks=(FAB.sceneFallbacks&&FAB.sceneFallbacks[id])||[];
    var spots=(V.spots&&V.spots[id])||(FAB.lensSpots&&FAB.lensSpots[id])||[];
    var summaries=(V.summaries&&V.summaries[id])||[];
    var cross=V.cross||[];
    var stage=host.querySelector("#v8-stage");
    var scene=0, enabled=false, raf=0, target={x:0,y:0}, cur={x:0,y:0}, rect=null;
    var active="", dwellTimer=0, dwellKey="", hideTimer=0, summaryTimer=0, logOpen=false;
    var IW=1024, IH=944, LENS_R=98;
    /* V10.2 — progressive spatial hints. Markers share spotScreen() with the
       dwell trigger, so a glow is always exactly where observation happens. */
    var markerEls=[], nearKey="", nearTimer=0, sceneEnterAt=0, assistTimer=0, justFoundTimer=0;
    function assistOn(){ return !state().lensAssistOff; }

    var ui=document.createElement("div"); ui.className="v8-lens-ui";
    ui.innerHTML='<div class="v8-lens-layer base"></div><div class="v8-lens-layer v8-lens-reveal"></div>'+
      stageNavHTML(id,2)+
      '<div class="v102-lens-markers" aria-hidden="true"></div>'+
      '<div class="v8-lens-ring"></div><div class="v8-lens-leader"></div>'+
      '<div class="v102-lens-cue"><b>SIGNAL DETECTED</b><span>检测到记忆信号 · 靠近并停留</span></div>'+
      '<div class="v8-lens-note"><div class="t"></div><p></p></div>'+
      '<div class="v8-lens-nova"><button class="v8-lens-nova-close" aria-label="关闭对话">✕</button>'+
        '<div class="v91-lens-nova-glyph v10-nova-glyph" aria-hidden="true"><svg viewBox="0 0 60 60"><g fill="none" stroke="currentColor" stroke-width=".7" opacity=".7"><path d="M30 7 52 20 52 41 30 54 8 41 8 20Z"/><path d="M30 7v47M8 20l44 21M52 20 8 41"/><ellipse cx="30" cy="30" rx="22" ry="8"/></g><g fill="currentColor"><circle cx="30" cy="7" r="1.5"/><circle cx="52" cy="20" r="1.2"/><circle cx="52" cy="41" r="1.2"/><circle cx="30" cy="54" r="1.5"/><circle cx="8" cy="41" r="1.2"/><circle cx="8" cy="20" r="1.2"/><circle cx="30" cy="22" r="1.8"/><circle cx="39" cy="34" r="1.1"/><circle cx="21" cy="36" r="1.3"/></g></svg></div>'+
        '<div class="v8-lens-nova-head"><span class="who">NOVA / FIELD OBSERVATION</span><span class="type"></span></div>'+
        '<div class="v8-lens-nova-id"></div><div class="v8-lens-obs"></div><p class="v8-lens-nova-text"></p>'+
        '<div class="v8-lens-nova-foot">NOVA 的观察是研究假设 · 解释权属于你</div></div>'+
      '<div class="v8-lens-summary"><div class="k">NOVA / SCENE SUMMARY</div><p></p>'+
        '<div class="cross"></div><button data-summary-close>收起总结 / DISMISS</button></div>'+
      '<div class="v8-lens-log"><h6><span>已发现的观察 / RE-READ</span><button aria-label="关闭">✕</button></h6><div class="rows"></div></div>'+
      '<div class="v12-lens-debug" hidden aria-hidden="true"></div>'+
      '<div class="v8-lens-bar"><span class="st">TIME LENS / ACTIVE · 2026</span>'+
        meta.map(function(s,i){return '<button class="v8-scene-btn '+(i===0?"on":"")+'" data-scene="'+i+'" title="'+esc((s.label||("场景 "+(i+1))))+'">S-'+(i+1)+'</button>';}).join("")+
        '<span class="v8-lens-progress"><span>SCENE <b class="s-now">0</b> / <b class="s-tot">5</b></span>'+
          '<i class="sep"></i><span>TOTAL DISCOVERED <b class="t-now">0</b> / <b class="t-tot">15</b></span></span>'+
        '<button class="v8-lens-recent" data-recent>档案 / LOG</button>'+
        '<button class="v8-lens-assist" data-assist aria-pressed="true">辅助提示 / ON</button>'+
        '<button class="v11-lens-next" data-v11-lens-next>下一阶段 / NEXT</button>'+
        '<button class="v8-term-btn" data-close>关闭 / ESC</button></div>';
    stage.appendChild(ui);
    var base=ui.querySelector(".base"), reveal=ui.querySelector(".v8-lens-reveal"),
        ring=ui.querySelector(".v8-lens-ring"), leader=ui.querySelector(".v8-lens-leader"),
        note=ui.querySelector(".v8-lens-note"), nova=ui.querySelector(".v8-lens-nova"),
        summary=ui.querySelector(".v8-lens-summary"), log=ui.querySelector(".v8-lens-log"),
        bar=ui.querySelector(".v8-lens-bar"), markerLayer=ui.querySelector(".v102-lens-markers"),
        cue=ui.querySelector(".v102-lens-cue"), debugPanel=ui.querySelector(".v12-lens-debug");

    function bg(i){
      var img=images[i], fb=fallbacks[i];
      if(img&&fb) return 'url("'+img+'"),url("'+fb+'")';
      return 'url("'+(img||fb||"")+'")';
    }
    /* stable key — uses the PASSED scene index, not the mutable outer one */
    function key(i,j){ return V.key?V.key(id,i,j):(id+":"+i+":"+j); }
    function found(i,j){ return !!(state().lensFound&&state().lensFound[key(i,j)]); }
    function mark(i,j){ state().lensFound=state().lensFound||{}; if(!state().lensFound[key(i,j)]){ state().lensFound[key(i,j)]=true; ctx.save(); return true; } return false; }
    /* cover-size conversion: source image 1024x944, background-position:center */
    function spotScreen(sp){
      if(!rect) return {x:0,y:0};
      var s=Math.max(rect.width/IW,rect.height/IH);
      var dw=IW*s, dh=IH*s, ox=(rect.width-dw)/2, oy=(rect.height-dh)/2;
      /* object-fit: cover can crop edge hotspots outside the stage. Keep the
         marker and its dwell trigger at the nearest reachable edge instead of
         making a real observation impossible on wide viewports. */
      var m=18;
      return {
        x:Math.max(m,Math.min(rect.width-m,ox+sp.x*dw)),
        y:Math.max(m,Math.min(rect.height-m,oy+sp.y*dh))
      };
    }
    /* ---- subtle markers: tiny warm dot + cross + low-opacity scale ring.
       Undiscovered breathe slowly; discovered become stable archive ticks. */
    function buildMarkers(){
      if(!markerLayer) return;
      markerLayer.innerHTML=""; markerEls=[];
      (spots[scene]||[]).forEach(function(sp,j){
        var el=document.createElement("div");
        var isFound=found(scene,j);
        /* V12 — --prox must exist from the first frame. The old rule left it
           undefined until the lens was already on the hotspot, so the marker
           rendered at ~0.12 opacity and looked absent. */
        el.style.setProperty("--prox","0");
        el.dataset.state=isFound?"found":"undiscovered";
        el.className="v102-spot "+(isFound?"found":"");
        el.innerHTML='<i class="halo"></i><i class="cross"></i><i class="dot"></i>'+
          '<b>'+esc(sp.id||("0"+(scene+1)+"-0"+(j+1)))+'</b>';
        markerLayer.appendChild(el); markerEls.push(el);
      });
      placeMarkers(); refreshDebug();
    }
    function placeMarkers(){
      if(!rect) return;
      markerEls.forEach(function(el,j){
        var sp=(spots[scene]||[])[j]; if(!sp) return;
        var p=spotScreen(sp);
        el.style.left=p.x.toFixed(1)+"px"; el.style.top=p.y.toFixed(1)+"px";
      });
    }
    function refreshMarker(i,j){
      var el=markerEls[j]; if(!el) return;
      el.classList.toggle("found",found(i,j)); el.classList.remove("assist");
      /* V12 — position markers are their own system: the assist toggle only
         governs NOVA's prose cue, never whether a marker is rendered. */
      el.dataset.state=found(i,j)?"found":(el.classList.contains("near")?"near":"undiscovered");
      if(found(i,j)){
        el.classList.add("just-found");
        clearTimeout(justFoundTimer);
        justFoundTimer=setTimeout(function(){ el.classList.remove("just-found"); },1100);
      }
      refreshDebug();
    }
    function setCue(text){
      if(!cue) return;
      if(text){ cue.querySelector("span").textContent=text; cue.classList.add("show"); ring.classList.add("sensing"); }
      else { cue.classList.remove("show"); ring.classList.remove("sensing"); }
    }
    function novaState(st){ if(FAB.nova3d){ FAB.nova3d.state(st); } }
    function sceneCount(i){ var n=0; (spots[i]||[]).forEach(function(_,j){ if(found(i,j)) n++; }); return n; }
    function totalCount(){ var n=0; spots.forEach(function(list,i){ list.forEach(function(_,j){ if(found(i,j)) n++; }); }); return n; }
    function totalMax(){ return spots.reduce(function(n,l){return n+l.length;},0); }
    function progress(){
      var s=ui.querySelector(".s-now"), st=ui.querySelector(".s-tot"),
          t=ui.querySelector(".t-now"), tt=ui.querySelector(".t-tot");
      if(s) s.textContent=sceneCount(scene);
      if(st) st.textContent=(spots[scene]||[]).length;
      if(t) t.textContent=totalCount();
      if(tt) tt.textContent=totalMax();
    }
    function renderLog(){
      var rows=log.querySelector(".rows"), h="";
      spots.forEach(function(list,i){
        list.forEach(function(sp,j){
          if(!found(i,j)) return;
          h+='<button class="v8-lens-log-row'+(active===key(i,j)?" on":"")+'" data-log-scene="'+i+'" data-log-spot="'+j+'">'+
             '<span class="n">'+esc(sp.id||("0"+(i+1)+"-0"+(j+1)))+'</span><span>'+esc(sp.t)+'</span><span class="x">S-'+(i+1)+'</span></button>';
        });
      });
      rows.innerHTML=h||'<div style="padding:12px;font-size:9px;color:#A6B5C7">尚未发现观察点。移动透镜探索场景。</div>';
      rows.querySelectorAll("[data-log-spot]").forEach(function(b){
        b.addEventListener("click",function(){
          var si=Number(b.dataset.logScene), sj=Number(b.dataset.logSpot);
          if(si!==scene) showScene(si);
          showSpot(spots[si][sj],sj,si,true);
          log.classList.remove("show"); logOpen=false;
        });
      });
    }
    function placeNova(){
      var w=rect.width,h=rect.height, pw=Math.min(360,w-28), ph=nova.offsetHeight||190;
      var nx,ny;
      if(window.innerWidth<=768){
        /* narrow screens: dock the note on the opposite vertical half of the
           lens so it never covers the observation point itself */
        var barH=bar.offsetHeight||100;
        pw=w-20; nova.style.width=pw+"px";
        nx=10;
        ny=(cur.y>h*.5)?10:(h-barH-Math.min(ph,h*.44)-12);
        if(ny<10) ny=10;
      }else{
        nova.style.width="";
        nx=cur.x+130; ny=cur.y-40;
        if(nx+pw>w-12) nx=cur.x-pw-130;
        if(nx<12) nx=12;
        if(nx+pw>w-12) nx=w-pw-12;
        if(ny+ph>h-64) ny=h-ph-72;
        if(ny<12) ny=12;
      }
      nova.style.left=nx+"px"; nova.style.top=ny+"px";
      /* thin leader from lens centre to the panel edge */
      var ex=nx>cur.x?nx:nx+pw, ey=ny+ph/2;
      var dx=ex-cur.x, dy=ey-cur.y;
      leader.style.left=cur.x+"px"; leader.style.top=cur.y+"px";
      leader.style.width=Math.max(0,Math.sqrt(dx*dx+dy*dy))+"px";
      leader.style.transform="rotate("+Math.atan2(dy,dx)+"rad)";
      leader.classList.add("show");
    }
    function showNote(sp){
      note.querySelector(".t").textContent=sp.t; note.querySelector("p").textContent=sp.d;
      /* keep the standalone note for the objective record, but place it high-left
         so it never collides with the NOVA panel near the lens */
      /* the NOVA panel now carries both the dossier number and the objective
         record, so the standalone note stays hidden to avoid overlap */
      var obs=nova.querySelector(".v8-lens-obs"); if(obs) obs.textContent="观察记录 · "+sp.d;
    }
    function hideNote(){ note.classList.remove("show"); }
    function showSpot(sp,j,i,fromLog){
      /* FULL NOVA line — never truncated */
      nova.querySelector(".who").textContent="NOVA / FIELD OBSERVATION "+String(j+1).padStart(2,"0");
      nova.querySelector(".type").textContent=sp.type||"观察";
      nova.querySelector(".v8-lens-nova-id").textContent=(sp.id||"")+"  ·  "+sp.t;
      nova.querySelector(".v8-lens-nova-text").textContent=sp.nova||sp.d;
      nova.classList.add("show");
      if(FAB.nova3d) FAB.nova3d.pulse("discovery",1200);
      clearTimeout(hideTimer);
      if(fromLog){ placeNova(); return; }
      requestAnimationFrame(placeNova);
      /* let the reader stay; leaving a hotspot fades after a grace delay */
      hideTimer=setTimeout(function(){ if(active===key(i,j)) return; nova.classList.remove("show"); leader.classList.remove("show"); },6000);
    }
    function hideSpot(){
      active=""; dwellKey=""; clearTimeout(dwellTimer);
      ring.classList.remove("lock");
      hideNote();
      nova.classList.remove("show"); leader.classList.remove("show");
      if(!nearKey) novaState("idle");
    }
    function crossFeedback(){
      for(var i=0;i<cross.length;i++){
        var c=cross[i], ok=(c.need||[]).every(function(a){ return (state().completed||[]).indexOf(a)>-1; });
        if(!ok) continue;
        state().v9CrossShown=state().v9CrossShown||{};
        var ck=c.need.join("+");
        if(!state().v9CrossShown[ck]){ state().v9CrossShown[ck]=true; ctx.save(); return c.text; }
      }
      return "";
    }
    function maybeSummary(){
      if(!found(scene,0)) return; /* fast path */
      for(var j=0;j<(spots[scene]||[]).length;j++) if(!found(scene,j)) return;
      if(summaryTimer) return;
      summaryTimer=setTimeout(function(){
        summaryTimer=0;
        if(!enabled||sceneCount(scene)<(spots[scene]||[]).length) return;
        summary.querySelector("p").textContent=summaries[scene]||"这段生活现场比我最初预想的复杂。我记录下了这些细节，但还不想急着下结论。";
        var cf=crossFeedback();
        summary.querySelector(".cross").innerHTML=cf?'<p style="border-top:1px dashed rgba(103,220,229,.28);padding-top:10px;margin-top:12px;color:#67DCE5">'+esc(cf)+'</p>':"";
        summary.classList.add("show");
        note.classList.remove("show");
      },(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)?0:520);
    }
    function showScene(i){
      scene=Math.max(0,Math.min(meta.length-1,i));
      /* clean up previous scene: active, note, NOVA, pending timers */
      clearTimeout(dwellTimer); clearTimeout(hideTimer); clearTimeout(summaryTimer);
      dwellTimer=hideTimer=summaryTimer=0; dwellKey=""; active="";
      ring.classList.remove("lock"); nova.classList.remove("show"); leader.classList.remove("show");
      note.classList.remove("show"); summary.classList.remove("show"); log.classList.remove("show"); logOpen=false;
      var b=bg(scene);
      base.style.backgroundImage=b; reveal.style.backgroundImage=b;
      ui.querySelectorAll(".v8-scene-btn").forEach(function(x){ x.classList.toggle("on",Number(x.dataset.scene)===scene); });
      sceneEnterAt=Date.now(); nearKey=""; setCue(""); novaState("idle");
      buildMarkers(); progress(); renderLog();
    }
    function probe(){
      if(!rect||summary.classList.contains("show")) return;
      var list=spots[scene]||[], best=-1, bestD=1e9, bestP=null;
      var near=-1, nearD=1e9;
      for(var j=0;j<list.length;j++){
        var sp=list[j], p=spotScreen(sp);
        var dx=cur.x-p.x, dy=cur.y-p.y, d=Math.sqrt(dx*dx+dy*dy);
        var r=Math.max(58,Math.min(120,(sp.radius||.075)*(rect.width/IW)*IW*1.05));
        /* Progressive signal: 1 at the centre, fading out to 2.2 radii. */
        var prox=Math.max(0,Math.min(1,1-d/(r*2.2)));
        var el=markerEls[j];
        if(el){
          el.style.setProperty("--prox",prox.toFixed(3));
          var nearNow=prox>.28;
          el.classList.toggle("near",nearNow);
          /* V12 — explicit signal state, decoupled from the assist prose toggle. */
          var want=found(scene,j)?"found":(nearNow?"near":"undiscovered");
          if(el.dataset.state!==want) el.dataset.state=want;
        }
        if(d<r&&d<bestD){ best=j; bestD=d; bestP=p; }
        if(!found(scene,j)&&d<r*1.85&&d<nearD){ near=j; nearD=d; }
      }
      /* Approaching, but not yet dwelling: cue only, never the full answer. */
      if(near>=0 && best<0){
        if(nearKey!==key(scene,near)){ nearKey=key(scene,near); novaState("listening"); }
        setCue("检测到记忆信号 · 继续靠近并停留");
        if(markerEls[near]) markerEls[near].classList.add("near");
      }else if(best>=0){
        if(nearKey!==key(scene,best)){ nearKey=key(scene,best); novaState("thinking"); }
        setCue("OBSERVATION AVAILABLE · 发现可观察细节");
      }else{
        if(nearKey){ nearKey=""; if(!active) novaState("idle"); }
        setCue("");
      }
      if(best<0){
        markerEls.forEach(function(el){ if(el) el.classList.remove("scanning"); });
        clearTimeout(dwellTimer); dwellKey=""; if(active){ hideSpot(); } return;
      }
      var k=key(scene,best);
      markerEls.forEach(function(el,i){ if(el) el.classList.toggle("scanning",i===best&&dwellKey===k); });
      if(active===k) return; /* already in this hotspot */
      if(dwellKey!==k){
        clearTimeout(dwellTimer); dwellKey=k;
        /* stable 380ms dwell so fast mouse movement never flashes dialogue */
        dwellTimer=setTimeout(function(){
          if(!enabled||dwellKey!==k||active===k) return;
          active=k; ring.classList.add("lock");
          var sp=spots[scene][best];
          var isNew=mark(scene,best);
          showNote(sp); showSpot(sp,best,scene,false); progress(); renderLog(); refreshMarker(scene,best);
          setCue(""); novaState("discovery");
          if(isNew) maybeSummary();
          if(totalCount()>=5 && !cueState(id).lens) showCue("lens",id,ui);
        },(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)?0:380);
      }
    }
    function apply(){
      ui.style.setProperty("--lx",cur.x+"px"); ui.style.setProperty("--ly",cur.y+"px");
      ui.style.setProperty("--lr",LENS_R+"px");
      /* Keep the proximity cue inside the stage, away from the dossier edge. */
      var wide=rect&&rect.width?rect.width:1000;
      ui.style.setProperty("--cue-x",Math.max(10,(cur.x>wide*.56?cur.x-252:cur.x+58)).toFixed(0)+"px");
      ui.style.setProperty("--cue-y",Math.max(20,cur.y-56).toFixed(0)+"px");
      ring.style.left=cur.x+"px"; ring.style.top=cur.y+"px";
      placeMarkers(); probe();
    }
    function tick(){
      raf=0; if(!enabled) return;
      cur.x+=(target.x-cur.x)*.38; cur.y+=(target.y-cur.y)*.38; apply();
      if(Math.abs(target.x-cur.x)>.5||Math.abs(target.y-cur.y)>.5) raf=requestAnimationFrame(tick);
    }
    function move(e){
      if(!enabled) return;
      var b=stage.getBoundingClientRect(); rect=b;
      var lx=e.clientX-b.left, ly=e.clientY-b.top;
      /* Track the pointer anywhere over the stage — including above the bottom
         console — so boundary hotspots stay reachable. Never block by event
         target: the lens must follow the hand, not the DOM element. */
      if(lx<0||lx>b.width||ly<0||ly>b.height) return;
      var m=Math.min(16,b.width*.08,b.height*.08);
      target.x=Math.max(m,Math.min(b.width-m,lx));
      target.y=Math.max(m,Math.min(b.height-m,ly));
      /* A large pointer jump (scene switch, keyboard focus, touch) must not
         leave the lens easing toward an old hotspot for several frames. */
      if(Math.abs(target.x-cur.x)>LENS_R*1.25||Math.abs(target.y-cur.y)>LENS_R*1.25){
        cur.x=target.x; cur.y=target.y; apply();
      }
      if(!raf) raf=requestAnimationFrame(tick);
    }
    window.addEventListener("pointermove",move,true);
    stage.addEventListener("pointerdown",move);
    var moveBound=true;
    /* V12 — the stage rect MUST be recomputed on resize / scroll. The old code
       captured it once on open, so hotspots drifted away from their visuals
       whenever the viewport changed. */
    function relayout(){
      if(!enabled) return;
      rect=stage.getBoundingClientRect();
      placeMarkers(); refreshDebug();
      cur.x=Math.max(0,Math.min(rect.width,cur.x)); cur.y=Math.max(0,Math.min(rect.height,cur.y));
      apply();
    }
    function onScroll(){ if(enabled&&rect) relayout(); }
    window.addEventListener("resize",relayout);
    window.addEventListener("scroll",onScroll,true);
    var ro=null;
    if(window.ResizeObserver){ ro=new ResizeObserver(function(){ relayout(); }); try{ ro.observe(stage); }catch(e){} }
    ui.querySelectorAll("[data-scene]").forEach(function(b){ b.addEventListener("click",function(){ showScene(Number(b.dataset.scene)); }); });
    ui.querySelector("[data-close]").addEventListener("click",function(){ api.close(); });
    ui.querySelector(".v8-lens-nova-close").addEventListener("click",function(){ nova.classList.remove("show"); leader.classList.remove("show"); });
    ui.querySelector("[data-summary-close]").addEventListener("click",function(){ summary.classList.remove("show"); });
    ui.querySelector(".v8-lens-log h6 button").addEventListener("click",function(){ log.classList.remove("show"); logOpen=false; });
    ui.querySelector("[data-recent]").addEventListener("click",function(){ renderLog(); logOpen=!logOpen; log.classList.toggle("show",logOpen); });
    var nextBtn=ui.querySelector("[data-v11-lens-next]");
    if(nextBtn) nextBtn.addEventListener("click",function(){ showCue("lens",id,ui); });
    var assistBtn=ui.querySelector("[data-assist]");
    function syncAssist(){ if(assistBtn){ assistBtn.setAttribute("aria-pressed",assistOn()?"true":"false");
      assistBtn.textContent=assistOn()?"辅助提示 / ON":"辅助提示 / OFF"; } }
    syncAssist();
    if(assistBtn) assistBtn.addEventListener("click",function(){
      state().lensAssistOff=assistOn()?true:false; ctx.save(); syncAssist();
      if(!assistOn()){ markerEls.forEach(function(e){e.classList.remove("assist");}); setCue(""); }
    });

    /* V12 dev-only debug mode: enabled by ?v12debug=1 or FAB.v12.lensDebug(true).
       Never visible in the shipped experience. */
    var debugOn=/[?&]v12debug=1(?:&|$)/.test(location.search);
    function refreshDebug(){
      if(!debugPanel) return;
      debugPanel.hidden=!debugOn;
      if(!debugOn||!rect) return;
      var lines=["LENS DEBUG / V12",
        "image  "+IW+" x "+IH+"   stage "+Math.round(rect.width)+" x "+Math.round(rect.height),
        "mouse  "+Math.round(cur.x)+","+Math.round(cur.y)+"   scene S-"+(scene+1),
        "assist prose "+(assistOn()?"ON":"OFF")+"   found "+sceneCount(scene)+"/"+((spots[scene]||[]).length)];
      (spots[scene]||[]).forEach(function(sp,j){
        var p=spotScreen(sp), el=markerEls[j];
        var vis=p.x>=0&&p.y>=0&&p.x<=rect.width&&p.y<=rect.height;
        var occ=false;
        try{ var top=document.elementFromPoint(rect.left+p.x,rect.top+p.y);
             occ=!!(top&&top!==el&&!el.contains(top)&&top.className&&String(top.className).indexOf("v10")>-1); }catch(e){}
        lines.push("  "+j+" raw "+Math.round(sp.x*IW)+","+Math.round(sp.y*IH)+
          " -> screen "+Math.round(p.x)+","+Math.round(p.y)+
          " vis="+(vis?"Y":"N")+" occ="+(occ?"Y":"N")+" state="+(el?el.dataset.state:"-")+" found="+(found(scene,j)?"Y":"N"));
      });
      debugPanel.textContent=lines.join("\n");
    }
    FAB.v12LensDebug=function(on){
      if(typeof on==="boolean") debugOn=on;
      refreshDebug(); return debugOn;
    };
    FAB.v9LensDebug=function(){
      return {scene:scene,active:active,dwellKey:dwellKey,cur:{x:cur.x,y:cur.y},
        target:{x:target.x,y:target.y},rect:rect&&{w:rect.width,h:rect.height},
        summary:summary.classList.contains("show"),
        assist:assistOn(),markerStates:markerEls.map(function(e){return e.dataset.state;}),
        markersVisible:markerEls.filter(function(e){return e&&Number(getComputedStyle(e).opacity)>.2;}).length,
        markerTotal:markerEls.length};
    };
    var api={
      open:function(){
        if(enabled) return; enabled=true;
        if(!moveBound){ window.addEventListener("pointermove",move,true); moveBound=true; }
        stage.classList.add("lens-on"); ui.classList.add("active");
        /* on a narrow, scrollable terminal the console button can sit below
           the fold — bring the stage back into view before measuring it */
        if(window.innerWidth<=768 && stage.scrollIntoView){
          try{ stage.scrollIntoView({block:"start"}); }catch(e){}
        }
        rect=stage.getBoundingClientRect();
        var b=rect; cur.x=target.x=b.width/2; cur.y=target.y=b.height/2; apply();
        showScene(scene);
        clearInterval(assistTimer);
        var HINTS=["也许我们可以再观察一下他们手中的物品。","画面边缘似乎还有一些没有被记录的细节。",
          "注意光线落下的位置，那里也许藏着线索。","这段影像中还有些值得留意的细节，试着移向微弱信号。"];
        assistTimer=setInterval(function(){
          if(!enabled||active||summary.classList.contains("show")||!assistOn()) return;
          if(Date.now()-sceneEnterAt<11000) return;
          for(var j=0;j<(spots[scene]||[]).length;j++){
            if(!found(scene,j)){
              if(markerEls[j]) markerEls[j].classList.add("assist");
              setCue(HINTS[scene%HINTS.length]); break;
            }
          }
        },2400);
        var lbl=host.querySelector("#v8-mode-label"); if(lbl) lbl.textContent="TIME LENS / ACTIVE";
      },
      close:function(){
        if(moveBound){ window.removeEventListener("pointermove",move,true); moveBound=false; }
        if(!enabled) return; enabled=false; if(raf) cancelAnimationFrame(raf);
        clearInterval(assistTimer); assistTimer=0;
        clearTimeout(dwellTimer); clearTimeout(hideTimer); clearTimeout(summaryTimer);
        setCue(""); novaState("idle");
        stage.classList.remove("lens-on"); ui.classList.remove("active");
        hideSpot(); summary.classList.remove("show"); log.classList.remove("show"); logOpen=false;
        var lbl=host.querySelector("#v8-mode-label"); if(lbl) lbl.textContent="3D / DARKROOM";
        if(term){ var s=term.snapshot(); if(host.querySelector("#v8-sel")) host.querySelector("#v8-sel").textContent=s.part.n+" / "+s.part.t; }
      },
      isOn:function(){ return enabled; },
      dispose:function(){
        api.close();
        window.removeEventListener("pointermove",move,true);
        stage.removeEventListener("pointerdown",move);
        window.removeEventListener("resize",relayout);
        window.removeEventListener("scroll",onScroll,true);
        if(ro){ try{ ro.disconnect(); }catch(e){} ro=null; }
        if(ui.parentNode) ui.parentNode.removeChild(ui);
        if(FAB.v9LensDebug) FAB.v9LensDebug=null;
        if(FAB.v12LensDebug) FAB.v12LensDebug=null;
      }
    };
    showScene(0);
    return api;
  }

  /* --------------------------------------------------- bind terminal */
  function bindTerm(id,host){
    var archive=FAB.v8Data.archive[id];
    var mount=host.querySelector("#v8-mount");
    var sheet=host.querySelector("#v8-sheet");
    var sel=host.querySelector("#v8-sel"), count=host.querySelector("#v8-count");
    var hint=host.querySelector("#v8-hint");
    var vlabel=host.querySelector("#v8-vantage-label");
    var sheetWrap=sheet&&sheet.parentElement;
    var readMap={}; (state().v8Read&&state().v8Read[id]||[]).forEach(function(i){readMap[i]=true;});
    var requestedId=id, pendingPart=null, pendingSwitch=false;
    var foldBodyT=0, foldSheetT=0, lightTheme="studio";

    function q(sel2){ return host.querySelector(sel2); }
    function showHint(text,ms){
      if(!hint) return;
      hint.textContent=text; hint.classList.add("show");
      if(ms) setTimeout(function(){ if(hint.textContent===text) hint.classList.remove("show"); },ms);
    }
    function applyFold(v){
      var t=q("#v8-term"); if(!t) return;
      clearTimeout(foldBodyT); clearTimeout(foldSheetT);
      var snap=t.classList.contains("reduced-motion");
      if(v){ t.classList.add("fold-body"); foldSheetT=setTimeout(function(){ t.classList.add("folded"); },snap?0:420); }
      else { t.classList.remove("folded"); foldBodyT=setTimeout(function(){ t.classList.remove("fold-body"); },snap?0:360); }
    }

    /* Every real model success — initial, switch, retry, context recovery —
       goes through this ONE commit. The archive can never describe a model
       that is not actually mounted. */
    function commitArtifact(nid,part){
      if(!ctx || !FAB.v8Data.archive[nid]) return;
      id=nid; requestedId=nid; archive=FAB.v8Data.archive[nid];
      readMap={}; (state().v8Read&&state().v8Read[nid]||[]).forEach(function(i){readMap[i]=true;});
      state().currentArtifact=nid; ctx.save();
      var a2=art(nid);
      var obj=q("#v91-obj-line"), hud=q("#v91-hud-num");
      if(obj) obj.innerHTML='OBJECT <b>'+a2.num+'</b> / '+esc(a2.cn)+' · '+esc(a2.en)+' · '+esc(a2.code);
      if(hud) hud.textContent=a2.num+'/05';
      /* rebuild the complete part list: different artifacts have different parts */
      var partHost=q("#v8-part-index");
      if(partHost) partHost.innerHTML='<div class="v8-idx-head">PARTS / '+archive.parts.length+' RECORDS</div>'+partIndexHTML(nid);
      if(count) count.textContent="READ "+Object.keys(readMap).length+" / "+archive.parts.length;
      host.querySelectorAll("[data-v91-switch]").forEach(function(b){
        var on=b.dataset.v91Switch===nid; b.classList.toggle("on",on); b.setAttribute("aria-selected",on?"true":"false");
      });
      if(lens){ try{lens.dispose();}catch(e){} }
      lens=initLens(nid,host);
      var grid=q("#v8-index-grid"); if(grid){ grid.dataset.built=""; grid.innerHTML=""; }
      renderObjectIndex();
      refreshSheet(part||0);
      if(part!=null && term) term.read(part);
      var p=artifactProgress(nid);
      if(pendingSwitch){
        showHint("已切换至 "+a2.cn+" · 线索 "+p.found+" / 15 · 档案 "+p.read+" / "+p.total,3600);
        if(FAB.nova3d){ FAB.nova3d.state(p.done?"reflection":"speaking"); FAB.nova3d.pulse("discovery",1200); }
      }
      pendingSwitch=false; pendingPart=null;
    }
    function rebuild(){
      if(term){ try{term.dispose();}catch(e){} }
      term=FAB.createTerminal(id,mount,termOpts);
      if(term&&term.lighting) term.lighting(lightTheme);
      return term?Promise.resolve({ok:!term.failed,artifactId:id}):Promise.resolve({ok:false,artifactId:id});
    }
    function setBusy(busy,reason){
      var t=q("#v8-term"); if(t) t.classList.toggle("v11-busy",!!busy);
      ["[data-v8-explode]","[data-v8-view]","[data-v8-reset]","[data-v8-lens]","[data-v8-reload]","[data-v8-fold]","#v8-view-menu button"].forEach(function(s){
        host.querySelectorAll(s).forEach(function(b){
          b.disabled=!!busy;
          b.title=busy?(reason||"模型正在加载，请稍候"):"";
        });
      });
    }
    var termOpts={
      artifact:function(nid){ commitArtifact(nid,pendingPart); },
      rejected:function(info){
        requestedId=info.displayed||id;
        host.querySelectorAll("[data-v91-switch]").forEach(function(b){ b.classList.toggle("on",b.dataset.v91Switch===requestedId); });
      },
      cursor:function(i){
        host.querySelectorAll("[data-v8-cursor]").forEach(function(el){ el.classList.toggle("cursor",Number(el.dataset.v8Cursor)===i); });
        refreshSheet(i);
      },
      read:function(i,rec){
        markRead(i); refreshSheet(i);
        if(i===0) showHint("整机档案已读取 · 材质与标注已复原",3200);
        else showHint("已读取 "+rec.n+" / "+rec.t+" · 其他零件已转为幽灵材质",3200);
        noteOp(id,"read");
      },
      vantage:function(i){
        if(vlabel) vlabel.textContent=i<0?"-- / 04":String(i+1).padStart(2,"0")+" / 04";
        host.querySelectorAll("[data-v8-vantage]").forEach(function(b){ b.classList.toggle("on",Number(b.dataset.v8Vantage)===i); });
        if(i>=0) noteOp(id,"viewed");
      },
      fold:function(v){ applyFold(!!v); },
      retract:function(g){
        var t=q("#v8-term");
        if(t){ t.style.setProperty("--give",Number(g||0).toFixed(3)); t.classList.toggle("grid-retract",g>=.42); }
        if(sheetWrap) sheetWrap.style.setProperty("--give",Number(g||0).toFixed(3));
      },
      hover:function(p,rec){ if(p>0&&rec) showHint(rec.n+" / "+rec.t+" · 点击定位该档案"); else if(hint) hint.classList.remove("show"); },
      partclick:function(p){ if(p>0){ refreshSheet(p); if(sheet){ sheet.classList.add("pulse"); setTimeout(function(){ if(sheet) sheet.classList.remove("pulse"); },700); } } },
      explode:function(v){
        var b=q("[data-v8-explode]");
        if(b){
          b.classList.toggle("on",!!v);
          var t=b.querySelector("b"), s=b.querySelector("small");
          if(t) t.textContent=v?"复原":"拆解";
          if(s) s.innerHTML=v?"ASSEMBLE":"EXPLODE";
        }
        showHint(v?"完整分层拆解 · 所有零件保留真实材质":"零件已复原",2600);
        noteOp(id,"exploded");
      },
      interact:function(kind){ noteOp(id,kind); },
      auto:function(v){ var c=q("[data-v8-pref='auto']"); if(c) c.checked=!!v; },
      lighting:function(name){
        lightTheme=name;
        var t=q("#v8-term"); if(t) t.classList.toggle("studio",name==="studio");
        var n=q("#v8-mode-name"); if(n) n.textContent=name==="studio"?"STUDIO":"DARKROOM";
        var m=q("#v8-mode-label"); if(m) m.textContent=name==="studio"?"STUDIO":"DARKROOM";
        var b=q("[data-v8-light-mode]"); if(b) b.classList.toggle("on",name==="darkroom");
      },
      home:function(){ showHint("视角已复位 · 档案状态保持不变",2200); },
      warning:function(w){ if(w&&w.stage==="enhance-detail"&&DEBUG_MODE) console.warn("[FAB] detail enhancement warning",w); },
      status:function(s){
        if(!ctx) return;
        var t=q("#v8-term");
        if(s&&s.ready){ if(t) t.classList.remove("loading-model","load-error"); if(hint) hint.classList.remove("show"); setBusy(false); }
        else if(s&&s.error){ if(t) t.classList.add("load-error"); setBusy(false); showHint("模型加载失败："+(s.reason||"unknown")+" · 可使用 MORE → 重载模型或错误面板重试"); }
        if(FAB.v8) FAB.v8.lastLoadStatus=s;
      },
      loading:function(l){
        if(!ctx) return;
        var t=q("#v8-term"); if(t) t.classList.add("loading-model");
        setBusy(true,"正在读取 "+art(l.artifact).cn+" 的真实 GLB 模型，加载完成后即可操作");
        showHint("正在读取 "+art(l.artifact).cn+" 的真实 GLB 模型…");
      },
      state:function(){},
      onRecover:function(){ return rebuild(); }
    };

    /* V11.3 — never leave an unexplained empty centre. If the ES module that
       owns the renderer failed to load, show a real failure panel and try to
       re-import it. The old build silently produced a blank observation area. */
    function showLoaderFailure(message){
      if(!mount || mount.querySelector(".v11-loader-error")) return;
      var box=document.createElement("div");
      box.className="v10-load-error v11-loader-error";
      box.innerHTML='<div class="v10-le-head"><span>OBJECT LOAD / FAILURE</span><b>三维渲染器</b></div>'+
        '<div class="v10-le-body"><p>三维模型渲染器未能启动，中央观察区为空。</p>'+
        '<code class="why">'+esc(message||"model renderer module unavailable")+'</code>'+
        '<div class="v10-le-actions"><button type="button" data-v11-loader-retry>重新加载 / RETRY</button></div>'+
        '<small>请通过本地服务器打开项目（python3 -m http.server 4173），直接双击 index.html 无法加载 ES 模块。</small></div>';
      mount.appendChild(box);
      var retry=box.querySelector("[data-v11-loader-retry]");
      if(retry) retry.addEventListener("click",function(){ location.reload(); });
      if(FAB.v8) FAB.v8.lastLoadStatus={ready:false,error:true,reason:"loader-unavailable",
        artifact:id,displayedId:id,requestedId:id,stage:"IDLE",loadState:"ERROR"};
    }
    function bootTerminal(){
      if(typeof FAB.createTerminal!=="function"){
        showLoaderFailure("FAB.createTerminal 未注册 / renderer module not loaded");
        try{
          import(new URL('assets/js/v8-terminal.js?retry='+Date.now(),document.baseURI).href)
            .then(function(){
              if(typeof FAB.createTerminal==="function" && mount && document.body.contains(mount)){
                var stalePanel=mount.querySelector(".v11-loader-error");
                if(stalePanel) stalePanel.remove();
                rebuild();
              }
            }).catch(function(e){ showLoaderFailure(String(e&&e.message||e)); });
        }catch(e){ showLoaderFailure(String(e&&e.message||e)); }
        return;
      }
      term=FAB.createTerminal(id,mount,termOpts);
      if(term&&term.lighting) term.lighting("studio");
    }
    bootTerminal();

    function markRead(i){
      readMap[i]=true;
      state().v8Read=state().v8Read||{};
      state().v8Read[id]=Object.keys(readMap).map(Number); ctx.save();
      host.querySelectorAll("[data-v8-cursor]").forEach(function(el){ el.classList.toggle("read",readMap[Number(el.dataset.v8Cursor)]); });
      if(count) count.textContent="READ "+Object.keys(readMap).length+" / "+archive.parts.length;
      var grid=q("#v8-index-grid");
      if(grid) grid.querySelectorAll("[data-goto-art='"+id+"']").forEach(function(el){
        var r=readMap[Number(el.dataset.gotoPart)]; el.classList.toggle("read",!!r);
        var st=el.querySelector(".st"); if(st) st.textContent=r?"READ":"—";
      });
    }
    function refreshSheet(i){
      var rec=archive.parts[i]||archive.parts[0];
      if(sheet) sheet.innerHTML=sheetHTML(rec,i,term?term.snapshot().current:0);
      if(sel) sel.textContent=rec.n+" / "+rec.t;
      var b=sheet&&sheet.querySelector("[data-v8-read]");
      if(b) b.addEventListener("click",function(){ if(term) term.read(); });
    }
    function renderObjectIndex(){
      var ov=q("#v91-object-index"); if(!ov) return;
      ov.outerHTML=objectIndexHTML(requestedId);
      host.querySelectorAll("[data-v91-oi]").forEach(function(b){
        b.addEventListener("click",function(){
          var aid=b.dataset.v91Oi, target=q("#v91-object-index");
          if(target) target.classList.remove("show");
          switchTo(aid);
        });
      });
      host.querySelectorAll("[data-v91-oi-close]").forEach(function(b){
        b.addEventListener("click",function(){ var p=q("#v91-object-index"); if(p) p.classList.remove("show"); });
      });
    }
    function switchTo(nid,partIdx){
      if(!nid || !FAB.v8Data.archive[nid] || !term) return;
      if(nid===requestedId){
        showHint("当前已显示 "+art(nid).cn+" · 无需重复切换",2200);
        return;
      }
      requestedId=nid; pendingPart=(partIdx==null?null:partIdx); pendingSwitch=true;
      var t=q("#v8-term"); if(t) t.classList.add("v91-switching");
      if(lens&&lens.isOn()) lens.close();
      host.querySelectorAll("[data-v91-switch]").forEach(function(b){ b.classList.toggle("on",b.dataset.v91Switch===nid); });
      if(FAB.nova3d) FAB.nova3d.pulse("thinking",900);
      term.switchArtifact(nid).then(function(res){
        if(!term || !ctx) return;
        if(t) t.classList.remove("v91-switching","loading-model");
        if(!res||res.ok||res.reason==="stale"||res.reason==="duplicate") return;
        pendingSwitch=false; pendingPart=null;
        var snap=term.snapshot(); requestedId=snap&&snap.displayedId||id;
        host.querySelectorAll("[data-v91-switch]").forEach(function(b){ b.classList.toggle("on",b.dataset.v91Switch===requestedId); });
        renderObjectIndex();
        showHint("未能读取 "+art(nid).cn+" · 当前仍显示 "+art(requestedId).cn+" · 可点击错误面板重新加载",4800);
      });
    }

    refreshSheet(0);
    renderObjectIndex();

    /* V11.1 — the resident NOVA is a real, state-aware conversation entry. */
    (function bindNovaChannel(){
      var trigger=q("[data-nova-trigger]"), panel=q("#v11-nova-panel");
      if(!trigger||!panel) return;
      function fill(){
        var sid=id||currentId||ids()[0], pr=artifactProgress(sid), v=v11State(sid);
        var s=state(); s.v11NovaTalk=s.v11NovaTalk||{};
        var n=Number(s.v11NovaTalk[sid]||0); s.v11NovaTalk[sid]=n+1; ctx.save();
        var tips=NOVA_TIPS[sid]||NOVA_TIPS.phone, views=NOVA_VIEWS[sid]||NOVA_VIEWS.phone;
        var tipEl=panel.querySelector("[data-np-tip]"), viewEl=panel.querySelector("[data-np-view]"),
            progEl=panel.querySelector("[data-np-progress]");
        if(tipEl) tipEl.textContent=tips[n%tips.length];
        if(viewEl) viewEl.textContent=views[n%views.length];
        var stageIndex=v.done.findIndex(function(x,i){return !x&&i>0;});
        var stageName=stageIndex<0?STAGES[4]:STAGES[Math.max(0,stageIndex)];
        if(progEl) progEl.innerHTML='<div><span>文物 / OBJECT</span><b>'+esc(art(sid).cn)+'</b></div>'+
          '<div><span>当前阶段 / STAGE</span><b>'+stageName.n+' · '+stageName.zh+'</b></div>'+
          '<div><span>已发现细节 / DETAILS</span><b>'+pr.found+' / 15</b></div>'+
          '<div><span>零件档案 / RECORDS</span><b>'+pr.read+' / '+pr.total+'</b></div>'+
          '<div><span>归档状态 / STATUS</span><b>'+(pr.done?"已归档":"进行中")+'</b></div>';
        if(FAB.nova3d){ FAB.nova3d.state(n%2?"thinking":"listening"); FAB.nova3d.pulse("discovery",900); }
      }
      function setOpen(open){
        panel.classList.toggle("show",!!open);
        panel.setAttribute("aria-hidden",open?"false":"true");
        trigger.setAttribute("aria-expanded",open?"true":"false");
        if(open) fill();
      }
      trigger.addEventListener("click",function(){ setOpen(!panel.classList.contains("show")); });
      panel.querySelectorAll("[data-nova-panel-close]").forEach(function(b){
        b.addEventListener("click",function(){ setOpen(false); });
      });
      trigger._v11Close=function(){ setOpen(false); };
    })();

    /* Event delegation survives every part-index rebuild. */
    var partHost=q("#v8-part-index");
    if(partHost) partHost.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest("[data-v8-cursor]");
      if(b && term && !term.failed){ var i=Number(b.dataset.v8Cursor); term.focus(i); refreshSheet(i); showHint("已定位 "+archive.parts[i].n+" / "+archive.parts[i].t+" · 其他零件已转为幽灵材质",2600); }
    });
    var strip=q(".v91-switch-strip");
    if(strip) strip.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest("[data-v91-switch]");
      if(b) switchTo(b.dataset.v91Switch);
    });
    host.querySelectorAll("[data-v91-object-index]").forEach(function(b){
      b.addEventListener("click",function(){ var ov=q("#v91-object-index"); if(ov) ov.classList.toggle("show"); });
    });
    host.querySelectorAll("[data-v8-more]").forEach(function(b){
      b.addEventListener("click",function(){ var s=q("#v8-settings"); if(s) s.classList.add("show"); });
    });
    function openSettings(){ var s=q("#v8-settings"); if(s) s.classList.add("show"); }
    function closeSettings(){ var s=q("#v8-settings"); if(s) s.classList.remove("show"); }
    host.querySelectorAll("[data-v8-settings-close]").forEach(function(b){ b.addEventListener("click",closeSettings); });
    host.querySelectorAll("[data-v8-pref]").forEach(function(input){
      input.addEventListener("change",function(){
        var pref=input.dataset.v8Pref;
        if(pref==="keys"){ var t=q("#v8-term"); if(t) t.classList.toggle("keys-off",!input.checked); }
        else if(pref==="auto"&&term){ term.auto(input.checked); }
        else if(pref==="motion"){
          var t2=q("#v8-term"); if(t2) t2.classList.toggle("reduced-motion",input.checked);
          if(term) term.motion(input.checked);
        }
      });
    });
    function openIndex(){
      var ov=q("#v8-index"); if(!ov) return; ov.classList.add("show");
      var grid=q("#v8-index-grid");
      if(grid&&!grid.dataset.built){
        grid.innerHTML=FAB.artifacts.map(function(a){
          var ar=FAB.v8Data.archive[a.id];
          return '<div class="v8-index-group"><h4>'+a.cn+'</h4><div class="en">'+a.en+' · '+a.code+'</div>'+
            ar.parts.map(function(p,i){
              return '<button class="v8-index-row '+((state().v8Read&&state().v8Read[a.id]||[]).indexOf(i)>-1?"read":"")+'" data-goto-art="'+a.id+'" data-goto-part="'+i+'">'+
                '<span class="n">'+p.n+'</span><span>'+p.t+'</span><span class="st">'+((state().v8Read&&state().v8Read[a.id]||[]).indexOf(i)>-1?"READ":"—")+'</span></button>';
            }).join('')+'</div>';
        }).join("");
        grid.dataset.built="1";
        grid.querySelectorAll("[data-goto-art]").forEach(function(b){
          b.addEventListener("click",function(){
            var aid=b.dataset.gotoArt, part=Number(b.dataset.gotoPart);
            var ov2=q("#v8-index"); if(ov2) ov2.classList.remove("show");
            if(aid===requestedId){ if(term) term.read(part); }
            else switchTo(aid,part);
          });
        });
      }
    }
    host.querySelectorAll("[data-v8-index]").forEach(function(b){ b.addEventListener("click",openIndex); });
    host.querySelectorAll("[data-v8-index-close]").forEach(function(b){
      b.addEventListener("click",function(){ var ov=q("#v8-index"); if(ov) ov.classList.remove("show"); });
    });
    var viewMenu=q("#v8-view-menu");
    var viewBtn=q("[data-v8-view]");
    if(viewBtn) viewBtn.addEventListener("click",function(){ if(viewMenu) viewMenu.classList.toggle("show"); if(viewBtn) viewBtn.classList.toggle("on",!!(viewMenu&&viewMenu.classList.contains("show"))); });
    if(viewMenu) viewMenu.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest("button"); if(!b) return;
      if(b.dataset.v8Vantage!=null && term) term.vantage(Number(b.dataset.v8Vantage));
      else if(b.hasAttribute("data-v8-flip") && term) term.flip();
      viewMenu.classList.remove("show");
    });
    var on=function(sel2,fn){ var el=q(sel2); if(el) el.addEventListener("click",fn); };
    on("[data-v8-explode]",function(){ if(term) term.explode(); });
    on("[data-v8-reset]",function(){ if(term){ term.reset(); refreshSheet(0); var b=q("[data-v8-explode]"); if(b){ b.classList.remove("on"); var bb=b.querySelector("b"),ss=b.querySelector("small"); if(bb) bb.textContent="拆解"; if(ss) ss.innerHTML="EXPLODE"; } } });
    on("[data-v8-lens]",function(){
      if(lens){
        if(lens.isOn()) lens.close(); else lens.open();
        var b=q("[data-v8-lens]"); if(b) b.classList.toggle("on",lens.isOn());
        if(lens.isOn()&&!cueState(id).lens) showCue("lens",id,host);
      }
    });
    on("[data-v8-light-mode]",function(){ if(term) term.lighting(term.snapshot().theme==="studio"?"darkroom":"studio"); });
    on("[data-v8-reload]",function(){
      if(!term) return;
      var b=q("[data-v8-reload]");
      if(b){ b.classList.add("on"); b.textContent="重载中… / LOADING"; }
      showHint("重新读取真实 GLB 模型…");
      term.reload().then(function(res){
        var b2=q("[data-v8-reload]");
        if(b2){ b2.classList.remove("on"); b2.textContent="重载模型 / RELOAD"; }
        showHint(res&&res.ok?"模型已重新载入":"重载失败 · 请查看错误面板",2600);
      });
    });
    host.querySelectorAll("[data-v8-fold]").forEach(function(b){
      b.addEventListener("click",function(){ if(term) term.fold(); });
    });

    if(!lens) lens=initLens(id,host);
    if(pendingLensOpen && lens){
      pendingLensOpen=false;
      lens.open();
      var lensBtn=q("[data-v8-lens]"); if(lensBtn) lensBtn.classList.add("on");
    }
    if(keyHandler) document.removeEventListener("keydown",keyHandler,true);
    keyHandler=function(e){
      var tag=(e.target&&e.target.tagName||"").toLowerCase();
      if(tag==="input"||tag==="textarea"||e.target.isContentEditable) return;
      var k=e.key;
      /* Escape must stay local to the observation terminal even when focus
         has returned to <body>; otherwise the legacy global handler jumps
         to the archive and destroys the research state. */
      if(k!=="Escape" && ctx.page && !ctx.page.contains(document.activeElement)) return;
      if(k==="Escape"){
        var np=q("#v11-nova-panel"), nt=q("[data-nova-trigger]");
        if(np&&np.classList.contains("show")){
          np.classList.remove("show"); np.setAttribute("aria-hidden","true");
          if(nt) nt.setAttribute("aria-expanded","false");
          e.preventDefault(); e.stopPropagation(); return;
        }
        var ov=q("#v8-index"), set=q("#v8-settings"), oi=q("#v91-object-index"), vm=q("#v8-view-menu");
        if(set&&set.classList.contains("show")){ set.classList.remove("show"); e.preventDefault(); e.stopPropagation(); return; }
        if(vm&&vm.classList.contains("show")){ vm.classList.remove("show"); e.preventDefault(); e.stopPropagation(); return; }
        if(oi&&oi.classList.contains("show")){ oi.classList.remove("show"); e.preventDefault(); e.stopPropagation(); return; }
        if(ov&&ov.classList.contains("show")){ ov.classList.remove("show"); e.preventDefault(); e.stopPropagation(); return; }
        if(lens&&lens.isOn()){ lens.close(); e.preventDefault(); e.stopPropagation(); return; }
        if(term){
          var sn=term.snapshot();
          if(sn.manualExplode||sn.current>0){ term.collapse(); refreshSheet(0); }
          else if(sn.folded){ term.vantage(0); term.fold(false); }
          e.preventDefault(); e.stopPropagation();
        }
        return;
      }
      if(!term) return;
      var ids=FAB.artifacts.map(function(a){return a.id;});
      var pos=ids.indexOf(requestedId);
      if(/^[1-5]$/.test(k)){ switchTo(ids[Number(k)-1]); e.preventDefault(); return; }
      if(k==="o"||k==="O"){ var op=q("#v91-object-index"); if(op) op.classList.toggle("show"); e.preventDefault(); return; }
      if(k==="["||k==="]"){ switchTo(ids[(pos+(k==="["?ids.length-1:1))%ids.length]); e.preventDefault(); return; }
      if(k==="ArrowDown"){ term.step(1); e.preventDefault(); }
      else if(k==="ArrowUp"){ term.step(-1); e.preventDefault(); }
      else if(k==="ArrowRight"){ term.vantage(term.snapshot().vantage+1); e.preventDefault(); }
      else if(k==="ArrowLeft"){ term.vantage(term.snapshot().vantage-1); e.preventDefault(); }
      else if(k==="Enter"){ term.read(); e.preventDefault(); }
      else if(k==="i"||k==="I"){ openIndex(); e.preventDefault(); }
      else if(k==="e"||k==="E"){ term.explode(); e.preventDefault(); }
      else if(k==="f"||k==="F"){ term.flip(); e.preventDefault(); }
      else if(k==="r"||k==="R"){ term.reset(); refreshSheet(0); e.preventDefault(); }
      else if(k==="a"||k==="A"){ term.auto(); e.preventDefault(); }
      else if(k==="t"||k==="T"){ if(lens){ lens.isOn()?lens.close():lens.open(); } e.preventDefault(); }
      else if(k==="m"||k==="M"){ openSettings(); e.preventDefault(); }
    };
    document.addEventListener("keydown",keyHandler,true);
  }
  function teardown(){
    connClear();
    pendingLensOpen=false; pendingCue=null;
    if(keyHandler){ document.removeEventListener("keydown",keyHandler,true); keyHandler=null; }
    if(lens){ try{lens.dispose?lens.dispose():lens.close();}catch(e){} lens=null; }
    if(term){ try{term.dispose();}catch(e){} term=null; }
    if(startScroll){ window.removeEventListener("scroll",startScroll); startScroll=null; }
    if(FAB.cover3d){ try{FAB.cover3d.dispose();}catch(e){} }
    if(FAB.nova3d){ try{FAB.nova3d.unmount();}catch(e){} }
    ctx=null; currentId=null;
  }

  /* --------------------------------------------------- SOUND */
  function toggleSound(){
    if(!audio){
      try{
        var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
        audio=new AC();
        var osc=audio.createOscillator(), gain=audio.createGain(), filter=audio.createBiquadFilter();
        osc.type="sine"; osc.frequency.value=110; filter.type="lowpass"; filter.frequency.value=420;
        gain.gain.value=0; osc.connect(filter); filter.connect(gain); gain.connect(audio.destination); osc.start();
        audio._gain=gain;
      }catch(e){ return; }
    }
    audioOn=!audioOn;
    if(audio._gain) audio._gain.gain.setTargetAtTime(audioOn?.035:0,audio.currentTime,.4);
    document.querySelectorAll("[data-v8-sound]").forEach(function(el){ el.textContent="SOUND / "+(audioOn?"ON":"OFF"); });
  }

  /* --------------------------------------------------- V11 stage actions */
  function openLensFor(id){
    if(!ctx) return;
    id=id||currentId||ids()[0];
    if(lens && (lens.isOn()||state().currentArtifact===id)){
      if(!lens.isOn()) lens.open();
      if(lens.isOn()){
        var stage=document.querySelector("#v8-stage");
        if(stage&&stage.scrollIntoView) try{stage.scrollIntoView({block:"center"});}catch(e){}
      }
      return;
    }
    pendingLensOpen=true; pendingCue=null;
    modeOverride="investigation";
    ctx.goto("#/artifact/"+id);
  }
  function goDialogue(id,forceReflect){
    if(!ctx) return;
    id=id||currentId||ids()[0];
    var s=state(), ch=s.chapters[id];
    if(forceReflect && ch && ch.stage!=="done" && ch.stage!=="reflect"){
      var chapter=FAB.v5.chapter(id), n=ctx.chapterFound(id);
      ch.discovered=n; ch.reflection=chapter.reflect(n); ch.stage="reflect";
      ch.dialogue=Array.isArray(ch.dialogue)?ch.dialogue:[];
      ch.dialogue.push({role:"nova",text:ch.reflection,kind:"after-investigation"});
      s.notes[id]=s.notes[id]||ch.note||"";
      ctx.save();
    }
    modeOverride="dialogue"; pendingLensOpen=false;
    ctx.goto("#/artifact/"+id);
  }
  function archiveCurrent(id){
    if(!ctx||!id) return;
    var s=state(), ch=s.chapters[id]||ctx.chapterOf(id);
    var ta=document.getElementById("chapter-note");
    if(ta) ch.note=ta.value.trim();
    if(ch.note) s.notes[id]=ch.note;
    ch.discovered=ctx.chapterFound(id);
    ch.stage="done"; ch.emotion="acknowledge";
    ch.dialogue=Array.isArray(ch.dialogue)?ch.dialogue:[];
    if(FAB.v5.chapter(id).close) ch.dialogue.push({role:"nova",text:FAB.v5.chapter(id).close,kind:"chapter-close"});
    s.chapters[id]=ch;
    if(s.completed.indexOf(id)<0) s.completed.push(id);
    ctx.save();
    modeOverride="dialogue";
    ctx.goto("#/artifact/"+id);
    if(ctx.toast) ctx.toast(art(id).cn+" · 已归档 / ARTIFACT ARCHIVED");
  }
  function bindV11Delegation(){
    if(stageClickBound) return; stageClickBound=true;
    document.addEventListener("click",function(e){
      if(!ctx||!e.target||!e.target.closest) return;
      var st=e.target.closest("[data-v11-stage]");
      if(st){
        var id=st.dataset.id||currentId||ids()[0], n=st.dataset.v11Stage;
        if(n==="01"){ pendingLensOpen=false; modeOverride=null; ctx.goto("#/archive"); }
        else if(n==="02"){ pendingLensOpen=false; modeOverride="investigation"; ctx.goto("#/artifact/"+id); }
        else if(n==="03"){ openLensFor(id); }
        else if(n==="04"){ goDialogue(id,false); }
        else if(n==="05"){
          var ch=(state().chapters||{})[id];
          goDialogue(id,!!ch&&ch.stage!=="done");
        }
        e.preventDefault(); e.stopPropagation(); return;
      }
      var cue=e.target.closest("[data-v11-cue-action]");
      if(cue){
        var action=cue.dataset.v11CueAction, cid=cue.dataset.id||currentId||ids()[0];
        var box=cue.closest(".v11-nova-cue");
        if(box) box.remove();
        if(action==="lens") openLensFor(cid);
        else if(action==="continue"){ /* already recorded as shown: never repeats */ }
        else if(action==="switch"){
          var ov=document.querySelector("#v91-object-index");
          if(ov) ov.classList.add("show"); else { pendingLensOpen=false; modeOverride=null; ctx.goto("#/archive"); }
        }
        else if(action==="back3d"){ if(lens&&lens.isOn()) lens.close(); }
        else if(action==="dialogue") goDialogue(cid,true);
        else if(action==="archive") archiveCurrent(cid);
        else if(action==="next"){
          var list=ids(), next=list[(list.indexOf(cid)+1)%list.length];
          modeOverride=null; pendingLensOpen=false; ctx.goto("#/artifact/"+next);
        }
        else if(action==="report") ctx.goto("#/report");
        e.preventDefault(); e.stopPropagation();
      }
    },false);
  }
  bindV11Delegation();

  /* --------------------------------------------------- render entry */
  /* V11.1 — a real ending: end / restart (with explicit confirmation) /
     archive. Nothing here deletes research state unless the user confirms. */
  function bindFinalActions(){
    if(!ctx) return;
    var modal=document.querySelector("#v11-final-modal");
    function setModal(on){ if(!modal) return; modal.classList.toggle("show",!!on); modal.setAttribute("aria-hidden",on?"false":"true"); }
    function endSession(){
      var s=ctx.state; s.sessionEnded=true; ctx.save();
      var label=document.querySelector("[data-final-end-label]");
      if(label) label.textContent="研究已完成";
      if(FAB.nova3d){ FAB.nova3d.state("farewell"); FAB.nova3d.pulse("discovery",1200); }
      if(ctx.toast) ctx.toast("研究已正式结束 · 档案完整保留 / SESSION COMPLETE");
      if(!document.querySelector(".v11-session-ended")&&document.querySelector(".v11-final-actions")){
        var n=document.createElement("div"); n.className="v11-session-ended";
        n.textContent="SESSION COMPLETE / 本次研究已正式结束 · 档案仍然保留";
        document.querySelector(".v11-final-actions").after(n);
      }
    }
    document.querySelectorAll("[data-final-action]").forEach(function(b){
      b.addEventListener("click",function(){
        var act=b.dataset.finalAction;
        if(act==="end"){ endSession(); return; }
        if(act==="archive"){ ctx.goto("#/archive"); return; }
        if(act==="restart"){ setModal(true); }
      });
    });
    if(modal) modal.querySelectorAll("[data-final-modal]").forEach(function(b){
      b.addEventListener("click",function(){
        var choice=b.dataset.finalModal;
        if(choice==="cancel"){ setModal(false); return; }
        if(choice==="keep"){ setModal(false); ctx.goto("#/start"); return; }
        if(choice==="reset"){
          setModal(false);
          if(ctx.resetState) ctx.resetState();
          else { try{ localStorage.removeItem("fab-archive-state-v1"); }catch(e){} }
          ctx.goto("#/start");
          if(ctx.toast) ctx.toast("研究记录已清除 / ARCHIVE RESET");
        }
      });
    });
  }

  FAB.v8={
    render:function(r,c){
      teardown(); ctx=c;
      var view=r.view, param=r.param;
      var html="", top="", task="", navKey="", cls="v8-page";
      var s=c.state;
      s.v8Read=s.v8Read||{};
      s.v8Prologue=s.v8Prologue||{stage:0};
      if(s.v8Prologue.step&&s.v8Prologue.stage==null) s.v8Prologue={stage:0};
      var navDone={prologue:!!s.started,archive:ctx.allDone(),observation:s.directions&&s.directions.length>=3,report:!!s.submitted,final:false};
      var navLocked={report:!ctx.allDone(),final:!s.submitted};

      if(view==="start"){ html=startHTML(); top="COVER"; task="开启研究"; cls="v9-start-route"; }
      else if(view==="connection"){ html=connectionHTML(); top="MEMORY CONNECTION"; task="正在建立与未来的研究连接"; cls="v10-conn-route"; }
      else if(view==="home"){ html=homeHTML(); top="ENTRY GATEWAY"; task="接受研究任务，进入档案系统"; }
      else if(view==="prologue"){ html=prologueHTML(); top="01 / FIRST CONTACT"; task="与 NOVA 建立连接"; navKey="prologue"; }
      else if(view==="archive"){ html=archiveHTML(); top="02 / ARCHIVE INDEX"; task="选择一件文物，开始数字化研究"; navKey="archive"; }
      else if(view==="artifact"){
        if(param!==lastArtifactParam){ modeOverride=null; lastArtifactParam=param; }
        currentId=param||"phone";
        var useTerm=(modeOverride==="investigation")||((s.chapters[currentId]||{}).stage==="investigate"&&modeOverride!=="dialogue");
        html=useTerm?terminalHTML(currentId):dialogueHTML(currentId);
        top="02 / ARTIFACT RESEARCH"; task="观察文物 · 读取档案 · 使用时间透镜"; navKey="archive";
        if(useTerm) cls+=" v8-term-route";
        document.body.classList.add("v8-term-route");
      }
      else if(view==="final"){ html=finalHTML(); top="05 / FINAL ARCHIVE"; task="导出并保存你的个人最终档案"; navKey="final"; }
      else { lastArtifactParam=null; modeOverride=null; document.body.classList.remove("v8-chrome","v8-term-route"); return false; }
      if(view!=="artifact"){ lastArtifactParam=null; modeOverride=null; }

      document.body.classList.add("v8-chrome");
      if(view!=="artifact") document.body.classList.remove("v8-term-route");
      var host=c.page.parentNode;
      var renderKey=view+"/"+(param||"");
      var keepScroll=renderKey===lastRenderKey;
      var savedHost=keepScroll&&host?host.scrollTop:0;
      var savedWin=keepScroll?(window.scrollY||document.documentElement.scrollTop||0):0;
      lastRenderKey=renderKey;
      c.page.innerHTML=html;
      c.page.className="page page-"+view+" "+cls;
      document.body.dataset.route=view;
      document.body.classList.toggle("quiet-workbench",false);
      document.body.classList.toggle("final-warm",view==="final");
      /* Restore the actual scroll owner, without animating through the page. */
      var prevBehavior=host?host.style.scrollBehavior:"";
      var prevDocBehavior=document.documentElement.style.scrollBehavior;
      if(host) host.style.scrollBehavior="auto";
      document.documentElement.style.scrollBehavior="auto";
      if(host) host.scrollTop=savedHost;
      window.scrollTo(0,savedWin);
      requestAnimationFrame(function(){
        if(host) host.style.scrollBehavior=prevBehavior;
        document.documentElement.style.scrollBehavior=prevDocBehavior;
      });
      c.updateChrome({view:view,navKey:navKey,navDone:navDone,navLocked:navLocked,top:top,task:task,
        subject:view==="artifact"?art(currentId):null});

      /* view-local binds */
      if(view==="start") bindStart();
      if(view==="connection") bindConnection();
      if(view==="final") bindFinalActions();
      c.page.querySelectorAll("[data-v8-sound]").forEach(function(el){ el.addEventListener("click",toggleSound); });
      c.page.querySelectorAll("[data-v101-choice]").forEach(function(el){
        el.addEventListener("click",function(){
          var kind=el.dataset.v101Choice, val=el.dataset.v101Value;
          s.started=true;
          if(kind==="connection"){ s.v8Prologue.connectionResponse=val; s.v8Prologue.stage=10; }
          else if(kind==="perspective"){ s.v8Prologue.initialResearchPerspective=val; s.v8Prologue.stage=11; }
          else if(kind==="role"){
            s.v8Prologue.role=val;
            s.v8Prologue.tutorialPreference=(val==="tutorial");
            if(val==="tutorial") s.v8Prologue.stage=3;
            else { s.v8Prologue.stage=2; c.save(); c.goto("#/archive"); return; }
          }
          c.save(); c.goto("#/prologue");
        });
      });
      c.page.querySelectorAll("[data-v101-next]").forEach(function(el){
        el.addEventListener("click",function(){
          var v=el.dataset.v101Next;
          if(v==="archive"){ s.v8Prologue.stage=2; c.save(); c.goto("#/archive"); }
          else { s.v8Prologue.stage=Number(v)||1; c.save(); c.goto("#/prologue"); }
        });
      });
      c.page.querySelectorAll("[data-v101-reveal]").forEach(function(el){
        el.addEventListener("click",function(){
          var root=c.page.querySelector(".v101-prologue"); if(root) root.classList.add("revealed");
        });
      });
      c.page.querySelectorAll("[data-v101-replay]").forEach(function(el){
        el.addEventListener("click",function(){
          s.v8Prologue.stage=0; s.v8Prologue.role="replay"; c.save(); c.goto("#/prologue");
        });
      });
      c.page.querySelectorAll("[data-v8-mode]").forEach(function(el){
        el.addEventListener("click",function(){
          modeOverride=el.dataset.v8Mode||"investigation";
          c.goto("#/artifact/"+currentId);
        });
      });
      mountActiveNova(c.page,view);
      if(view==="artifact"){
        var use=(modeOverride==="investigation")||((s.chapters[currentId]||{}).stage==="investigate"&&modeOverride!=="dialogue");
        if(use){
          bindTerm(currentId,c.page);
          if(pendingPart&&pendingPart.id===currentId){
            var pp=pendingPart.part; pendingPart=null;
            if(term) term.read(pp);
          }
        }
      }
      return true;
    },
    snapshot:function(){ return term?term.snapshot():null; },
    teardown:teardown
  };
})();
