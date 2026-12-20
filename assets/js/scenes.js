/* ============================================================
   FAB / TIME-LENS SCENE IMAGES
   Each scene is a self-contained SVG image (data URI) so the lens
   uses a real background image with circular clipping, no network.
   ============================================================ */
(function(){
  "use strict";
  window.FAB = window.FAB || {};

  var C = {cyan:"#65D9E8",ice:"#83B9FF",slate:"#78899E",mist:"#DCE5EF",warm:"#F0E9DD"};
  var S = {
    train:'<path d="M40 70h320v200H40z" fill="none" stroke="'+C.ice+'" stroke-opacity=".45"/>'+
      '<path d="M104 70v200M296 70v200M40 160h320" stroke="'+C.ice+'" stroke-opacity=".25"/>'+
      '<circle cx="72" cy="126" r="13" fill="none" stroke="'+C.slate+'"/><path d="M56 178q16-30 32 0" stroke="'+C.slate+'" fill="none"/>'+
      '<circle cx="328" cy="126" r="13" fill="none" stroke="'+C.slate+'"/><path d="M312 178q16-30 32 0" stroke="'+C.slate+'" fill="none"/>'+
      '<rect x="168" y="176" width="64" height="94" rx="8" fill="#11243a" stroke="'+C.cyan+'"/>'+
      '<path d="M178 190h44M178 204h34M178 218h40M178 232h26" stroke="'+C.cyan+'" stroke-opacity=".65"/>'+
      '<path d="M152 268q48-26 96 0" fill="none" stroke="'+C.ice+'" stroke-opacity=".5"/>',

    desk:'<path d="M30 268h340" stroke="'+C.ice+'" stroke-opacity=".55"/>'+
      '<path d="M74 268V146h150v122" fill="none" stroke="'+C.slate+'"/><path d="M92 168h112M92 188h112M92 208h80" stroke="'+C.slate+'" stroke-opacity=".6"/>'+
      '<rect x="244" y="112" width="74" height="142" rx="9" fill="#0d1c30" stroke="'+C.cyan+'"/>'+
      '<path d="M252 130h58M252 148h44M252 166h54" stroke="'+C.cyan+'" stroke-opacity=".7"/>'+
      '<circle cx="278" cy="238" r="4" fill="'+C.cyan+'"/>',
    bed:'<path d="M34 278h332M34 246h332" stroke="'+C.ice+'" stroke-opacity=".5"/>'+
      '<path d="M70 246v-40h110v40" fill="none" stroke="'+C.slate+'"/><path d="M84 204q22-26 54-10" fill="none" stroke="'+C.slate+'"/>'+
      '<rect x="228" y="216" width="62" height="46" rx="7" fill="#0d1c30" stroke="'+C.cyan+'"/>'+
      '<path d="M238 230h42" stroke="'+C.cyan+'" stroke-opacity=".8"/>'+
      '<path d="M300 90a34 34 0 1 0 38 50 38 38 0 0 1-38-50z" fill="none" stroke="'+C.warm+'" stroke-opacity=".7"/>',

    metro:'<path d="M30 60h340v220H30z" fill="none" stroke="'+C.ice+'" stroke-opacity=".38"/>'+
      '<path d="M30 250h340" stroke="'+C.slate+'" stroke-opacity=".6"/>'+
      '<g fill="none" stroke="'+C.slate+'" stroke-width="1.2"><circle cx="84" cy="150" r="15"/><path d="M58 230q26-62 52 0"/>'+
      '<circle cx="170" cy="146" r="15"/><path d="M144 230q26-62 52 0"/><circle cx="252" cy="150" r="15"/><path d="M226 230q26-62 52 0"/>'+
      '<circle cx="328" cy="146" r="15"/><path d="M302 230q26-62 52 0"/></g>'+
      '<path d="M136 132q34-42 68 0M164 100v34" fill="none" stroke="'+C.cyan+'" stroke-width="1.6"/>'+
      '<circle cx="134" cy="132" r="5" fill="'+C.cyan+'"/><circle cx="204" cy="132" r="5" fill="'+C.cyan+'"/>',
    street:'<path d="M20 278h360M20 258h360" stroke="'+C.ice+'" stroke-opacity=".45"/>'+
      '<g stroke="'+C.slate+'" fill="none" opacity=".7"><path d="M34 258V96h68v162M118 258V130h58v128M292 258V80h74v178"/>'+
      '<path d="M48 118h12M48 140h12M48 162h12M132 150h12M132 174h12M306 104h14M306 130h14"/></g>'+
      '<path d="M188 278v-58M214 278v-58M240 278v-58" stroke="'+C.warm+'" stroke-opacity=".5" stroke-dasharray="6 8"/>'+
      '<circle cx="200" cy="172" r="16" fill="none" stroke="'+C.cyan+'"/><path d="M184 188v60h32v-60" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M166 152q34-40 68 0" fill="none" stroke="'+C.cyan+'"/>',
    alone:'<path d="M40 68h320v188H40z" fill="none" stroke="'+C.ice+'" stroke-opacity=".4"/>'+
      '<path d="M200 68v188M40 162h320" stroke="'+C.ice+'" stroke-opacity=".18"/>'+
      '<path d="M96 248v-46h108v46M110 202v-34a38 38 0 0 1 76 0v34" fill="none" stroke="'+C.slate+'"/>'+
      '<circle cx="148" cy="132" r="7" fill="'+C.cyan+'"/>'+
      '<path d="M226 178h12M244 168v22M262 156v46M280 166v26M298 174v10M316 178h4" stroke="'+C.cyan+'" stroke-width="1.6"/>',

    order:'<rect x="140" y="56" width="120" height="212" rx="12" fill="#0d1c30" stroke="'+C.cyan+'"/>'+
      '<path d="M154 80h92M154 102h72M154 124h86M154 146h54" stroke="'+C.cyan+'" stroke-opacity=".65"/>'+
      '<rect x="154" y="166" width="92" height="34" rx="3" fill="none" stroke="'+C.ice+'"/>'+
      '<path d="M174 182h52" stroke="'+C.warm+'"/>'+
      '<path d="M200 268v34M176 302h48" stroke="'+C.slate+'"/><circle cx="200" cy="246" r="9" fill="none" stroke="'+C.cyan+'"/>',
    delivery:'<path d="M24 268h352" stroke="'+C.ice+'" stroke-opacity=".5"/>'+
      '<path d="M40 244q60-40 120 0t120 0 80 0" fill="none" stroke="'+C.slate+'" stroke-dasharray="5 7"/>'+
      '<circle cx="112" cy="212" r="22" fill="none" stroke="'+C.cyan+'"/><circle cx="284" cy="212" r="22" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M112 212l52-30h68l52 30" fill="none" stroke="'+C.ice+'"/>'+
      '<rect x="176" y="156" width="66" height="52" rx="3" fill="#11243a" stroke="'+C.cyan+'"/>'+
      '<path d="M176 170h66" stroke="'+C.cyan+'" stroke-opacity=".6"/>',
    meal:'<path d="M26 270h348" stroke="'+C.ice+'" stroke-opacity=".5"/>'+
      '<path d="M112 196h176l-18 74H130z" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M104 196h192v-16H104z" fill="none" stroke="'+C.ice+'"/>'+
      '<path d="M156 154q12-24 0-46M200 150q14-28 0-52M244 154q12-24 0-46" fill="none" stroke="'+C.warm+'" stroke-opacity=".6"/>'+
      '<path d="M126 222h148" stroke="'+C.slate+'" stroke-dasharray="4 6"/>',
    discard:'<path d="M28 274h344" stroke="'+C.ice+'" stroke-opacity=".45"/>'+
      '<path d="M148 168h104l-12 106H160z" fill="none" stroke="'+C.slate+'"/>'+
      '<path d="M140 166h120" stroke="'+C.slate+'"/><path d="M176 166v-14h48v14" fill="none" stroke="'+C.slate+'"/>'+
      '<path d="M104 116h72l-10 52h-52z" fill="none" stroke="'+C.cyan+'" opacity=".8"/>'+
      '<path d="M112 132h56" stroke="'+C.cyan+'" stroke-opacity=".6"/>'+
      '<path d="M240 108l40-40M256 108l40-40" stroke="'+C.warm+'" stroke-opacity=".45"/>',

    shoot:'<path d="M72 104h256v152H72z" fill="none" stroke="'+C.ice+'" stroke-opacity=".5"/>'+
      '<path d="M104 132h192v96H104z" fill="none" stroke="'+C.cyan+'"/>'+
      '<circle cx="200" cy="180" r="30" fill="none" stroke="'+C.cyan+'"/><circle cx="200" cy="180" r="10" fill="'+C.cyan+'"/>'+
      '<path d="M120 88h44M236 88h44" stroke="'+C.slate+'"/>'+
      '<path d="M52 256q28-20 56 0M292 256q28-20 56 0" fill="none" stroke="'+C.slate+'"/>',
    cloud:'<path d="M132 132q6-40 48-38 28-36 68-6 48-6 48 44 26 8 22 38H114q-24-8-18-30 6-18 36-8z" fill="none" stroke="'+C.ice+'" stroke-opacity=".7"/>'+
      '<rect x="126" y="184" width="58" height="46" fill="none" stroke="'+C.cyan+'"/>'+
      '<rect x="198" y="184" width="58" height="46" fill="none" stroke="'+C.cyan+'" stroke-opacity=".55"/>'+
      '<rect x="270" y="184" width="30" height="46" fill="none" stroke="'+C.slate+'"/>'+
      '<path d="M132 218l16-16 12 12 12-10 12 14" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M204 206h46M204 218h32" stroke="'+C.cyan+'" stroke-opacity=".45"/>',
    browse:'<g fill="none" stroke="'+C.cyan+'" opacity=".7"><rect x="66" y="92" width="76" height="60"/><rect x="162" y="92" width="76" height="60"/><rect x="258" y="92" width="76" height="60"/>'+
      '<rect x="66" y="172" width="76" height="60"/><rect x="162" y="172" width="76" height="60"/><rect x="258" y="172" width="76" height="60"/></g>'+
      '<rect x="158" y="88" width="84" height="68" fill="none" stroke="'+C.warm+'" stroke-width="1.6"/>'+
      '<path d="M172 140l16-18 12 12 14-16 16 22" fill="none" stroke="'+C.warm+'"/>'+
      '<path d="M162 244h76" stroke="'+C.slate+'" stroke-opacity=".6"/>',

    write:'<path d="M28 274h344" stroke="'+C.ice+'" stroke-opacity=".5"/>'+
      '<path d="M96 112h208v150H96z" fill="#101d2f" stroke="'+C.cyan+'"/>'+
      '<path d="M118 142h164M118 164h164M118 186h120" stroke="'+C.slate+'" stroke-opacity=".8"/>'+
      '<path d="M118 214h72" stroke="'+C.warm+'" stroke-opacity=".8"/>'+
      '<path d="M274 92l-26 68 12 6 26-68z" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M262 76a32 32 0 0 1 34 30" fill="none" stroke="'+C.warm+'" stroke-opacity=".5"/>',
    send:'<path d="M100 168h200v104H100z" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M100 168l100 72 100-72" fill="none" stroke="'+C.ice+'"/>'+
      '<rect x="286" y="92" width="56" height="88" rx="4" fill="none" stroke="'+C.slate+'"/>'+
      '<path d="M300 118h28M300 134h28M314 92V72" stroke="'+C.slate+'"/>'+
      '<path d="M64 272q70-26 140 0" fill="none" stroke="'+C.warm+'" stroke-opacity=".5" stroke-dasharray="5 8"/>',
    read:'<path d="M72 100h256v168H72z" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M200 100v168" stroke="'+C.cyan+'" stroke-opacity=".6"/>'+
      '<path d="M96 138h80M96 158h80M96 178h60M224 138h80M224 158h80M224 178h60" stroke="'+C.slate+'" stroke-opacity=".75"/>'+
      '<circle cx="200" cy="220" r="16" fill="none" stroke="'+C.warm+'"/><circle cx="200" cy="220" r="3" fill="'+C.warm+'"/>'
  };

  function svgScene(art,label,caption){
    var motif = S[art] || "";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">'+
      '<defs><pattern id="p" width="32" height="32" patternUnits="userSpaceOnUse">'+
      '<path d="M32 0H0V32" fill="none" stroke="'+C.ice+'" stroke-opacity=".09"/></pattern>'+
      '<linearGradient id="b" x1="0" y1="0" x2="1" y2="1">'+
      '<stop stop-color="#0d1a2c"/><stop offset="1" stop-color="#060a12"/></linearGradient></defs>'+
      '<rect width="400" height="400" fill="url(#b)"/><rect width="400" height="400" fill="url(#p)"/>'+
      '<circle cx="200" cy="186" r="158" fill="none" stroke="'+C.cyan+'" stroke-opacity=".14"/>'+
      '<path d="M20 336H380" stroke="'+C.cyan+'" stroke-opacity=".3"/>'+
      motif+
      '<rect x="0" y="336" width="400" height="64" fill="#070c15" fill-opacity=".92"/>'+
      '<text x="20" y="360" fill="'+C.cyan+'" font-size="12" font-family="monospace" letter-spacing="2">'+label+'</text>'+
      '<text x="20" y="382" fill="'+C.mist+'" font-size="12" font-family="Arial,Microsoft YaHei,sans-serif">'+caption+'</text>'+
      '<path d="M0 338H400" stroke="'+C.cyan+'" stroke-opacity=".5"/>'+
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }

  /* Time-lens scenes: local photographic JPEGs are loaded on demand by the
     lens controller. The generated SVG plates remain as an offline fallback. */
  FAB.sceneImages = {};
  FAB.sceneFallbacks = {};
  Object.keys(FAB.research).forEach(function(id){
    FAB.sceneImages[id] = [];
    FAB.sceneFallbacks[id] = [];
    FAB.research[id].scenes.forEach(function(s,i){
      var seq = ("0"+(i+1)).slice(-2);
      FAB.sceneImages[id].push("assets/scenes/"+id+"-"+seq+".jpg");
      FAB.sceneFallbacks[id].push(svgScene(s.art,s.label,s.caption));
    });
  });

  /* ----------------------------------------------------------
     PHASE 3 — wide editorial scenes for the life-state contrasts.
     Same line-art language, wider canvas for the center panel.
     ---------------------------------------------------------- */
  var OBS = {
    'info-flood':
      '<g stroke="'+C.cyan+'" fill="none" opacity=".85"><rect x="340" y="76" width="120" height="296" rx="14"/>'+
      '<path d="M356 108h88M356 132h68M356 156h80M356 180h52"/></g>'+
      '<g fill="none" stroke="'+C.ice+'" opacity=".62">'+
      '<rect x="112" y="92" width="150" height="46" rx="4"/><path d="M262 115h52"/><path d="M306 109l10 6-10 6"/>'+
      '<rect x="88" y="176" width="150" height="46" rx="4"/><path d="M238 199h78"/><path d="M308 193l10 6-10 6"/>'+
      '<rect x="122" y="266" width="150" height="46" rx="4"/><path d="M272 289h44"/><path d="M308 283l10 6-10 6"/>'+
      '<rect x="538" y="120" width="150" height="46" rx="4"/><path d="M538 143h-52"/><path d="M478 137l-10 6 10 6"/>'+
      '<rect x="562" y="216" width="150" height="46" rx="4"/><path d="M562 239h-78"/><path d="M476 233l-10 6 10 6"/>'+
      '<rect x="528" y="296" width="150" height="46" rx="4"/><path d="M528 319h-44"/><path d="M476 313l-10 6 10 6"/></g>'+
      '<circle cx="400" cy="332" r="16" fill="none" stroke="'+C.warm+'"/><path d="M394 332h12M400 326v12" stroke="'+C.warm+'"/>',

    'info-choose':
      '<g stroke="'+C.cyan+'" fill="none"><rect x="330" y="82" width="140" height="290" rx="14"/>'+
      '<rect x="350" y="118" width="100" height="76" rx="5"/><path d="M364 140h72M364 160h54M364 180h64"/>'+
      '<path d="M350 240h100M350 264h72"/></g>'+
      '<circle cx="190" cy="212" r="74" fill="none" stroke="'+C.ice+'" stroke-opacity=".55"/>'+
      '<path d="M190 138v74l48 28" fill="none" stroke="'+C.warm+'"/><circle cx="190" cy="212" r="4" fill="'+C.warm+'"/>'+
      '<path d="M110 212H80M110 206v12" stroke="'+C.slate+'"/>'+
      '<path d="M522 166h126M522 192h96M522 218h112" stroke="'+C.slate+'" stroke-opacity=".55"/>'+
      '<path d="M522 258h60" stroke="'+C.cyan+'"/>',

    'sound-bubble':
      '<g stroke="'+C.slate+'" fill="none" opacity=".4"><path d="M60 344V150h80v194M154 344V190h64v154M232 344V120h76v224M560 344V170h70v174M644 344V140h86v204"/></g>'+
      '<g fill="none" stroke="'+C.ice+'" opacity=".6"><circle cx="400" cy="216" r="70"/><circle cx="400" cy="216" r="112"/><circle cx="400" cy="216" r="154"/></g>'+
      '<circle cx="400" cy="216" r="26" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M374 244q26 34 52 0M388 272h24" fill="none" stroke="'+C.cyan+'"/>'+
      '<g stroke="'+C.cyan+'" stroke-width="2" fill="none"><path d="M300 190v52M288 202v28M312 196v40"/><path d="M500 190v52M512 202v28M488 196v40"/></g>',

    'sound-open':
      '<path d="M250 86h300v278H250z" fill="none" stroke="'+C.ice+'" stroke-opacity=".5"/>'+
      '<path d="M400 86v278M250 225h300" stroke="'+C.ice+'" stroke-opacity=".28"/>'+
      '<circle cx="400" cy="224" r="24" fill="none" stroke="'+C.cyan+'"/><path d="M376 250q24 32 48 0" fill="none" stroke="'+C.cyan+'"/>'+
      '<g fill="none" stroke="'+C.warm+'" opacity=".75"><path d="M146 148q20-20 40 0M146 166q30-30 60 0"/>'+
      '<path d="M610 126q20-20 40 0M610 144q30-30 60 0"/><path d="M116 286q26-16 52 0M632 286q26-16 52 0"/></g>'+
      '<path d="M206 306h40M554 306h40" stroke="'+C.slate+'"/>',

    'fast-food':
      '<rect x="88" y="106" width="110" height="224" rx="10" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M106 138h74M106 162h58M106 186h68" stroke="'+C.cyan+'" stroke-opacity=".6"/>'+
      '<path d="M210 240q80-50 160 0t160 0" fill="none" stroke="'+C.ice+'" stroke-dasharray="8 10"/>'+
      '<circle cx="250" cy="226" r="12" fill="none" stroke="'+C.cyan+'"/><circle cx="530" cy="226" r="12" fill="none" stroke="'+C.cyan+'"/>'+
      '<rect x="618" y="176" width="98" height="84" rx="4" fill="none" stroke="'+C.cyan+'"/><path d="M618 194h98" stroke="'+C.cyan+'" stroke-opacity=".6"/>'+
      '<path d="M300 146l60-22M320 166l70-24M340 186l60-20" stroke="'+C.warm+'" stroke-opacity=".5"/>',

    'slow-meal':
      '<path d="M140 320h520" stroke="'+C.ice+'" stroke-opacity=".6"/><path d="M180 320v-62h440v62" fill="none" stroke="'+C.slate+'"/>'+
      '<circle cx="280" cy="258" r="34" fill="none" stroke="'+C.cyan+'"/><circle cx="520" cy="258" r="34" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M376 252q10-34 0-58M400 248q12-38 0-64M424 252q10-34 0-58" fill="none" stroke="'+C.warm+'" stroke-opacity=".7"/>'+
      '<path d="M210 190h70M210 206h50" stroke="'+C.slate+'"/><path d="M540 186v-40M528 146h24" stroke="'+C.slate+'"/>',

    'capture-many':
      '<g fill="none" stroke="'+C.cyan+'" opacity=".7"><rect x="110" y="106" width="110" height="80"/><rect x="240" y="106" width="110" height="80"/>'+
      '<rect x="370" y="106" width="110" height="80"/><rect x="500" y="106" width="110" height="80"/>'+
      '<rect x="110" y="206" width="110" height="80"/><rect x="240" y="206" width="110" height="80"/>'+
      '<rect x="370" y="206" width="110" height="80"/><rect x="500" y="206" width="110" height="80"/></g>'+
      '<rect x="352" y="184" width="116" height="92" fill="none" stroke="'+C.warm+'" stroke-width="2"/>'+
      '<circle cx="410" cy="230" r="22" fill="none" stroke="'+C.warm+'"/><circle cx="410" cy="230" r="6" fill="'+C.warm+'"/>'+
      '<path d="M150 254l20-22 16 16 20-24 20 30" fill="none" stroke="'+C.cyan+'" opacity=".55"/>',

    'present-moment':
      '<circle cx="400" cy="228" r="130" fill="none" stroke="'+C.warm+'" stroke-opacity=".16"/>'+
      '<circle cx="400" cy="228" r="86" fill="none" stroke="'+C.cyan+'"/>'+
      '<circle cx="400" cy="228" r="62" fill="none" stroke="'+C.ice+'" stroke-opacity=".5"/>'+
      '<path d="M356 228q24-28 44 0t44 0" fill="none" stroke="'+C.warm+'"/>'+
      '<path d="M386 204q10-30 0-50M414 204q10-30 0-50" fill="none" stroke="'+C.warm+'" stroke-opacity=".65"/>'+
      '<path d="M240 302q50-30 100 0M460 302q50-30 100 0" fill="none" stroke="'+C.slate+'"/>',

    'quick-message':
      '<g fill="none" stroke="'+C.cyan+'"><rect x="116" y="104" width="240" height="58" rx="14"/><path d="M132 162l-16 22v-22"/>'+
      '<rect x="444" y="178" width="240" height="58" rx="14"/><path d="M684 236l16 22v-22"/>'+
      '<rect x="116" y="258" width="200" height="58" rx="14"/><path d="M132 316l-16 22v-22"/></g>'+
      '<path d="M156 130h140M156 146h90M484 204h160M484 220h110M156 284h120M156 300h70" stroke="'+C.cyan+'" stroke-opacity=".5"/>'+
      '<path d="M396 96l-34 62h30l-22 62 66-82h-32l20-42z" fill="none" stroke="'+C.warm+'"/>'+
      '<path d="M360 342l14 10 24-24" stroke="'+C.warm+'" fill="none"/>',

    'deep-talk':
      '<path d="M180 106h440v222H180z" fill="none" stroke="'+C.cyan+'"/>'+
      '<path d="M214 148h250M214 180h290M214 212h200M214 244h150" stroke="'+C.slate+'" stroke-opacity=".8"/>'+
      '<path d="M214 282h100" stroke="'+C.warm+'"/>'+
      '<path d="M500 88l-30 76 14 6 30-76z" fill="none" stroke="'+C.cyan+'"/>'+
      '<circle cx="122" cy="220" r="46" fill="none" stroke="'+C.warm+'" stroke-opacity=".62"/>'+
      '<path d="M122 174v92M106 182h32M106 258h32" stroke="'+C.warm+'" stroke-opacity=".45"/>'
  };

  function xmlText(s){
    return String(s==null?"":s).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c];
    });
  }

  function obsScene(art,caption,stateTag){
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 460">'+
      '<defs><pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse">'+
      '<path d="M36 0H0V36" fill="none" stroke="'+C.ice+'" stroke-opacity=".08"/></pattern>'+
      '<linearGradient id="b" x1="0" y1="0" x2="1" y2="1">'+
      '<stop stop-color="#0d1a2c"/><stop offset="1" stop-color="#060a12"/></linearGradient></defs>'+
      '<rect width="800" height="460" fill="url(#b)"/><rect width="800" height="460" fill="url(#p)"/>'+
      '<circle cx="400" cy="218" r="180" fill="none" stroke="'+C.cyan+'" stroke-opacity=".1"/>'+
      '<path d="M20 58h40M20 58v30M780 58h-40M780 58v30M20 374h40M20 374v-30M780 374h-40M780 374v-30" fill="none" stroke="'+C.cyan+'" stroke-opacity=".32"/>'+
      (OBS[art]||"")+
      '<rect x="0" y="390" width="800" height="70" fill="#070c15" fill-opacity=".94"/>'+
      '<path d="M0 390H800" stroke="'+C.cyan+'" stroke-opacity=".5"/>'+
      '<text x="26" y="417" fill="'+C.cyan+'" font-size="12" font-family="monospace" letter-spacing="2">'+xmlText(stateTag)+'</text>'+
      '<text x="26" y="445" fill="'+C.mist+'" font-size="15" font-family="Arial,Microsoft YaHei,sans-serif">'+xmlText(caption)+'</text>'+
      '<text x="774" y="417" text-anchor="end" fill="'+C.slate+'" font-size="11" font-family="monospace" letter-spacing="1">OBSERVATION / 2026</text>'+
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }

  FAB.observationImages = {};
  ((FAB.observation&&FAB.observation.pairs)||[]).forEach(function(p){
    FAB.observationImages[p.id] = p.states.map(function(s){
      return obsScene(s.art,s.caption,s.tag+" / "+s.cn);
    });
  });
})();
