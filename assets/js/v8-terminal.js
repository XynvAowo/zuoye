/* ============================================================
   FAB / V10.1 — DARKROOM OBJECT TERMINAL
   One renderer. One model graph. One atomic commit path.

   Every GLB request owns a token and always settles with a
   structured object {ok,artifactId,token,reason}. A model is
   declared READY only after a real frame containing its meshes
   has been rendered. Stale requests never touch the scene,
   archive, loading state or failure panel.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three-addons/GLTFLoader.js';
import { RoomEnvironment } from '../vendor/three-addons/RoomEnvironment.js';
import { enhance as enhanceDetail } from './v91-detail.js';

window.FAB = window.FAB || {};
var DATA = null;

/* V11.3 — resolve GLBs from THIS MODULE's URL, never from the page path.
   Hash routes, sub-directory previews and query-string cache busters all
   previously depended on a document-relative 'assets/models/' string. */
var MODEL_ROOT = (function(){
  try { return new URL('../models/', import.meta.url).href; }
  catch(e) { return new URL('assets/models/', document.baseURI).href; }
})();
function modelURL(id){ return MODEL_ROOT + encodeURIComponent(id) + '.glb'; }
FAB.assetURL = FAB.assetURL || function(kind, id){
  if(kind === "model") return modelURL(id);
  return new URL('../' + kind + '/' + id, import.meta.url).href;
};

/* ------------------------------------------------------------ diagnostics */
var DEBUG = (function(){
  try{ return /[?&]debug=1/.test(location.search) || localStorage.getItem('fab-debug') === '1'; }
  catch(e){ return false; }
})();
if(!FAB.terminalDiag){
  FAB.terminalDiag = {
    debug:DEBUG, renderers:0, frames:0, instances:0,
    requests:0, lastRequest:0, lastError:null, history:[],
    report:function(){
      return {debug:DEBUG,renderers:FAB.terminalDiag.renderers,frames:FAB.terminalDiag.frames,
        instances:FAB.terminalDiag.instances,requests:FAB.terminalDiag.requests,
        lastRequest:FAB.terminalDiag.lastRequest,lastError:FAB.terminalDiag.lastError,
        history:FAB.terminalDiag.history.slice(-12)};
    }
  };
}
function diagError(stage, detail){
  var d=FAB.terminalDiag;
  d.lastError={stage:stage,detail:String(detail&&detail.message||detail||""),at:Date.now()};
  d.history.push(d.lastError);
  if(d.history.length>60) d.history.shift();
  if(DEBUG) console.warn("[FAB terminal]",stage,detail);
}

/* ------------------------------------------------------------ utils */
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function lerp(a,b,t){ return a+(b-a)*t; }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function disposeTree(root){
  if(!root) return;
  var g=new Set(),m=new Set(),t=new Set();
  root.traverse(function(o){
    if(o.geometry) g.add(o.geometry);
    var ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
    ms.forEach(function(mm){ m.add(mm); Object.keys(mm).forEach(function(k){ var v=mm[k]; if(v&&v.isTexture) t.add(v); }); });
  });
  t.forEach(function(x){ try{x.dispose();}catch(e){} });
  m.forEach(function(x){ try{x.dispose();}catch(e){} });
  g.forEach(function(x){ try{x.dispose();}catch(e){} });
}

var GHOST = new THREE.Color(0x7C8B9C);
/* V11.3 — the observation space now uses the same neutral blue-black family
   as the rest of the site. STUDIO / DARKROOM differ only in exposure and
   background brightness; neither introduces green, brown or warm-black UI. */
var SCENE_BG = 0x0D1420;
var LIGHTS = {
  studio:{
    ambient:1.12, key:1.55, rim:.92, warm:.32, fill:1.05,
    exposure:1.14, env:1.0,
    bg:new THREE.Color(0x172436), shadow:0.30,
    hemi:new THREE.Color(0xDDE8F4), keyColor:new THREE.Color(0xF0F6FF)
  },
  darkroom:{
    ambient:.62, key:2.18, rim:2.65, warm:1.28, fill:.98,
    exposure:1.06, env:.78,
    bg:new THREE.Color(SCENE_BG), shadow:0.18,
    hemi:new THREE.Color(0x9FB4CC), keyColor:new THREE.Color(0xEAF2FF)
  }
};
var VANTAGES = {
  whole:[0,0,6.4, 0,0,0],
  iso:[4.4,3.2,5.0, 0,0,0],
  front:[0,0.2,6.0, 0,0,0],
  top:[0,6.2,0.01, 0,0,0],
  detail:[2.6,1.4,3.6, 0,0,0]
};
/* Per-artifact default framing. Flat objects (photo / letter) need a raised
   angle so their face stays readable instead of collapsing into an edge. */
var FRAMING = {
  phone:   { whole:[0,.15,6.3, 0,0,0], iso:[4.3,3.0,5.0, 0,0,0] },
  earbuds: { whole:[1.5,1.15,5.5, 0,0,0], iso:[4.0,2.7,4.8, 0,0,0] },
  takeout: { whole:[1.7,1.25,5.5, 0,0,0], iso:[4.6,3.0,4.8, 0,0,0] },
  photo:   { whole:[1.1,2.75,5.3, 0,-.06,0], iso:[3.4,3.7,4.3, 0,0,0] },
  letter:  { whole:[.9,2.45,5.4, 0,-.08,0], iso:[3.1,3.5,4.5, 0,0,0] }
};

function createTerminal(id, mount, opts){
  opts = opts || {};
  DATA = DATA || (window.FAB && FAB.v8Data);
  if(!DATA || !mount) return null;
  var on = function(name){ if(typeof opts[name]==="function") opts[name].apply(null,Array.prototype.slice.call(arguments,1)); };

  var initialId = id;
  var activeId = id;                  /* the artifact whose GLB is actually mounted */
  var targetId = id;                  /* the latest requested artifact */
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var S = {
    id:id, requestedId:id, displayedId:id, cursor:0, current:0,
    vantage:0, savedVantage:-1, exploded:false, manualExplode:false, flipped:false,
    theme:"studio", motionReduce:reduce,
    radius:6.4, radiusGoal:6.4, give:0, autoFold:false, manualFold:false, detailFold:false,
    rotX:-.06, rotY:.42, rotGoalX:-.06, rotGoalY:.42,
    dragging:false, lastX:0,lastY:0, velX:0,velY:0, lastInput:performance.now(),
    auto:false, alive:true, disposing:false, failed:false,
    partMeshes:[], groups:[], tags:[], lines:[], hoverPart:-1,
    ready:false, switching:false,
    loadState:"IDLE", stage:"IDLE", contextState:"READY",
    reqToken:0, switchToken:0, restoreTimer:0, diagTimer:0, restoreAttempts:0,
    firstFrame:null, pending:Object.create(null), retryId:null
  };
  var stageShift = Number(opts.stageShift||0);
  var archive = DATA.archive[activeId]||DATA.archive.phone;
  var api = null;

  /* ------------------------------------------------ failure UI (no api needed) */
  function artifactName(mid){
    var a=(FAB.artifacts||[]).filter(function(x){return x.id===mid;})[0];
    return a?(a.num+" "+a.cn+" / "+a.en):mid;
  }
  function clearFailure(){
    mount.querySelectorAll(".v10-load-error").forEach(function(n){ n.remove(); });
    var d=mount.querySelector(".v10-diag"); if(d) d.remove();
  }
  function recoverRequest(full){
    /* A lost renderer must be replaced, not asked to parse another GLB. */
    var needFull=!!full || S.failed || S.contextState!=="READY";
    if(needFull){
      if(typeof opts.onRecover==="function") return opts.onRecover({artifact:activeId||initialId,full:true});
      if(api && typeof api.reinitialize==="function") return api.reinitialize();
      return Promise.resolve(false);
    }
    if(api && typeof api.reload==="function") return api.reload();
    if(typeof opts.onRecover==="function") return opts.onRecover({artifact:activeId,full:true});
    return Promise.resolve(false);
  }
  function renderFailure(info){
    clearFailure();
    info=info||{};
    var box=document.createElement("div");
    box.className="v10-load-error";
    var reason=info.reason||"load-failed";
    var reasonCN=({"no-webgl":"浏览器未提供可用的 WebGL 上下文",
      "context-lost":"WebGL 上下文丢失",
      "restore-failed":"渲染上下文恢复失败",
      "timeout":"模型请求超时",
      "model-http":"GLB 文件请求失败",
      "parse":"GLB 解析失败",
      "empty":"GLB 中没有可显示的网格",
      "commit":"模型提交到场景失败",
      "first-frame":"模型已完成加载，但首次真实渲染失败",
      "load-failed":"模型文件加载失败"})[reason]||reason;
    var showing=info.displayed||activeId;
    box.innerHTML='<div class="v10-le-head"><span>OBJECT LOAD / FAILURE</span><b>'+esc(artifactName(info.artifact||targetId))+'</b></div>'+
      '<div class="v10-le-body"><p>'+esc(reasonCN)+'</p>'+
      '<code>'+esc(info.url||modelURL(info.artifact||targetId))+'</code>'+
      (info.message?'<code class="why">'+esc(info.message)+'</code>':'')+
      (showing&&showing!==(info.artifact||targetId)?'<p class="v10-le-showing">当前仍显示：'+esc(artifactName(showing))+'。档案未同步，请重新加载。</p>':'')+
      '<div class="v10-le-actions"><button type="button" data-v10-retry>重新加载 / RETRY</button>'+
      '<button type="button" data-v10-reinit>重新初始化 / REINIT</button>'+
      '<a href="#/archive">返回档案 / ARCHIVE</a></div>'+
      '<small>此面板代表真实加载失败，不以 SVG 或截图冒充三维模型。</small></div>';
    mount.appendChild(box);
    var retry=box.querySelector("[data-v10-retry]");
    if(retry) retry.addEventListener("click",function(){ recoverRequest(false); });
    var reinit=box.querySelector("[data-v10-reinit]");
    if(reinit) reinit.addEventListener("click",function(){ recoverRequest(true); });
    on("status",{ready:false,error:true,reason:reason,artifact:info.artifact||targetId,
      displayedId:activeId,requestedId:targetId,stage:S.stage,loadState:S.loadState});
  }

  /* Renderer failure MUST NOT call an uninitialised API. The inert api below is
     fully callable and delegates recovery back to the application layer. */
  function inertApi(reason,message){
    var failSnapshot={id:initialId,displayedId:initialId,requestedId:initialId,ready:false,error:true,
      reason:reason,loadState:"ERROR",stage:"IDLE",contextState:"CONTEXT_LOST",token:0,meshes:0,
      cursor:0,current:0,vantage:0,exploded:false,manualExplode:false,theme:"studio",flipped:false,
      radius:6.4,folded:false,give:0,auto:false,failed:true};
    var noop=function(){ return failSnapshot; };
    return {
      failed:true, alive:false, ready:false,
      reload:function(){ return typeof opts.onRecover==="function"?opts.onRecover({artifact:initialId,full:true}):Promise.resolve(false); },
      reinitialize:function(){ return typeof opts.onRecover==="function"?opts.onRecover({artifact:initialId,full:true}):Promise.resolve(false); },
      dispose:function(){ clearFailure(); },
      snapshot:function(){ return failSnapshot; },
      partCount:function(){ return 0; }, parts:function(){ return []; },
      cursor:noop, step:noop, focus:noop, read:noop, vantage:noop, explode:noop, collapse:noop,
      flip:noop, home:noop, reset:noop, auto:noop, fold:noop, lighting:noop, motion:noop,
      switchArtifact:function(){ return Promise.resolve({ok:false,artifactId:targetId,token:0,reason:reason}); }
    };
  }

  var renderer;
  try{ renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"}); }
  catch(e){
    diagError("webgl-init",e);
    S.failed=true; S.loadState="ERROR"; S.stage="IDLE"; S.contextState="CONTEXT_LOST";
    renderFailure({artifact:initialId,reason:"no-webgl",message:String(e&&e.message||e)});
    return inertApi("no-webgl",String(e&&e.message||e));
  }
  FAB.terminalDiag.renderers++; FAB.terminalDiag.instances++;
  renderer.setClearColor(SCENE_BG,1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "v8-canvas";
  renderer.domElement.setAttribute("aria-label","三维文物观察视窗");

  renderer.domElement.addEventListener("webglcontextlost",function(e){
    e.preventDefault();
    if(!S.alive || S.disposing) return;
    clearTimeout(S.restoreTimer);
    S.contextState="CONTEXT_LOST"; S.loadState="CONTEXT_LOST"; S.stage="IDLE";
    if(tick.raf) cancelAnimationFrame(tick.raf); tick.raf=0;
    diagError("context-lost",activeId);
    renderFailure({artifact:activeId,displayed:activeId,reason:"context-lost",
      message:"WebGL 上下文已丢失。可重新初始化渲染器。"});
    /* Restored contexts are unreliable in some drivers: build a fresh renderer. */
    S.restoreTimer=setTimeout(function(){
      if(S.alive && S.contextState==="CONTEXT_LOST") recoverRequest(true);
    },1600);
  },false);
  renderer.domElement.addEventListener("webglcontextrestored",function(){
    if(!S.alive || S.disposing) return;
    clearTimeout(S.restoreTimer);
    diagError("context-restored",activeId);
    recoverRequest(true);
  },false);
  mount.appendChild(renderer.domElement);

  var overlay = document.createElement("div"); overlay.className="v8-overlay";
  overlay.setAttribute("aria-hidden","true");
  var svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("class","v8-lines"); svg.setAttribute("preserveAspectRatio","none");
  overlay.appendChild(svg);
  var tagLayer = document.createElement("div"); tagLayer.className="v8-tags";
  overlay.appendChild(tagLayer);
  mount.appendChild(overlay);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(SCENE_BG);
  scene.fog = new THREE.FogExp2(SCENE_BG,0.014);
  var camera = new THREE.PerspectiveCamera(34,1,.1,120);
  camera.position.set(0,0,6.4);
  var camGoal = {px:0,py:0,pz:6.4,tx:0,ty:0,tz:0};
  var camNow  = {px:0,py:0,pz:6.4,tx:0,ty:0,tz:0};

  var ambient = new THREE.HemisphereLight(0xDDE8F4,0x111B29,1.02); scene.add(ambient);
  var key = new THREE.DirectionalLight(0xF0F6FF,1.42);
  key.position.set(3.6,5.2,4.6); key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.near=.5; key.shadow.camera.far=18;
  key.shadow.camera.left=-4; key.shadow.camera.right=4;
  key.shadow.camera.top=4; key.shadow.camera.bottom=-4;
  key.shadow.bias=-.0007; key.shadow.normalBias=.02;
  scene.add(key);
  var rim = new THREE.SpotLight(0x8FB8FF,.78,22,Math.PI/5,.55,1.2);
  rim.position.set(-4.2,2.4,-3.4); rim.target.position.set(0,0,0); scene.add(rim); scene.add(rim.target);
  var warm = new THREE.PointLight(0xD5A477,.3,14); warm.position.set(2.8,-2.2,2.4); scene.add(warm);
  var fill = new THREE.PointLight(0x7E9CC4,1.0,18); fill.position.set(-2.5,-2.8,3.2); scene.add(fill);

  var pmrem = new THREE.PMREMGenerator(renderer);
  var room = new RoomEnvironment();
  var envRT = pmrem.fromScene(room,.03);
  scene.environment = envRT.texture;
  room.dispose && room.dispose(); pmrem.dispose();

  /* V10.2 — no pedestal, no circular stage, no grid floor. The only thing
     beneath the object is a soft, unbounded alpha gradient: a distance cue,
     not a display platform. Its alpha falls to exactly zero at the edges. */
  var shadowTex=(function(){
    var c=document.createElement("canvas"); c.width=c.height=256;
    var x=c.getContext("2d");
    var g=x.createRadialGradient(128,128,4,128,128,126);
    g.addColorStop(0,"rgba(0,0,0,.68)"); g.addColorStop(.42,"rgba(0,0,0,.34)");
    g.addColorStop(.72,"rgba(0,0,0,.09)"); g.addColorStop(1,"rgba(0,0,0,0)");
    x.fillStyle=g; x.fillRect(0,0,256,256);
    var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
  })();
  var shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.26,
    depthWrite:false,toneMapped:false});
  var shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(9,9),shadowMat);
  shadowPlane.rotation.x=-Math.PI/2; shadowPlane.position.y=-1.94; shadowPlane.renderOrder=-1;
  scene.add(shadowPlane);
  /* Runtime inspection hook used by the acceptance harness: proves the live
     scene contains no GridHelper / pedestal geometry, only the soft shadow. */
  FAB.terminalDiag.inspectScene=function(){
    var types={};
    scene.traverse(function(o){ if(o.geometry) types[o.geometry.type]=(types[o.geometry.type]||0)+1; });
    return {types:types,hasGrid:scene.children.some(function(o){return o.type==="GridHelper";}),
      shadow:!!shadowPlane,background:'#'+scene.background.getHexString()};
  };
  var lightNow={
    ambient:ambient.intensity, key:key.intensity, rim:rim.intensity,
    warm:warm.intensity, fill:fill.intensity, exposure:renderer.toneMappingExposure, env:1.0,
    bg:scene.background.clone(), shadow:LIGHTS.studio.shadow,
    hemi:ambient.color.clone(), keyColor:key.color.clone()
  };

  var stage = new THREE.Group(); scene.add(stage);
  var pivot = new THREE.Group(); stage.add(pivot);
  var objectRoot = null;
  var loader = new GLTFLoader();

  function buildTags(modelId){
    var ar=DATA.archive[modelId]||archive;
    S.tags.forEach(function(t){ if(t.parentNode) t.parentNode.removeChild(t); });
    S.lines.forEach(function(l){ if(l.parentNode) l.parentNode.removeChild(l); });
    S.tags=[]; S.lines=[];
    ar.parts.forEach(function(p,i){
      if(i===0) return;
      var line=document.createElementNS("http://www.w3.org/2000/svg","line");
      line.setAttribute("class","v8-line"); line.setAttribute("stroke","#B17A50");
      line.setAttribute("stroke-width","1"); line.setAttribute("opacity","0");
      svg.appendChild(line); S.lines.push(line);
      var tag=document.createElement("div"); tag.className="v8-tag";
      tag.innerHTML='<span class="v8-tag-n">'+esc(p.n)+'</span><span class="v8-tag-t">'+esc(p.t)+'</span>';
      tagLayer.appendChild(tag); S.tags.push(tag);
    });
  }
  buildTags(activeId);

  function status(stageName){
    var c=renderer.domElement;
    return {ready:!!(stageName==="READY"&&S.ready),error:false,stage:stageName||S.stage,
      loadState:S.loadState,contextState:S.contextState,artifact:activeId,
      displayedId:activeId,requestedId:targetId,meshes:S.partMeshes.length,token:S.reqToken,
      frames:FAB.terminalDiag.frames,canvas:{w:c.width,h:c.height}};
  }

  /* ------------------------------------------------ request → parse → commit → frame */
  function stale(token,modelId,swToken,expectSwitch){
    return !S.alive || S.disposing || token!==S.reqToken || modelId!==targetId ||
      (expectSwitch && swToken!==S.switchToken);
  }
  function prepare(sceneRoot,modelId){
    /* Enhancement is optional; the untouched GLB is always sufficient. */
    try{ enhanceDetail(modelId,sceneRoot); }
    catch(e){ diagError("enhance-detail",e); on("warning",{artifact:modelId,stage:"enhance-detail",message:String(e&&e.message||e)}); }
    var box=new THREE.Box3().setFromObject(sceneRoot);
    var size=box.getSize(new THREE.Vector3());
    if(!isFinite(size.x)||!isFinite(size.y)||!isFinite(size.z)||Math.max(size.x,size.y,size.z)<1e-4)
      throw new Error("invalid bounding box");
    var center=box.getCenter(new THREE.Vector3());
    sceneRoot.position.sub(center);
    var scale=3.65/Math.max(size.x,size.y,size.z);
    var meshes=[];
    sceneRoot.traverse(function(o){
      if(!o.isMesh) return;
      var pIdx=DATA.partOfNode(modelId,o.name||"");
      var mat=o.material;
      if(Array.isArray(mat)) mat=mat.map(function(x){ return x.clone(); });
      else if(mat) mat=mat.clone();
      if(mat){
        (Array.isArray(mat)?mat:[mat]).forEach(function(mm){
          mm.transparent=true; mm.depthWrite=true;
          if("envMapIntensity" in mm) mm.envMapIntensity=1.0;
          mm.userData.base={color:mm.color?mm.color.clone():new THREE.Color(0xffffff),
            metalness:("metalness" in mm)?mm.metalness:.4,
            roughness:("roughness" in mm)?mm.roughness:.5,
            opacity:("opacity" in mm)?mm.opacity:1};
          mm.userData.ghost=0;
        });
      }
      o.material=mat; o.castShadow=true; o.receiveShadow=true;
      o.userData.v8={part:pIdx,ghost:0,home:o.position.clone(),offGoal:new THREE.Vector3()};
      meshes.push(o);
    });
    if(!meshes.length) throw new Error("no mesh in GLB");
    var wrapper=new THREE.Group(); wrapper.scale.setScalar(scale);
    wrapper.userData.baseScale=scale;
    wrapper.add(sceneRoot);
    return {wrapper:wrapper,meshes:meshes,scale:scale,size:size.clone()};
  }
  function replaceModel(prepared,modelId){
    /* The ONLY place that mutates the mounted model graph. */
    if(objectRoot){ disposeTree(objectRoot); pivot.remove(objectRoot); objectRoot=null; }
    S.partMeshes=[]; S.groups=[];
    S.hoverPart=-1; S.ready=true;
    activeId=modelId; S.id=modelId; S.displayedId=modelId;
    archive=DATA.archive[modelId]||DATA.archive.phone;
    S.partMeshes=prepared.meshes;
    S.groups=archive.parts.map(function(){ return {userData:{offGoal:new THREE.Vector3()}}; });
    objectRoot=prepared.wrapper;
    pivot.add(objectRoot);
    /* Anchor the unbounded shadow just below this artifact's own bounds. */
    if(prepared.size && shadowPlane)
      shadowPlane.position.y=-prepared.size.y*prepared.scale*.5-.16;
    if(!reduce) objectRoot.scale.setScalar(Math.max(.0001,prepared.scale*.001));
    S.cursor=0; S.current=0; S.vantage=0; S.savedVantage=-1;
    S.exploded=false; S.manualExplode=false; S.flipped=false;
    S.radius=S.radiusGoal=6.4; S.give=0;
    S.autoFold=false; S.manualFold=false; S.detailFold=false;
    S.rotX=-.06; S.rotGoalX=-.06; S.rotY=.42; S.rotGoalY=.42;
    S.lastInput=performance.now();
    buildTags(modelId);
    applyState(true);
  }

  function requestModel(modelId,cfg){
    cfg=cfg||{};
    var swToken=cfg.switchToken||S.switchToken;
    var expectSwitch=!!cfg.expectSwitch;
    var token=++FAB.terminalDiag.requests;
    S.reqToken=token; S.requestedId=modelId; targetId=modelId;
    FAB.terminalDiag.lastRequest=token;
    S.loadState="LOADING"; S.stage="REQUESTING";
    on("loading",{artifact:modelId,token:token,url:modelURL(modelId)});
    on("status",status("REQUESTING"));
    var resolver=null;
    var promise=new Promise(function(res){ resolver=res; });
    var settled=false;
    function finish(result){
      if(settled) return;
      settled=true;
      clearTimeout(timer);
      delete S.pending[token];
      resolver(result||{ok:false,artifactId:modelId,token:token,reason:"aborted"});
    }
    S.pending[token]=finish;
    function fail(reason,message){
      if(stale(token,modelId,swToken,expectSwitch)){
        finish({ok:false,artifactId:modelId,token:token,reason:"stale"}); return;
      }
      S.stage="IDLE"; S.loadState="ERROR";
      if(modelId!==activeId) S.retryId=modelId;
      renderFailure({artifact:modelId,displayed:activeId,reason:reason,message:message});
      finish({ok:false,artifactId:modelId,token:token,reason:reason});
    }
    var timer=setTimeout(function(){
      if(settled) return;
      if(stale(token,modelId,swToken,expectSwitch)){
        finish({ok:false,artifactId:modelId,token:token,reason:"stale"}); return;
      }
      /* Invalidate late HTTP callbacks: the request now has a definite result. */
      S.reqToken++;
      diagError("model-timeout",modelId);
      fail("timeout","GLB 请求超过 12 秒，未收到有效结果。");
    },12000);

    loader.load(modelURL(modelId),function(gltf){
      if(stale(token,modelId,swToken,expectSwitch)){
        disposeTree(gltf.scene);
        finish({ok:false,artifactId:modelId,token:token,reason:"stale"}); return;
      }
      S.stage="PARSING";
      try{
        var prepared=prepare(gltf.scene,modelId);
        if(stale(token,modelId,swToken,expectSwitch)){
          disposeTree(prepared.wrapper);
          finish({ok:false,artifactId:modelId,token:token,reason:"stale"}); return;
        }
        S.stage="PREPARING";
        replaceModel(prepared,modelId);
        S.stage="FIRST_FRAME"; S.loadState="FIRST_FRAME";
        S.firstFrame={token:token,artifactId:modelId,swToken:swToken,
          expectSwitch:expectSwitch,finish:finish,since:performance.now()};
        if(!tick.raf) tick.raf=requestAnimationFrame(tick);
      }catch(err){
        diagError("model-commit",err);
        disposeTree(gltf.scene);
        fail(err&&/bounding|mesh/i.test(String(err&&err.message))?"empty":"commit",String(err&&err.message||err));
      }
    },undefined,function(err){
      if(stale(token,modelId,swToken,expectSwitch)){
        finish({ok:false,artifactId:modelId,token:token,reason:"stale"}); return;
      }
      diagError("model-load",err);
      fail("load-failed",String(err&&err.message||err&&err.type||err||"network error"));
    });
    return promise;
  }

  /* ------------------------------------------------ camera / model transforms */
  function setCam(v){
    var p=v.p||v.slice(0,3), t=v.t||v.slice(3,6);
    camGoal.px=p[0]; camGoal.py=p[1]; camGoal.pz=p[2];
    camGoal.tx=t[0]; camGoal.ty=t[1]; camGoal.tz=t[2];
  }
  function meshesOfPart(i){ return S.partMeshes.filter(function(m){ return m.userData.v8.part===i; }); }
  function partBox(i){
    var b=new THREE.Box3();
    meshesOfPart(i).forEach(function(m){ b.expandByObject(m); });
    return b;
  }
  function partCenter(i){ var b=partBox(i); return b.isEmpty()?new THREE.Vector3():b.getCenter(new THREE.Vector3()); }
  function partRadius(i){
    var b=partBox(i); if(b.isEmpty()) return .6;
    var s=b.getSize(new THREE.Vector3()); return Math.max(s.x,s.y,s.z)*.5;
  }
  function applyState(immediate){
    if(!S.ready) return;
    var focus=S.current;
    var full=!!S.manualExplode;
    S.exploded=full||focus>0;
    S.partMeshes.forEach(function(mesh){
      var p=mesh.userData.v8.part;
      var targetGhost=(focus>0 && !full && p!==focus)?1:0;
      mesh.userData.v8.ghostTarget=targetGhost;
      if(immediate||rm()){ mesh.userData.v8.ghost=targetGhost; paintGhost(mesh,targetGhost); }
    });
    S.partMeshes.forEach(function(mesh){
      var i=mesh.userData.v8.part, d=archive.parts[i]||{};
      var v=d.explode||[0,0,0], dist=d.dist||1;
      var factor=full?1:(focus>0?(i===focus?1:.12):0);
      mesh.userData.v8.offGoal.set(v[0]*dist,v[1]*dist,v[2]*dist).multiplyScalar(factor);
      if(immediate||rm()) mesh.position.copy(mesh.userData.v8.home).add(mesh.userData.v8.offGoal);
    });
    var fr=FRAMING[activeId]||{};
    /* Pull back smoothly when a full layer explode widens the silhouette. */
    var r=S.radius/6.4*(full?1.24:1);
    if(S.vantage>=0){
      var key=["iso","front","top","detail"][S.vantage]||"iso";
      var preset=(key==="iso"&&fr.iso?fr.iso:VANTAGES[key]).slice();
      camGoal.px=preset[0]*r; camGoal.py=preset[1]*r+(S.vantage===0?.2:0); camGoal.pz=preset[2]*r;
      camGoal.tx=preset[3]; camGoal.ty=preset[4]; camGoal.tz=preset[5];
    }else if(focus>0 && !full){
      var d2=archive.parts[focus];
      var c=partCenter(focus);
      var vv=d2.explode||[0,0,0], dist2=d2.dist||1;
      var off=new THREE.Vector3(vv[0]*dist2,vv[1]*dist2,vv[2]*dist2);
      if(objectRoot) off.multiplyScalar(objectRoot.scale.x);
      off.applyQuaternion(pivot.getWorldQuaternion(new THREE.Quaternion()));
      var target=c.clone().add(off);
      var dir=off.clone(); if(dir.lengthSq()<.05) dir.set(0,0,1); dir.normalize();
      var distCam=clamp(partRadius(focus)*4+1.2,2.9,6.4)*clamp(S.radius/6.4,.72,1.18);
      camGoal.tx=target.x; camGoal.ty=target.y; camGoal.tz=target.z;
      camGoal.px=target.x+dir.x*distCam+0.4;
      camGoal.py=target.y+dir.y*distCam+0.7;
      camGoal.pz=target.z+dir.z*distCam;
    }else{
      var whole=(fr.whole||VANTAGES.whole).slice();
      camGoal.px=whole[0]*r; camGoal.py=whole[1]*r; camGoal.pz=whole[2]*r;
      camGoal.tx=whole[3]; camGoal.ty=whole[4]; camGoal.tz=whole[5];
    }
    if(immediate||rm()){
      camNow.px=camGoal.px; camNow.py=camGoal.py; camNow.pz=camGoal.pz;
      camNow.tx=camGoal.tx; camNow.ty=camGoal.ty; camNow.tz=camGoal.tz;
    }
    updateTagTargets(full,focus);
    on("state",snapshot());
  }
  function paintGhost(mesh,f){
    var ms=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    ms.forEach(function(mm){
      var b=mm.userData.base; if(!b) return;
      mm.color.copy(b.color).lerp(GHOST,f);
      if("metalness" in mm) mm.metalness=lerp(b.metalness,.05,f);
      if("roughness" in mm) mm.roughness=lerp(b.roughness,.94,f);
      mm.opacity=lerp(b.opacity,.14,f);
      mm.depthWrite=f<.5;
    });
  }
  function updateTagTargets(full,focus){
    var selected=full?0:(focus||0);
    S.tags.forEach(function(tag,i){
      var visible=selected===0||(selected===i+1);
      tag.dataset.v8Visible=visible?"1":"0";
      if(!visible) tag.style.opacity="0";
      var ln=S.lines[i]; if(ln) ln.setAttribute("opacity",visible?"0.9":"0");
    });
  }
  function rm(){ return !!S.motionReduce; }

  /* ------------------------------------------------ natural gestures */
  function onDown(e){
    if(e.button!==undefined && e.button!==0) return;
    S.dragging=true; S.lastX=e.clientX; S.lastY=e.clientY; S.velX=S.velY=0;
    S.lastInput=performance.now(); mount.classList.add("v8-dragging");
  }
  function onMove(e){
    if(S.dragging){
      var dx=e.clientX-S.lastX, dy=e.clientY-S.lastY;
      S.rotGoalY+=dx*.008; S.rotGoalX=clamp(S.rotGoalX+dy*.006,-.9,.9);
      S.velX=dx*.008; S.velY=dy*.006;
      S.lastX=e.clientX; S.lastY=e.clientY; S.lastInput=performance.now();
      on("interact","rotated");
    }else if(S.ready){ hover(e); }
  }
  function onUp(){ S.dragging=false; mount.classList.remove("v8-dragging"); }
  function onWheel(e){
    e.preventDefault();
    var before=S.give;
    S.radiusGoal=clamp(S.radiusGoal+e.deltaY*.0055,3.1,9.2);
    S.radius=S.radiusGoal; applyState(false);
    var give=clamp((6.4-S.radius)/(6.4-3.1),0,1)*.45;
    S.give=give; on("retract",give);
    var should=give>=.42;
    if(should!==S.autoFold && ((before<.42&&should)||(before>=.42&&!should))){
      S.autoFold=should; on("fold",isFolded(),"zoom");
    }
    S.lastInput=performance.now();
    on("interact","viewed");
  }
  function onDbl(){ api.home(); }
  var ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
  function hover(e){
    var r=renderer.domElement.getBoundingClientRect();
    ndc.x=((e.clientX-r.left)/r.width)*2-1; ndc.y=-((e.clientY-r.top)/r.height)*2+1;
    ray.setFromCamera(ndc,camera);
    var hits=ray.intersectObjects(S.partMeshes,false);
    var p=hits.length?hits[0].object.userData.v8.part:-1;
    if(p!==S.hoverPart){ S.hoverPart=p; on("hover",p,p>0?archive.parts[p]:null); }
  }
  function onClick(e){
    if(S.dragging) return;
    hover(e);
    if(S.hoverPart>0){ api.cursor(S.hoverPart); on("partclick",S.hoverPart,archive.parts[S.hoverPart]); }
  }
  mount.addEventListener("pointerdown",onDown);
  window.addEventListener("pointermove",onMove,true);
  window.addEventListener("pointerup",onUp);
  mount.addEventListener("wheel",onWheel,{passive:false});
  mount.addEventListener("dblclick",onDbl);
  mount.addEventListener("click",onClick);

  function resize(){
    var w=mount.clientWidth||640,h=mount.clientHeight||520;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    svg.setAttribute("viewBox","0 0 "+w+" "+h);
    svg.setAttribute("width",w); svg.setAttribute("height",h);
  }
  resize();
  /* The mount can still be laid out after the first synchronous resize. */
  requestAnimationFrame(resize);
  var ro=null;
  if(typeof ResizeObserver!=="undefined"){ ro=new ResizeObserver(resize); ro.observe(mount); }
  else window.addEventListener("resize",resize);

  /* ------------------------------------------------ frame loop / first frame gate */
  function isFolded(){ return S.manualFold||S.autoFold; }
  var tmp=new THREE.Vector3();
  function tick(now){
    if(!S.alive || S.disposing) { tick.raf=0; return; }
    var dt=Math.min(50,now-(tick.last||now)); tick.last=now;
    var k=rm()?1:(1-Math.pow(.0025,dt/1000));
    var L=LIGHTS[S.theme]||LIGHTS.studio;
    var lt=rm()?1:(1-Math.pow(.06,dt/1000));
    lightNow.ambient=lerp(lightNow.ambient,L.ambient,lt);
    lightNow.key=lerp(lightNow.key,L.key,lt);
    lightNow.rim=lerp(lightNow.rim,L.rim,lt);
    lightNow.warm=lerp(lightNow.warm,L.warm,lt);
    lightNow.fill=lerp(lightNow.fill,L.fill,lt);
    lightNow.exposure=lerp(lightNow.exposure,L.exposure,lt);
    lightNow.bg.lerp(L.bg,lt); lightNow.shadow=lerp(lightNow.shadow,L.shadow,lt);
    lightNow.hemi.lerp(L.hemi,lt); lightNow.keyColor.lerp(L.keyColor,lt);
    ambient.intensity=lightNow.ambient; ambient.color.copy(lightNow.hemi);
    key.intensity=lightNow.key; key.color.copy(lightNow.keyColor);
    rim.intensity=lightNow.rim; warm.intensity=lightNow.warm; fill.intensity=lightNow.fill;
    scene.background.copy(lightNow.bg); scene.fog.color.copy(lightNow.bg);
    shadowMat.opacity=lightNow.shadow;
    renderer.toneMappingExposure=lightNow.exposure;
    if(Math.abs(lightNow.env-L.env)>.002){
      lightNow.env=lerp(lightNow.env,L.env,lt);
      S.partMeshes.forEach(function(m){
        var ms=Array.isArray(m.material)?m.material:[m.material];
        ms.forEach(function(mm){ if("envMapIntensity" in mm) mm.envMapIntensity=lightNow.env; });
      });
    }
    if(!S.dragging && now-S.lastInput>2800) S.rotGoalY+=dt*(S.auto?.00055:.000075);
    S.rotX=lerp(S.rotX,S.rotGoalX,k*.5); S.rotY=lerp(S.rotY,S.rotGoalY,k*.5);
    pivot.rotation.x=S.rotX; pivot.rotation.y=S.rotY+(S.flipped?Math.PI:0);
    pivot.position.y=rm()?0:Math.sin(now*.0009)*.035;
    camNow.px=lerp(camNow.px,camGoal.px,k*.62); camNow.py=lerp(camNow.py,camGoal.py,k*.62);
    camNow.pz=lerp(camNow.pz,camGoal.pz,k*.62);
    camNow.tx=lerp(camNow.tx,camGoal.tx,k*.62); camNow.ty=lerp(camNow.ty,camGoal.ty,k*.62);
    camNow.tz=lerp(camNow.tz,camGoal.tz,k*.62);
    camera.position.set(camNow.px,camNow.py,camNow.pz);
    camera.lookAt(camNow.tx,camNow.ty,camNow.tz);
    var shift=(isFolded()?.20:0)+stageShift;
    stage.position.x=lerp(stage.position.x,shift,k*.4);
    if(objectRoot && objectRoot.userData.baseScale){
      var targetScale=objectRoot.userData.baseScale;
      var s=lerp(objectRoot.scale.x,targetScale,rm()?1:1-Math.pow(.0008,dt/1000));
      objectRoot.scale.setScalar(Math.max(.0001,s));
    }
    if(S.ready){
      S.partMeshes.forEach(function(mesh){
        var goal=mesh.userData.v8.ghostTarget||0, cur=mesh.userData.v8.ghost;
        if(Math.abs(cur-goal)>.004){ mesh.userData.v8.ghost=lerp(cur,goal,k*.45); paintGhost(mesh,mesh.userData.v8.ghost); }
      });
      S.partMeshes.forEach(function(mesh){
        var goal=mesh.userData.v8.offGoal, home=mesh.userData.v8.home;
        if(!goal||!home) return;
        mesh.position.x=lerp(mesh.position.x,home.x+goal.x,k*.42);
        mesh.position.y=lerp(mesh.position.y,home.y+goal.y,k*.42);
        mesh.position.z=lerp(mesh.position.z,home.z+goal.z,k*.42);
      });
      updateLeaders();
    }
    try{
      renderer.render(scene,camera);
      FAB.terminalDiag.frames++;
    }catch(err){
      diagError("render",err);
      S.stage="IDLE"; S.loadState="ERROR";
      if(tick.raf) cancelAnimationFrame(tick.raf); tick.raf=0;
      renderFailure({artifact:activeId,displayed:activeId,reason:"first-frame",message:String(err&&err.message||err)});
      if(S.firstFrame){ var ff0=S.firstFrame; S.firstFrame=null; ff0.finish({ok:false,artifactId:ff0.artifactId,token:ff0.token,reason:"first-frame"}); }
      return;
    }
    /* READY is only granted after a real render containing real meshes. */
    if(S.firstFrame){
      var ff=S.firstFrame;
      var canvasOk=renderer.domElement.width>8&&renderer.domElement.height>8;
      var drew=renderer.info.render.calls>0&&renderer.info.render.triangles>0;
      if(stale(ff.token,ff.artifactId,ff.swToken,ff.expectSwitch)){
        S.firstFrame=null;
        ff.finish({ok:false,artifactId:ff.artifactId,token:ff.token,reason:"stale"});
      }else if(S.ready&&S.partMeshes.length>0&&canvasOk&&drew){
        S.firstFrame=null; S.stage="READY"; S.loadState="READY"; S.contextState="READY";
        clearFailure();
        S.switching=false; S.retryId=null;
        on("status",status("READY"));
        on("artifact",activeId,archive,true);
        ff.finish({ok:true,artifactId:ff.artifactId,token:ff.token,stage:"READY"});
      }else if(now-ff.since>3000){
        S.firstFrame=null; S.stage="IDLE"; S.loadState="ERROR";
        renderFailure({artifact:ff.artifactId,displayed:activeId,reason:"first-frame",
          message:"模型已解析，但首次实际渲染未完成（canvas="+renderer.domElement.width+"×"+renderer.domElement.height+"）。"});
        ff.finish({ok:false,artifactId:ff.artifactId,token:ff.token,reason:"first-frame"});
      }
    }
    tick.raf=requestAnimationFrame(tick);
  }
  function updateLeaders(){
    var w=mount.clientWidth,h=mount.clientHeight;
    S.tags.forEach(function(tag,i){
      if(tag.dataset.v8Visible!=="1") return;
      var c=partCenter(i+1);
      stage.localToWorld(c);
      tmp.copy(c).project(camera);
      var x=(tmp.x*.5+.5)*w, y=(-tmp.y*.5+.5)*h;
      if(tmp.z>1){ tag.style.opacity="0"; S.lines[i].setAttribute("opacity","0"); return; }
      var tx=clamp(x+86,8,w-150), ty=clamp(y-46,8,h-34);
      tag.style.left=tx+"px"; tag.style.top=ty+"px"; tag.style.opacity="1";
      var ln=S.lines[i];
      ln.setAttribute("x1",tx); ln.setAttribute("y1",ty+9);
      ln.setAttribute("x2",x); ln.setAttribute("y2",y);
      ln.setAttribute("opacity",".9");
    });
  }
  if(DEBUG) S.diagTimer=setInterval(function(){
    var d=mount.querySelector(".v10-diag");
    if(!d){ d=document.createElement("div"); d.className="v10-diag"; mount.appendChild(d); }
    var box=new THREE.Box3().setFromObject(objectRoot||pivot);
    var sz=box.getSize(new THREE.Vector3());
    d.innerHTML='<b>FAB / TERMINAL DIAGNOSTICS</b>'+
      'state='+S.stage+' · load='+S.loadState+' · ctx='+S.contextState+' · req=#'+S.reqToken+'<br>'+
      'displayed='+activeId+' · requested='+targetId+' · switch='+S.switchToken+'<br>'+
      'meshes='+S.partMeshes.length+' · bbox='+sz.toArray().map(function(v){return v.toFixed(2);}).join('/')+'<br>'+
      'canvas='+renderer.domElement.width+'×'+renderer.domElement.height+' · frames='+FAB.terminalDiag.frames+'<br>'+
      'lastError='+esc((FAB.terminalDiag.lastError&&FAB.terminalDiag.lastError.stage)||'none');
  },900);

  function snapshot(){
    return {id:activeId,displayedId:activeId,requestedId:targetId,
      cursor:S.cursor,current:S.current,vantage:S.vantage,exploded:S.exploded,
      manualExplode:S.manualExplode,theme:S.theme,loadState:S.loadState,stage:S.stage,
      contextState:S.contextState,token:S.reqToken,meshes:S.partMeshes.length,
      frames:FAB.terminalDiag.frames,canvas:{w:renderer.domElement.width,h:renderer.domElement.height},
      flipped:S.flipped,radius:S.radius,folded:isFolded(),give:S.give,auto:S.auto,
      rotX:S.rotX,rotY:S.rotY,
      offsets:S.partMeshes.slice(0,10).map(function(m){return [m.position.x,m.position.y,m.position.z].map(function(v){return +v.toFixed(3);});}),
      camera:{x:+camera.position.x.toFixed(3),y:+camera.position.y.toFixed(3),z:+camera.position.z.toFixed(3)},
      target:{x:+camNow.tx.toFixed(3),y:+camNow.ty.toFixed(3),z:+camNow.tz.toFixed(3)},
      ready:S.ready,failed:S.failed,part:archive.parts[S.current]};
  }

  api={
    cursor:function(i){ S.cursor=clamp(i|0,0,archive.parts.length-1); on("cursor",S.cursor,archive.parts[S.cursor]); applyState(false); },
    /* Selecting a part in the index must highlight the REAL mesh without
       silently treating it as a completed archive read. */
    focus:function(i){
      var idx=clamp(i|0,0,archive.parts.length-1);
      S.cursor=idx; S.current=idx; S.manualExplode=false; S.vantage=-1;
      applyState(false); on("cursor",idx,archive.parts[idx]); on("vantage",-1);
      return idx;
    },
    step:function(d){ api.cursor(S.cursor+d); },
    read:function(i){
      var idx=(i==null?S.cursor:i)|0;
      idx=clamp(idx,0,archive.parts.length-1);
      S.cursor=idx; S.current=idx;
      S.manualExplode=false; S.vantage=-1;
      applyState(false);
      on("read",idx,archive.parts[idx]);
      on("vantage",-1);
      return archive.parts[idx];
    },
    vantage:function(i){
      if(i==null) i=S.vantage<0?0:S.vantage+1;
      S.vantage=((i%4)+4)%4;
      if(S.vantage===3 && !S.detailFold){ S.detailFold=true; S.autoFold=true; on("fold",isFolded(),"detail"); }
      else if(S.vantage!==3 && S.detailFold){ S.detailFold=false; S.autoFold=false; on("fold",isFolded(),"detail"); }
      applyState(false); on("vantage",S.vantage); return S.vantage;
    },
    explode:function(onoff){
      var next=(onoff==null?!S.manualExplode:!!onoff);
      if(next!==S.manualExplode){
        if(next){ S.savedVantage=S.vantage; S.vantage=0; }
        else S.vantage=S.savedVantage>=0?S.savedVantage:-1;
      }
      S.manualExplode=next; S.exploded=S.manualExplode||S.current>0;
      applyState(false); on("explode",S.manualExplode); on("vantage",S.vantage);
      return S.manualExplode;
    },
    collapse:function(){
      S.current=0; S.cursor=0; S.manualExplode=false; S.vantage=0; S.savedVantage=-1;
      applyState(false); on("vantage",0); on("read",0,archive.parts[0]); return true;
    },
    flip:function(){ S.flipped=!S.flipped; S.lastInput=performance.now(); on("flip",S.flipped); return S.flipped; },
    home:function(){
      S.vantage=0; S.radius=S.radiusGoal=6.4; S.give=0; S.autoFold=false; S.detailFold=false;
      S.rotGoalX=-.06; S.rotGoalY=.42; S.lastInput=performance.now();
      applyState(false); on("retract",0); on("fold",isFolded(),"home"); on("vantage",0); on("home");
      return true;
    },
    reset:function(){
      S.current=0; S.cursor=0; S.manualExplode=false; S.savedVantage=-1;
      S.flipped=false; S.vantage=0;
      S.radius=S.radiusGoal=6.4; S.give=0; S.autoFold=false; S.manualFold=false; S.detailFold=false;
      S.rotGoalX=-.06; S.rotGoalY=.42; S.lastInput=performance.now();
      applyState(false); on("retract",0); on("fold",false,"reset"); on("vantage",0); on("reset");
    },
    reinit:function(){ api.reset(); S.auto=false; on("auto",false); },
    auto:function(onoff){ S.auto=(onoff==null?!S.auto:!!onoff); on("auto",S.auto); return S.auto; },
    fold:function(v){ if(v==null) v=!isFolded(); S.manualFold=!!v; on("fold",isFolded(),"manual"); return isFolded(); },
    lighting:function(name){ S.theme=(name==="studio"?"studio":"darkroom"); on("lighting",S.theme); return S.theme; },
    motion:function(v){ S.motionReduce=(v==null?!S.motionReduce:!!v); return S.motionReduce; },
    /* Latest user choice wins. The old model stays visibly mounted until the
       new GLB has been parsed, committed and actually rendered. */
    switchArtifact:function(nextId){
      if(!DATA.archive[nextId] || nextId===targetId)
        return Promise.resolve({ok:false,artifactId:nextId,token:S.reqToken,reason:"duplicate"});
      targetId=nextId; S.requestedId=nextId; S.retryId=null;
      var st=++S.switchToken;
      S.switching=true; S.loadState="LOADING"; S.stage="REQUESTING";
      clearFailure();
      return requestModel(nextId,{expectSwitch:true,switchToken:st}).then(function(res){
        if(!res.ok && res.reason!=="stale" && st===S.switchToken){
          targetId=activeId; S.requestedId=activeId; S.switching=false;
          S.retryId=nextId;
          on("rejected",{artifact:nextId,displayed:activeId,reason:res.reason});
        }
        return res;
      });
    },
    /* Retry / restore / reinit all go through the same request path. */
    reload:function(){
      if(!S.alive || S.disposing) return Promise.resolve({ok:false,artifactId:activeId,token:S.reqToken,reason:"disposed"});
      /* A failed artifact switch must be retried against the artifact the
         user asked for, not against the old model that stayed on screen. */
      var retry=S.retryId && DATA.archive[S.retryId] ? S.retryId : activeId;
      S.retryId=null; targetId=retry; S.requestedId=retry;
      clearFailure();
      return requestModel(retry,{});
    },
    reinitialize:function(){
      if(typeof opts.onRecover==="function") return Promise.resolve(opts.onRecover({artifact:activeId,full:true}));
      return Promise.resolve({ok:false,artifactId:activeId,token:S.reqToken,reason:"no-recovery-handler"});
    },
    snapshot:snapshot,
    partCount:function(){ return archive.parts.length; },
    parts:function(){ return archive.parts; },
    dispose:function(){
      if(!S.alive || S.disposing) return;
      S.disposing=true; S.alive=false;
      S.switchToken++;
      clearTimeout(S.restoreTimer); clearInterval(S.diagTimer);
      Object.keys(S.pending).forEach(function(k){ S.pending[k]({ok:false,artifactId:activeId,token:Number(k),reason:"disposed"}); });
      S.pending=Object.create(null);
      if(tick.raf) cancelAnimationFrame(tick.raf); tick.raf=0;
      clearFailure();
      mount.removeEventListener("pointerdown",onDown);
      window.removeEventListener("pointermove",onMove,true);
      window.removeEventListener("pointerup",onUp);
      mount.removeEventListener("wheel",onWheel);
      mount.removeEventListener("dblclick",onDbl);
      mount.removeEventListener("click",onClick);
      if(ro) ro.disconnect(); else window.removeEventListener("resize",resize);
      disposeTree(objectRoot||pivot);
      shadowPlane.geometry.dispose(); shadowMat.dispose(); shadowTex.dispose();
      envRT.dispose(); scene.environment=null;
      if(renderer.forceContextLoss) renderer.forceContextLoss();
      renderer.dispose();
      FAB.terminalDiag.renderers=Math.max(0,FAB.terminalDiag.renderers-1);
      FAB.terminalDiag.instances=Math.max(0,FAB.terminalDiag.instances-1);
      if(renderer.domElement.parentNode===mount) mount.removeChild(renderer.domElement);
      if(overlay.parentNode===mount) mount.removeChild(overlay);
    }
  };
  tick.raf=requestAnimationFrame(tick);
  requestModel(activeId,{});
  return api;
}

FAB.createTerminal=createTerminal;
