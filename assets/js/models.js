/* ============================================================
   FAB / GLB ARTIFACT MODEL PIPELINE
   Three.js r160 + GLTFLoader + RoomEnvironment (PBR / HDRI-style).
   One model is loaded per artifact, only when that route is open.
   The previous procedural objects remain as a visible fallback while
   loading and if the GLB cannot be read.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three-addons/GLTFLoader.js';
import { RoomEnvironment } from '../vendor/three-addons/RoomEnvironment.js';

window.FAB = window.FAB || {};

/* V11.3 — module-relative asset root: stable under hash routes and previews. */
var MODEL_ROOT = (function(){
  try { return new URL('../models/', import.meta.url).href; }
  catch(e) { return new URL('assets/models/', document.baseURI).href; }
})();
var TARGET_SIZE = 3.2;

function note(container, text){
  var el = container.parentNode && container.parentNode.querySelector(".model-note");
  if(el) el.textContent = text;
}

function disposeTree(root){
  if(!root) return;
  var geometries = new Set(), materials = new Set(), textures = new Set();
  root.traverse(function(o){
    if(o.geometry) geometries.add(o.geometry);
    var ms = o.material ? (Array.isArray(o.material)?o.material:[o.material]) : [];
    ms.forEach(function(m){
      materials.add(m);
      Object.keys(m).forEach(function(k){
        var v = m[k];
        if(v && v.isTexture) textures.add(v);
      });
    });
  });
  textures.forEach(function(t){ t.dispose(); });
  materials.forEach(function(m){ m.dispose(); });
  geometries.forEach(function(g){ g.dispose(); });
}

/* ---- previous procedural objects, retained as loading/error fallback ---- */
function buildFallback(id, group){
  var body = new THREE.MeshStandardMaterial({color:0x121c22,metalness:.58,roughness:.44});
  var screen = new THREE.MeshStandardMaterial({color:0x0b141a,metalness:.34,roughness:.24});
  var paper = new THREE.MeshStandardMaterial({color:0xd8d6cc,metalness:.04,roughness:.88});
  var accent = new THREE.MeshStandardMaterial({color:0x9fc8c1,metalness:.32,roughness:.36});
  function add(geo,mat,x,y,z,rx,ry,rz){
    var m = new THREE.Mesh(geo,mat);
    m.position.set(x||0,y||0,z||0);
    if(rx||ry||rz) m.rotation.set(rx||0,ry||0,rz||0);
    group.add(m); return m;
  }
  if(id==="phone"){
    add(new THREE.BoxGeometry(1.62,3.05,.16),body,0,0,0);
    add(new THREE.PlaneGeometry(1.44,2.76),screen,0,0,.086);
    add(new THREE.CircleGeometry(.055,20),accent,0,1.36,.094);
    add(new THREE.PlaneGeometry(.52,.035),accent,0,-1.28,.094);
  }else if(id==="earbuds"){
    add(new THREE.TorusGeometry(1.18,.11,12,64,Math.PI),body,0,.18,0);
    add(new THREE.CylinderGeometry(.44,.44,.34,36),body,-1.18,-.22,0,0,0,Math.PI/2);
    add(new THREE.CylinderGeometry(.44,.44,.34,36),body,1.18,-.22,0,0,0,Math.PI/2);
    add(new THREE.TorusGeometry(.31,.035,8,32),accent,-1.18,-.22,.18,0,Math.PI/2,0);
    add(new THREE.TorusGeometry(.31,.035,8,32),accent,1.18,-.22,.18,0,Math.PI/2,0);
  }else if(id==="takeout"){
    add(new THREE.BoxGeometry(2.16,1.5,1.6),body,0,-.18,0);
    add(new THREE.BoxGeometry(2.34,.14,1.78),paper,0,.65,0);
    add(new THREE.PlaneGeometry(1.1,.52),paper,0,-.15,.81);
    add(new THREE.CylinderGeometry(.028,.028,2.3,10),paper,.62,.62,-.1,0,0,.22);
  }else if(id==="photo"){
    add(new THREE.BoxGeometry(2.5,1.95,.09),paper,0,0,0);
    add(new THREE.PlaneGeometry(2.22,1.64),screen,0,0,.056);
    add(new THREE.CircleGeometry(.28,28),accent,.62,.38,.062);
  }else{
    add(new THREE.BoxGeometry(2.5,1.7,.09),paper,0,0,0);
    var flap=new THREE.Shape();
    flap.moveTo(-1.25,.85); flap.lineTo(0,-.1); flap.lineTo(1.25,.85); flap.lineTo(-1.25,.85);
    add(new THREE.ShapeGeometry(flap),paper,0,0,.055);
    add(new THREE.CylinderGeometry(.2,.2,.035,32),accent,0,-.12,.09,Math.PI/2,0,0);
  }
}

function makeContactShadow(){
  var canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  var ctx = canvas.getContext("2d");
  if(!ctx) return null;
  var grad = ctx.createRadialGradient(128,128,10,128,128,124);
  grad.addColorStop(0,"rgba(0,0,0,.52)");
  grad.addColorStop(.55,"rgba(0,0,0,.2)");
  grad.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle = grad; ctx.fillRect(0,0,256,256);
  return new THREE.CanvasTexture(canvas);
}

FAB.createModel = function(id, container){
  if(typeof THREE==="undefined") return null;
  var renderer;
  try{
    renderer = new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
  }catch(e){ return null; }

  renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "model-canvas";
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(38,1,.1,100);
  camera.position.set(0,0,6.4);

  // HDR-like studio environment generated locally — no external HDR file needed.
  var pmrem = new THREE.PMREMGenerator(renderer);
  var room = new RoomEnvironment();
  var envTarget = pmrem.fromScene(room,.04);
  scene.environment = envTarget.texture;
  room.dispose && room.dispose();
  pmrem.dispose();

  var rimColor = (id==="letter"||id==="photo") ? 0xB28F63 : (id==="takeout" ? 0x7E947C : 0x9FC8C1);
  var key = new THREE.DirectionalLight(0xF2F6F1,2.1);
  key.position.set(3.5,5,5); key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.near = .5; key.shadow.camera.far = 18;
  key.shadow.camera.left = -4; key.shadow.camera.right = 4;
  key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
  key.shadow.bias = -.0006;
  scene.add(key);
  var rim = new THREE.PointLight(rimColor,2.4,16); rim.position.set(-3.6,1.6,3.2); scene.add(rim);
  var fill = new THREE.PointLight(0x8FB0AE,1.25,16); fill.position.set(2.8,-2.4,-3.2); scene.add(fill);

  // A transparent shadow catcher gives the object a soft cast shadow without a visible wall.
  var backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(9,9),
    new THREE.ShadowMaterial({opacity:.26})
  );
  backdrop.position.z = -1.65;
  backdrop.receiveShadow = true;
  scene.add(backdrop);

  var shadowTex = makeContactShadow();
  var contact = null;
  if(shadowTex){
    contact = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6,3.6),
      new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.62})
    );
    contact.position.set(0,-1.72,-.86);
    scene.add(contact);
  }

  var pivot = new THREE.Group(); scene.add(pivot);
  var placeholder = new THREE.Group(); pivot.add(placeholder);
  buildFallback(id,placeholder);
  note(container,"THREE.JS / LOADING GLB 3D MODEL…");

  var alive = true, loadedRoot = null, raf = 0;
  var targetX = -.08, targetY = .42, dragging = false, lastX = 0, lastY = 0;

  function clearPlaceholder(){
    if(placeholder.parent){ pivot.remove(placeholder); }
    disposeTree(placeholder);
  }

  var loader = new GLTFLoader();
  loader.load(MODEL_ROOT+id+".glb",function(gltf){
    if(!alive){ disposeTree(gltf.scene); return; }
    var root = gltf.scene;
    var bounds = new THREE.Box3().setFromObject(root);
    var size = bounds.getSize(new THREE.Vector3());
    var center = bounds.getCenter(new THREE.Vector3());
    var scale = TARGET_SIZE / Math.max(size.x,size.y,size.z,.001);
    root.position.sub(center);
    root.traverse(function(o){
      if(o.isMesh){
        o.castShadow = true; o.receiveShadow = true;
        if(o.material){
          var ms = Array.isArray(o.material)?o.material:[o.material];
          ms.forEach(function(m){ if("envMapIntensity" in m) m.envMapIntensity = 1.15; });
        }
      }
    });
    var wrapper = new THREE.Group();
    wrapper.scale.setScalar(scale);
    wrapper.add(root);
    pivot.add(wrapper);
    loadedRoot = wrapper;
    clearPlaceholder();
    note(container,"GLB / PBR MATERIALS · HDR ENV · "+countMeshes(wrapper)+" PARTS");
  },undefined,function(){
    if(!alive) return;
    note(container,"GLB UNAVAILABLE / PROCEDURAL FALLBACK");
  });

  function countMeshes(root){
    var n=0; root.traverse(function(o){ if(o.isMesh) n++; }); return n;
  }

  function onDown(e){ dragging = true; lastX = e.clientX; lastY = e.clientY; container.classList.add("dragging"); }
  function onMove(e){
    if(!dragging) return;
    targetY += (e.clientX-lastX)*.009;
    targetX += (e.clientY-lastY)*.007;
    targetX = Math.max(-.78,Math.min(.78,targetX));
    lastX = e.clientX; lastY = e.clientY;
  }
  function onUp(){ dragging = false; container.classList.remove("dragging"); }
  function onWheel(e){
    e.preventDefault();
    camera.position.z = Math.max(3.4,Math.min(9.5,camera.position.z+e.deltaY*.004));
  }
  container.addEventListener("pointerdown",onDown);
  window.addEventListener("pointermove",onMove);
  window.addEventListener("pointerup",onUp);
  container.addEventListener("wheel",onWheel,{passive:false});

  function resize(){
    var w = container.clientWidth||600, h = container.clientHeight||500;
    renderer.setSize(w,h,false);
    camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  resize();
  var ro = null;
  if(typeof ResizeObserver!=="undefined"){ ro = new ResizeObserver(resize); ro.observe(container); }
  else window.addEventListener("resize",resize);

  function animate(t){
    if(!alive) return;
    if(!dragging) targetY += .0016;
    pivot.rotation.x += (targetX-pivot.rotation.x)*.1;
    pivot.rotation.y += (targetY-pivot.rotation.y)*.1;
    pivot.position.y = Math.sin(t*.0011)*.075;
    pivot.rotation.z = Math.sin(t*.0007)*.014;
    renderer.render(scene,camera);
    raf = requestAnimationFrame(animate);
  }
  raf = requestAnimationFrame(animate);

  return {
    dispose:function(){
      if(!alive) return;
      alive = false;
      cancelAnimationFrame(raf);
      container.removeEventListener("pointerdown",onDown);
      window.removeEventListener("pointermove",onMove);
      window.removeEventListener("pointerup",onUp);
      container.removeEventListener("wheel",onWheel);
      if(ro) ro.disconnect(); else window.removeEventListener("resize",resize);
      disposeTree(loadedRoot || placeholder);
      if(contact){ contact.geometry.dispose(); contact.material.dispose(); }
      if(backdrop){ backdrop.geometry.dispose(); backdrop.material.dispose(); }
      if(shadowTex) shadowTex.dispose();
      if(envTarget) envTarget.dispose();
      scene.environment = null;
      renderer.dispose();
      if(renderer.domElement.parentNode===container) container.removeChild(renderer.domElement);
    }
  };
};

