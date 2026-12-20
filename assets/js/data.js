/* ============================================================
   FAB / CONTENT DATA — all narrative content lives here
   ============================================================ */
window.FAB = window.FAB || {};

FAB.homeFigureSVG = `
<svg class="figure-svg" viewBox="0 0 420 520" aria-label="抽象文物线框轮廓" role="img">
  <g class="faint">
    <path d="M210 44 L334 116 L334 384 L210 456 L86 384 L86 116 Z"/>
    <path d="M210 74 L309 131 L309 369 L210 426 L111 369 L111 131 Z"/>
  </g>
  <path class="dash" d="M210 20 V500 M50 250 H370"/>
  <path class="wire" d="M210 44 L334 116 L334 384 L210 456 L86 384 L86 116 Z"/>
  <path class="wire-strong" d="M210 108 L286 153 L286 343 L210 388 L134 343 L134 153 Z"/>
  <path class="wire" d="M210 108 V388 M134 153 L286 343 M286 153 L134 343"/>
  <circle class="wire" cx="210" cy="248" r="58"/>
  <circle class="wire-strong" cx="210" cy="248" r="34"/>
  <circle class="node" cx="210" cy="248" r="4"/>
  <path class="dash" d="M152 248 H268 M210 190 V306"/>
  <g opacity=".6">
    <circle class="node" cx="210" cy="44" r="2"/><circle class="node" cx="334" cy="116" r="2"/>
    <circle class="node" cx="334" cy="384" r="2"/><circle class="node" cx="210" cy="456" r="2"/>
    <circle class="node" cx="86" cy="384" r="2"/><circle class="node" cx="86" cy="116" r="2"/>
    <circle class="node" cx="210" cy="108" r="2"/><circle class="node" cx="286" cy="153" r="2"/>
    <circle class="node" cx="286" cy="343" r="2"/><circle class="node" cx="210" cy="388" r="2"/>
    <circle class="node" cx="134" cy="343" r="2"/><circle class="node" cx="134" cy="153" r="2"/>
  </g>
  <g opacity=".5">
    <path class="wire" d="M40 116 H74 M40 384 H74 M346 116 H380 M346 384 H380"/>
    <path class="wire" d="M40 112 V120 M74 112 V120 M346 380 V388 M380 380 V388"/>
  </g>
  <g>
    <text x="24" y="110">X 086.4</text><text x="24" y="390">Y 384.2</text>
    <text x="334" y="500">FIG. 01 / RELIC</text><text x="24" y="30">SCAN 87.4%</text>
  </g>
  <g opacity=".42">
    <path class="wire" d="M58 250 H86 M334 250 H362"/>
    <path class="wire" d="M58 246 V254 M362 246 V254"/>
  </g>
</svg>`;

/* ---------------- five artifacts ---------------- */
FAB.artifacts = [
  {
    id:"phone", num:"01", code:"FAB-2026-A01", cn:"智能手机", en:"MOBILE DEVICE",
    tagline:"掌心里的全天候界面", category:"信息 / 注意力",
    intro:"未来研究员在遗址中最先发现的是一块掌心大小的黑色矩形板。表面为光滑玻璃，触碰后会亮起。它似乎同时承担计时、导航、支付、社交与记录的功能——一件物品为何需要承载如此多的角色？",
    data:[["MASS","187 g"],["DAILY TOUCHES","128 次"],["SCREEN TIME","6 h 42 m"],["REST POSE","屏幕朝下"]],
    notes:"玻璃面板上残留着反复擦拭的痕迹。设备始终处于可被唤醒的状态，即使它的主人并未查看它。<b>它可能并非被使用，而是被等待。</b>",
    scenes:[
      "通勤车厢里，拇指无意识地反复上滑。",
      "会议桌下，三次未读提示同时亮起。",
      "深夜枕边，最后一次点亮后没有再熄灭。"
    ],
    question:"当提醒可以随时抵达，为什么你仍然觉得自己错过了什么？",
    prompt:"记录你一天中拿起手机、却说不清目的的一次。",
    keywords:["手机","信息","通知","消息","刷","短视频","社交媒体","注意力","提醒","网络"],
    nova:"你提到的是一种“随时可抵达”的生活。手机让所有人的声音都能进入你的口袋，于是安静变成了一件需要主动争取的事。社会层面，信息被设计成不断流动；个体层面，你用来确认自己没有落后的方式，恰恰是不断查看。也许还有另一种可能：把“回应”与“在场”分开练习——某些时段你只是独自待着，并不欠任何人一个即时回复。"
  },
  {
    id:"earbuds", num:"02", code:"FAB-2026-A02", cn:"耳机", en:"PERSONAL AUDIO",
    tagline:"可移动的私人边界", category:"空间 / 独处",
    intro:"一对小型发声装置，通过柔性线缆或无线信号与通讯设备连接。佩戴后，佩戴者周围会形成一层肉眼不可见的边界。未来研究员注意到：这种边界既是保护，也是隔离。",
    data:[["DAILY WEAR","3 h 48 m"],["NOISE CANCEL","71% ON"],["AWARENESS","关闭"],["SIGNAL","无线 / 2.4 GHz"]],
    notes:"耳机在家里也会被戴上，即使房间里没有别的声音。它不只是隔绝噪音，更像一种宣告：<b>此刻，我需要一个只属于自己的空间。</b>",
    scenes:[
      "开放式办公室里，没有人说话的整个下午。",
      "公交车靠窗的座位，城市在玻璃外静音。",
      "深夜步行回家，脚步声被节奏取代。"
    ],
    question:"你戴上耳机的时候，是在进入自己的世界，还是在躲避某个声音？",
    prompt:"回想一次你用音乐把某个普通时刻变成自己的记忆。",
    keywords:["耳机","音乐","独处","安静","声音","隔离","孤独","通勤","降噪"],
    nova:"你把耳机描述成一种边界，这很准确。社会层面，公共空间越来越拥挤，个体需要一个可以随身携带的“房间”；个体层面，你会发现独处并不等于孤独——有时它只是恢复感受力的必要过程。也许还可以尝试：偶尔摘下耳机，不用背景音填满每一段空白，让环境本身也成为你生活的一部分。"
  },
  {
    id:"takeout", num:"03", code:"FAB-2026-A03", cn:"外卖包装", en:"DISPOSABLE MEAL CONTAINER",
    tagline:"一次性的便利", category:"消费 / 劳动",
    intro:"由纸浆与塑料复合制成的一次性容器，附带一次性餐具。加热后即可食用，食用后整体丢弃。未来研究员对它“只使用一次”的逻辑表示困惑：一件物品为何被设计成短暂存在？",
    data:[["DELIVERY","28 min"],["USE DURATION","22 min"],["LIFECYCLE","≈ 72 h"],["UTENSILS","1 set / 1 use"]],
    notes:"包装外侧印着精确到分钟的时间记录：下单、出餐、取餐、送达。食物的旅程被完整记录，而准备它的人只留下一个编号。<b>便利的背后，是一段被折叠起来的劳动。</b>",
    scenes:[
      "下单后第六分钟，后厨里开始加速的双手。",
      "骑手穿过三个路口，保温箱随车轮晃动。",
      "工位上打开盖子，热气散开，又迅速冷却。"
    ],
    question:"当你说“随便吃点”的时候，是谁为你完成了这段旅程？",
    prompt:"记录一次你亲手准备食物，或与某人一起吃完的饭。",
    keywords:["外卖","吃","饭","食物","便利","消费","配送","快餐","包装","点餐"],
    nova:"你关注的是“便利被谁承担”。社会层面，即时消费把许多人的劳动压缩成一个送达时间；个体层面，我们节省下来的时间未必真的留给了自己，常常又被下一段工作填满。也许另一种可能是：不必拒绝便利，但偶尔亲手做一顿饭，或者认真吃完一顿饭——让食物重新成为一段可以被感受的时间，而不只是一个待办事项。"
  },
  {
    id:"photo", num:"04", code:"FAB-2026-A04", cn:"照片", en:"DIGITAL IMAGE",
    tagline:"不会褪色的记忆", category:"记忆 / 体验",
    intro:"一张不会褪色的图像，存储于肉眼不可见的云端。人们每天拍摄大量照片，却很少再次打开它们。未来研究员提出疑问：如果记录如此容易，为什么记忆反而变得模糊？",
    data:[["CAPTURES / YEAR","1,240"],["REVIEW RATE","12%"],["RETENTION","4.2 年"],["STORAGE","云端 / 不可见"]],
    notes:"相册中有三千张相似的图像：同一张桌子、同一道菜、同一个角度。它们构成了完整的生活档案，却很难说明那一天究竟发生了什么。<b>记录有时替代了感受。</b>",
    scenes:[
      "食物端上桌，先举起手机，再拿起筷子。",
      "相册里连续二十张几乎相同的黄昏。",
      "某年某月，一张没有人的照片被反复打开。"
    ],
    question:"如果一件事没有被拍下来，它是否仍然真正发生过？",
    prompt:"想起一个没有照片、但你到现在还记得的细节。",
    keywords:["照片","记录","记忆","拍摄","相册","影像","忘记","拍照","回忆"],
    nova:"你提到记录与体验之间的距离。社会层面，影像已经成为生活的默认语言；个体层面，“先拍下来”有时让我们晚一步进入当下。记忆并不是存档，它被反复回想时才会变得清晰。也许可以试试：偶尔把手机放进口袋，用一句话写下当时的光线、温度或声音——不用图像，也能把那一刻留住。"
  },
  {
    id:"letter", num:"05", code:"FAB-2026-A05", cn:"手写信", en:"HANDWRITTEN LETTER",
    tagline:"需要等待的交流", category:"情感 / 联结",
    intro:"一张折叠的纸，上面的字迹有轻重和停顿。传递它需要数天，阅读它只需要几分钟，但人们会把它保存很多年。未来研究员难以理解：为什么不选择更快的方式？",
    data:[["WRITING TIME","26 min"],["DELIVERY","48 h"],["KEEP","20+ 年"],["MEDIUM","纸 / 墨迹"]],
    notes:"信纸上有被涂改又重写的开头，墨迹深浅不一。这些犹豫和停顿是即时通讯会抹去的部分。<b>等待本身，也是信息的一部分。</b>",
    scenes:[
      "台灯下，被反复改写的第一行字。",
      "街角邮筒，信被投入后短暂地消失。",
      "收到后，被放进抽屉深处，多年后重新展开。"
    ],
    question:"一条可以撤回的消息，和一封无法重写过的信，哪一个更接近真心？",
    prompt:"写下一句你想对某个人说、却一直没有发送的话。",
    keywords:["信","手写","交流","朋友","家人","消息","聊天","联系","表达","爱","沟通"],
    nova:"你谈到了交流的重量。社会层面，即时通讯让表达变得廉价而频繁；个体层面，那些真正重要的话反而更容易被留在草稿里。一封信的珍贵不在于慢，而在于它要求你认真决定要说什么。也许可以把今天写下的那句话发出去——不必等一封完整的信，一次不被打断的交流就已经是开始。"
  }
];

FAB.artifactGlyphs = {
  phone:`<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="17" y="6" width="26" height="48" rx="4"/><path d="M21 13h18v28H21z"/><path d="M26 46h8"/><circle cx="30" cy="10" r="1"/></svg>`,
  earbuds:`<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><rect x="15" y="30" width="30" height="21" rx="5"/><path d="M15 37h30"/><circle cx="19" cy="24" r="1"/><path d="M23 26c-4-2-5-7-2-10 3-3 7-1 7 3v17c0 2-1 3-3 3s-3-1-3-3v-8"/><path d="M37 26c4-2 5-7 2-10-3-3-7-1-7 3v17c0 2 1 3 3 3s3-1 3-3v-8"/></svg>`,
  takeout:`<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M14 24h32l-4 28H18z"/><path d="M11 24h38v-6H11z"/><path d="M22 18c3-6 13-6 16 0"/><path d="M26 32h8m-8 5h8"/></svg>`,
  photo:`<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M12 11h36v34H20l-8 6z"/><path d="M16 16h28v26H21l-5 3z"/><circle cx="24" cy="25" r="2.5"/><path d="M19 40l9-9 6 6 5-5 6 8"/></svg>`,
  letter:`<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><rect x="9" y="25" width="42" height="25" rx="2"/><path d="M9 27l21 15 21-15"/><path d="M17 13h25v14H17z"/><path d="M21 18h17M21 22h11"/></svg>`
};

/* ---------------- detailed stage illustrations ---------------- */
FAB.artifactSVG = {
phone:`
<svg viewBox="0 0 400 500" role="img" aria-label="智能手机线框图">
  <path class="dash" d="M36 60h328M36 250h328M36 440h328M200 30v440"/>
  <rect class="solid" x="116" y="46" width="168" height="408" rx="24"/>
  <rect class="wire" x="124" y="54" width="152" height="392" rx="19"/>
  <path class="wire2" d="M124 118h152"/>
  <rect class="wire" x="140" y="72" width="76" height="8" rx="4"/>
  <circle class="node" cx="266" cy="76" r="3"/>
  <rect class="wire" x="136" y="134" width="128" height="54" rx="5"/>
  <path class="wire" d="M148 152h48M148 166h84"/>
  <circle class="node" cx="250" cy="151" r="3"/>
  <rect class="wire" x="136" y="198" width="128" height="54" rx="5"/>
  <path class="wire" d="M148 216h64M148 230h96"/>
  <rect class="wire" x="136" y="262" width="128" height="54" rx="5"/>
  <path class="wire" d="M148 280h92M148 294h44"/>
  <rect class="dash" x="136" y="326" width="128" height="62" rx="5"/>
  <path class="wire2" d="M164 356h72M178 368h44"/>
  <path class="wire" d="M186 430h28"/>
  <g opacity=".65">
    <path class="wire" d="M92 46h20M92 250h20M92 454h20M288 46h20M288 250h20M288 454h20"/>
    <text x="46" y="50">01 / DISPLAY</text><text x="46" y="254">128 TOUCHES</text>
    <text x="290" y="458">06:42</text>
  </g>
</svg>`,
earbuds:`
<svg viewBox="0 0 400 500" role="img" aria-label="耳机线框图">
  <path class="dash" d="M30 250h340M200 70v360"/>
  <path class="wire2" d="M118 316h164l-16 96H134z"/>
  <path class="wire" d="M118 316q82 26 164 0"/>
  <path class="wire" d="M134 342h132"/>
  <circle class="node" cx="200" cy="386" r="3"/>
  <path class="wire" d="M186 372h28"/>
  <circle class="solid" cx="148" cy="204" r="30"/>
  <circle class="wire2" cx="148" cy="204" r="19"/>
  <path class="wire" d="M166 226q16 30 2 54"/>
  <path class="wire" d="M142 232v52"/>
  <circle class="solid" cx="252" cy="204" r="30"/>
  <circle class="wire2" cx="252" cy="204" r="19"/>
  <path class="wire" d="M234 226q-16 30 -2 54"/>
  <path class="wire" d="M258 232v52"/>
  <path class="dash" d="M102 140q98 -70 196 0"/>
  <path class="dash" d="M84 116q116 -88 232 0"/>
  <g opacity=".65">
    <path class="wire" d="M58 204h56M286 204h56"/>
    <text x="42" y="196">L / 48h</text><text x="292" y="196">R / 48h</text>
    <text x="46" y="436">NOISE CANCEL : ON</text>
  </g>
</svg>`,
takeout:`
<svg viewBox="0 0 400 500" role="img" aria-label="外卖包装线框图">
  <path class="dash" d="M40 250h320M200 60v390"/>
  <path class="wire2" d="M104 218h192l-22 196H126z"/>
  <path class="wire" d="M96 218h208v-30H96z"/>
  <path class="wire" d="M128 188q20-44 72-44t72 44"/>
  <path class="dash" d="M128 262h144M130 302h140"/>
  <path class="wire" d="M154 188l16-96M170 92l6-14M166 188l16-96M182 92l6-14"/>
  <rect class="wire" x="146" y="332" width="108" height="42" rx="2"/>
  <path class="wire" d="M158 346h84M158 358h52"/>
  <path class="dash" d="M146 116q54-34 108 0"/>
  <path class="dash" d="M160 92q40-26 80 0"/>
  <g opacity=".65">
    <path class="wire" d="M78 218h18M304 218h18"/>
    <text x="36" y="214">T+28min</text><text x="286" y="434">USE 22min</text>
  </g>
</svg>`,
photo:`
<svg viewBox="0 0 400 500" role="img" aria-label="照片线框图">
  <path class="dash" d="M40 250h320M200 60v390"/>
  <g transform="rotate(-4 200 250)">
    <rect class="solid" x="92" y="132" width="216" height="236" rx="3"/>
    <rect class="wire2" x="104" y="144" width="192" height="200" rx="2"/>
    <circle class="wire" cx="244" cy="188" r="22"/>
    <path class="wire" d="M116 316l58-62 42 44 32-34 46 52"/>
    <path class="dash" d="M116 288h168"/>
    <path class="wire" d="M116 364h60"/>
  </g>
  <path class="dash" d="M92 96h216M92 402h216"/>
  <path class="wire" d="M92 90v12M308 90v12M92 396v12M308 396v12"/>
  <g opacity=".65">
    <text x="44" y="100">CAPTURE 1240/Y</text><text x="252" y="416">REVIEW 12%</text>
  </g>
</svg>`,
letter:`
<svg viewBox="0 0 400 500" role="img" aria-label="手写信线框图">
  <path class="dash" d="M40 250h320M200 60v390"/>
  <rect class="solid" x="92" y="148" width="216" height="206" rx="2"/>
  <path class="wire2" d="M92 150l108 92 108-92"/>
  <path class="wire" d="M92 354l76-70M308 354l-76-70"/>
  <path class="dash" d="M124 208h152M124 232h152M124 256h116"/>
  <circle class="wire2" cx="200" cy="306" r="22"/>
  <circle class="node" cx="200" cy="306" r="3"/>
  <path class="wire" d="M188 306h24M200 294v24"/>
  <rect class="wire" x="270" y="160" width="26" height="18"/>
  <path class="wire" d="M276 166h14M276 171h10"/>
  <g opacity=".65">
    <text x="42" y="144">T+48h</text><text x="276" y="396">KEEP 20y</text>
  </g>
</svg>`
};

/* ============================================================
   PHASE 4 — ALTERNATIVE WAYS OF LIVING
   Six research directions. `nova` is the personalized feedback
   passed to the AI researcher after the user picks three.
   ============================================================ */
FAB.directions = [
  {
    key:"space", num:"01", code:"D-01", cn:"留白", en:"SPACE",
    desc:"给自己留出一段没有安排的时间。",
    detail:"这段时间不需要产出任何结果，也不必被设计成冥想或自我提升。它只需要存在——让「什么都不做」不再等于浪费。当每一分钟都有用途，注意力就很难回到自己身上。",
    action:"今天留出 15 分钟：不计划、不输入、不记录。只是坐着、走路，或者看窗外。",
    nova:"你选择了「留白」。NOVA 读到的不是逃避，而是一次重新划定的边界：你希望有一段时间不属于任何任务。它不需要很长，15 分钟就够——重要的不是长度，而是这段时间不被解释、不被评价。"
  },
  {
    key:"feel", num:"02", code:"D-02", cn:"感受", en:"FEEL",
    desc:"每天留意一件值得记住的小事。",
    detail:"记录不一定要通过拍照或文字完成。气味、温度、声音和味道同样能保存一个时刻，而且往往比图像更持久。留意小事，是让生活从「经过」变成「经历」。",
    action:"今天认真吃完一顿饭，说出其中三种味道；或记下一件让你停顿了半秒的小事。",
    nova:"你选择了「感受」。NOVA 注意到，你希望重新启用那些被省略的感官通道。在 2026 年，很多经验先被转译成图像才被确认；而你的选择意味着：先感受，再决定是否记录。"
  },
  {
    key:"connect", num:"03", code:"D-03", cn:"联结", en:"CONNECTION",
    desc:"和重要的人进行一次不被打断的交流。",
    detail:"同时处理三条消息，看似保持了联系，实际上并没有把注意力完整地交给任何一个人。一次不被打断的交流，重点不是时长，而是你愿意暂时放下其他所有窗口。",
    action:"与重要的人交谈 20 分钟：把设备放到另一个房间，不查看消息，不急于给出建议。",
    nova:"你选择了「联结」。NOVA 读到的是：你已经意识到「随时联系」和「真正理解」之间的差距。它建议把一次交流当作完整的事件，而不是在多个窗口之间插入的片段——先听完，再回应。"
  },
  {
    key:"curious", num:"04", code:"D-04", cn:"好奇", en:"CURIOSITY",
    desc:"尝试一件不以结果为目的的兴趣。",
    detail:"当所有兴趣都要被量化成成果，尝试本身就消失了。好奇心的价值在于它改变你观看世界的方式，而不是最终产出了什么。允许自己做得不好，是重新开始的必要条件。",
    action:"选一件一直想试、但没有「用处」的事，花 30 分钟笨拙地开始：画一张不像的画，或走一条陌生的路。",
    nova:"你选择了「好奇」。NOVA 发现，你想把「做得好」暂时放在一边，重新体验「不知道会发生什么」。这是一种罕见的能力：它让人重新成为初学者，而不是永远的绩效评价者。"
  },
  {
    key:"self", num:"05", code:"D-05", cn:"自我", en:"SELF",
    desc:"接受不同的成长节奏，不必总是追赶别人。",
    detail:"当进步被简化为可比较的指标，每个人都会不自觉地用别人的时间表衡量自己。但生活的节奏并不统一，有些变化需要很长时间才显现，也不一定需要被看见。",
    action:"写下一句不使用比较级描述自己的话，不给它打分，也不需要发给任何人。",
    nova:"你选择了「自我」。NOVA 读到一种温和但坚定的意愿：你不再打算用别人的进度来定义自己的位置。它提醒你，这句描述不需要被优化——它只是你此刻对自己的一次诚实说明。"
  },
  {
    key:"choice", num:"06", code:"D-06", cn:"选择", en:"CHOICE",
    desc:"重新审视自己的时间分配，把时间留给真正重要的事情。",
    detail:"默认设置也是一种选择。当你没有主动决定时，时间会被通知、推荐和惯性填满。重新审视并不意味着拒绝所有技术，而是把「谁来决定我的注意力」这个问题拿回自己手里。",
    action:"关掉一个默认开启的通知，并把省下的时间明确分配给一件你真正重视的事。",
    nova:"你选择了「选择」。NOVA 认为这是六个方向中最接近元问题的一个：你不是要改变某件具体的事，而是要重新拿回决定权。它建议从关闭一个默认通知开始——一个很小的动作，也是一次明确的表态。"
  }
];

/* ---------------- NOVA fallback ---------------- */
/* ---------------- Phase 2: per-artifact research dossier ---------------- */
FAB.research = {
  phone:{
    theme:"信息洪流中的人",
    focus:"信息过载、注意力分散、即时回应",
    content:[
      "这块黑色矩形面板是 2026 年人类最重要的信息接口。它同时承担导航、支付、社交、记录与娱乐功能，屏幕平均每天亮起六小时以上。",
      "未来研究员注意到：设备的主人并未持续阅读，而是反复唤醒它。信息以通知的形式主动抵达，注意力被切割成不足三分钟的片段。"
    ],
    question:"为什么这个时代的人们可以随时获得信息，却似乎越来越难拥有一段不被打扰的时间？",
    scenes:[
      {label:"地铁通勤 / COMMUTE",time:"08:12",art:"train",caption:"地铁车厢里，拇指反复上滑。消息比风景更先抵达。"},
      {label:"学习使用 / STUDY",time:"14:36",art:"desk",caption:"书本摊开，屏幕亮起。第七次解锁发生在四分钟内。"},
      {label:"休息浏览 / REST",time:"23:47",art:"bed",caption:"深夜枕边，最后一次点亮后，房间才真正安静。"}
    ]
  },
  earbuds:{
    theme:"被隔绝的世界",
    focus:"个体空间、独处、现实联系",
    content:[
      "一对小型发声装置，佩戴后会在人群中形成一层肉眼不可见的边界。未来研究员发现，它在家庭内部也会被使用——即使房间里没有别的声音。",
      "降噪功能被频繁开启。耳机不只是过滤噪音，它更像一个可随身携带的房间，让个体在公共空间中保留一小块属于自己的领地。"
    ],
    question:"为什么人们生活在人群之中，却经常需要创造一个与外界隔离的空间？",
    scenes:[
      {label:"公共交通 / TRANSIT",time:"07:54",art:"metro",caption:"车厢拥挤，所有人都在场，却没有人交谈。"},
      {label:"街道行走 / STREET",time:"18:22",art:"street",caption:"红灯前三十秒，城市在玻璃外被调成静音。"},
      {label:"独处听音乐 / SOLITUDE",time:"22:10",art:"alone",caption:"窗边的椅子，一段没有背景故事的音乐。"}
    ]
  },
  takeout:{
    theme:"便利背后的生活",
    focus:"即时消费、效率、生活过程",
    content:[
      "一次性纸质容器与塑料封膜构成了 2026 年最常见的餐食形态。从下单到送达平均只需二十八分钟，容器本身的使用时长却不到二十二分钟。",
      "食物完成了漫长的旅程，准备它的人只留下一个编号。未来研究员提出：当等待被压缩到极限，人们是否还保留着对食物与劳动的感知？"
    ],
    question:"当食物可以如此迅速地送到面前，人们是否还记得准备一顿饭、等待一顿饭的过程？",
    scenes:[
      {label:"外卖送达 / DELIVERY",time:"12:18",art:"delivery",caption:"穿过三个路口，保温箱里的热气维持着温度。"},
      {label:"打开餐盒 / OPEN",time:"12:41",art:"meal",caption:"工位上打开盖子，香气散开，又迅速冷却。"},
      {label:"餐后包装 / AFTER",time:"12:58",art:"discard",caption:"二十二分钟后，容器完成了它全部的一生。"}
    ]
  },
  photo:{
    theme:"被保存的瞬间",
    focus:"数字记忆、记录与真实体验",
    content:[
      "一张不会褪色的图像，存储在不可见的云端。2026 年平均每人每年拍摄一千余张照片，其中只有约一成会被再次打开。",
      "相册里充满相似的角度与重复的构图。未来研究员难以判断：这些图像究竟保存了记忆，还是替代了记忆形成的过程？"
    ],
    question:"当人们越来越擅长保存瞬间，是否也会忘记认真经历这些瞬间？",
    scenes:[
      {label:"拍摄瞬间 / CAPTURE",time:"19:06",art:"shoot",caption:"食物端上桌，先举起设备，再拿起筷子。"},
      {label:"翻阅照片 / REVIEW",time:"21:33",art:"browse",caption:"连续二十张几乎相同的黄昏，只有一张被停留。"},
      {label:"保存照片 / ARCHIVE",time:"22:15",art:"cloud",caption:"图像被上传到看不见的地方，文件名是一串数字。"}
    ]
  },
  letter:{
    theme:"缓慢的情感表达",
    focus:"即时通讯、深度交流、情感联系",
    content:[
      "一张折叠的纸，字迹有轻重和停顿。传递它需要两天，阅读只需要几分钟，但它会被保存二十年甚至更久。",
      "在拥有即时通讯的年代，人们仍然选择这种缓慢的方式。纸面上的犹豫与修改，是即时消息会自动抹去的部分。"
    ],
    question:"为什么这个时代的人们拥有即时通讯，却依然需要这样一种缓慢的表达方式？",
    scenes:[
      {label:"书写信件 / WRITE",time:"21:40",art:"write",caption:"台灯下，第一行字被反复改写。"},
      {label:"寄送信件 / SEND",time:"D+1 09:15",art:"send",caption:"信被投入邮筒，短暂地从世界上消失。"},
      {label:"阅读信件 / READ",time:"Y+3 16:20",art:"read",caption:"多年以后，抽屉深处的一张纸被重新展开。"}
    ]
  }
};

/* ------------------------------------------------------------
   TIME LENS / observation hotspots.
   Normalised 0–1 coordinates inside the vitrine. When the lens
   passes over a spot a short field note surfaces; discovering all
   spots in a scene gently unlocks the next scene.
   ------------------------------------------------------------ */
FAB.lensSpots = {
  phone:[
    [{x:.32,y:.40,t:"GESTURE / 08:14",d:"拇指在屏幕上重复上滑。没有人看窗外，车厢的晃动变成背景。"},
     {x:.68,y:.62,t:"SIGNAL / 08:19",d:"三条未读提示同时抵达。它们并不要求被读完，只要求被看见。"}],
    [{x:.40,y:.36,t:"DESK / 14:38",d:"书本摊开着，屏幕也亮着。第七次解锁发生在四分钟之内。"},
     {x:.64,y:.60,t:"LIGHT / 14:42",d:"屏幕的光落在纸页上，比窗外的日光更稳定，也更容易被跟随。"}],
    [{x:.36,y:.44,t:"BED / 23:48",d:"最后一次点亮发生在 pillow 上方。房间在熄灭后才真正安静。"},
     {x:.66,y:.58,t:"SILENCE / 23:51",d:"屏幕朝下放在枕边。设备仍可被唤醒，只是此刻没有人呼唤它。"}]
  ],
  earbuds:[
    [{x:.34,y:.42,t:"GLASS / 07:56",d:"车窗外的城市在移动，戴耳机的人没有说话。边界随身体一起移动。"},
     {x:.66,y:.58,t:"CROWD / 08:03",d:"所有人都在场，却没有人交谈。声音被调成了自己的房间。"}],
    [{x:.38,y:.38,t:"CROSSING / 18:24",d:"红灯前三十秒，脚步停下，节奏继续。街道被暂时静音。"},
     {x:.62,y:.62,t:"STREET / 18:27",d:"一声自行车铃穿过耳机传来。现实的音量总是比想象中低。"}],
    [{x:.42,y:.44,t:"CHAIR / 22:12",d:"窗边的椅子，一段没有背景故事的音乐。独处被安放在声音里。"},
     {x:.64,y:.60,t:"NIGHT / 22:20",d:"灯只开了一盏。耳机在这里不是隔绝，而是陪伴。"}]
  ],
  takeout:[
    [{x:.36,y:.46,t:"DOOR / 12:19",d:"门开了一条缝，保温箱里的热气短暂地进入走廊。"},
     {x:.66,y:.58,t:"LABEL / 12:21",d:"包装外侧印着精确到分钟的时间记录，准备它的人只留下编号。"}],
    [{x:.38,y:.40,t:"LID / 12:42",d:"盖子被掀开，香气散开。食物在几秒内从温度变成气味。"},
     {x:.64,y:.60,t:"DESK / 12:47",d:"工位上，餐盒旁边还亮着屏幕。吃饭与工作共享同一张桌面。"}],
    [{x:.40,y:.44,t:"EMPTY / 12:59",d:"二十二分钟后，容器完成了它全部的一生。"},
     {x:.63,y:.61,t:"FOLD / 13:02",d:"纸袋被折平，油渍留在纤维里。便利留下的是一张需要被丢弃的纸。"}]
  ],
  photo:[
    [{x:.34,y:.42,t:"LIFT / 19:07",d:"食物端上桌，先举起设备，再拿起筷子。"},
     {x:.66,y:.58,t:"FRAME / 19:09",d:"构图被反复调整。那一刻的光被保存，温度没有。"}],
    [{x:.38,y:.40,t:"SWIPE / 21:34",d:"连续二十张几乎相同的黄昏，只有一张被停留。"},
     {x:.64,y:.60,t:"PAUSE / 21:38",d:"手指停在一张没有人的照片上。记忆并不按文件排序。"}],
    [{x:.40,y:.44,t:"UPLOAD / 22:16",d:"图像被上传到看不见的地方。文件名是一串数字。"},
     {x:.65,y:.59,t:"CLOUD / 22:18",d:"存储无限，回看却稀有。保存变得容易，记住没有。"}]
  ],
  letter:[
    [{x:.36,y:.42,t:"INK / 21:41",d:"台灯下，第一行字被反复改写。墨迹深浅记录了犹豫。"},
     {x:.66,y:.58,t:"FOLD / 21:52",d:"纸被折成三折。 written 内容包括那些被涂掉又重写的开头。"}],
    [{x:.38,y:.40,t:"MAILBOX / D+1",d:"信被投入邮筒，短暂地从世界上消失。"},
     {x:.64,y:.60,t:"WAIT / D+1",d:"等待本身也是信息的一部分：它让表达变得更慎重。"}],
    [{x:.40,y:.44,t:"DRAWER / Y+3",d:"多年以后，抽屉深处的一张纸被重新展开。"},
     {x:.65,y:.59,t:"READ / Y+3",d:"字迹没有褪色。被认真写过的话，仍然能被认真读完。"}]
  ]
};

FAB.novaDefault = "我读到了你的观察。你并没有急着给出结论，而是先把自己的犹豫保留下来——这本身就是一种研究。社会总在催促我们更快判断，但理解生活往往需要慢一点。也许下一步不是改变什么，而是继续记录：在接下来的三天里，留意一个反复出现、却从未被你说出口的瞬间。";

FAB.novaIntro = "已读取你的《2026年当代人类生活观察报告》。我不会评价你的生活方式，只想和你一起把它看得更清楚一些。我先提炼了你报告中的一个关键词：";

/* ============================================================
   PHASE 3 — OBSERVATION OF HUMAN LIFE
   Five side-by-side contrasts. Neither state is presented as
   "correct": each is a different way of inhabiting 2026.
   ============================================================ */
FAB.observation = {
  title:"重新观察 2026 年的生活",
  en:"OBSERVATION OF HUMAN LIFE",
  intro:"同一件物品，可以通向两种完全不同的生活。下面的每一组对照都来自真实的 2026 年——它们不是对错题，只是两种不同的时间使用方式。请慢慢看完，再决定哪一种更接近你。",
  insight:{
    kicker:"TRANSITION / 03 → 04",
    lines:[
      "这些物品记录了一个时代，",
      "也记录了无数普通人的生活。"
    ],
    lines2:[
      "但研究并不应该只停留在发现问题。",
      "如果生活还有其他可能，",
      "你希望重新找回什么？"
    ],
    button:"继续研究"
  },
  pairs:[
    {
      id:"phone", num:"01", cn:"智能手机", en:"MOBILE DEVICE",
      theme:"信息洪流中的人", focus:"信息过载 / 注意力 / 即时回应",
      states:[
        {
          key:"a", tag:"STATE A", cn:"信息不断涌入的生活", en:"A LIFE OF INCOMING INFORMATION",
          caption:"通知比念头先到达。一天被切成许多等待回应的片段。",
          desc:"车厢启动时，屏幕同时亮起三条消息。人们并没有主动寻找这些信息——它们自己来了。通勤、会议、睡前的间隙被反复调用，安静变成偶尔发生的意外。",
          art:"info-flood"
        },
        {
          key:"b", tag:"STATE B", cn:"主动选择信息的生活", en:"A LIFE OF CHOSEN INFORMATION",
          caption:"先决定要看什么，再打开那块屏幕。",
          desc:"有人关闭了大部分提醒，只保留固定的查看时段。信息依然充沛，但进入视野的时机由自己决定。空白不再等待被填满，而是一段完整的时间。",
          art:"info-choose"
        }
      ],
      observation:"未来考古学家注意到，这块面板在 2026 年几乎从不休眠。它既是被使用的工具，也是被等待的对象——屏幕亮起的次数远多于真正阅读的次数。两种生活共享同一件物品，区别在于：是谁决定了它亮起的时刻。",
      question:"随时可以获得信息，与主动选择接收信息，哪一种更接近你想要的生活？",
      reflection:"随时可以获得答案，是否也让我们更难拥有一段属于自己的时间？"
    },
    {
      id:"earbuds", num:"02", cn:"耳机", en:"PERSONAL AUDIO",
      theme:"被隔绝的世界", focus:"个体空间 / 独处 / 现实联系",
      states:[
        {
          key:"a", tag:"STATE A", cn:"沉浸在个人声音空间", en:"A PRIVATE SOUND SPACE",
          caption:"城市在玻璃外被调成静音，脚步声被节奏取代。",
          desc:"戴上耳机后，周围的一切仍在发生，却像隔了一层透明的墙。这是一个可以随身携带的房间，让拥挤车厢里的独处成为可能，也让一段普通的路变成自己的记忆。",
          art:"sound-bubble"
        },
        {
          key:"b", tag:"STATE B", cn:"留意周围环境的生活", en:"A LIFE THAT LISTENS AROUND",
          caption:"摘下耳机后，风声、对话和脚步重新回到耳朵里。",
          desc:"不用背景音填满每一段空白。听见邻座的话音、路口的自行车铃、雨落在檐上的声音，意识到自己确实身处某个具体的地方，而不是一段被配乐的镜头。",
          art:"sound-open"
        }
      ],
      observation:"这件物品的边界是看不见的。未来研究员发现，它在家中也会被戴上——即使房间里没有别的声音。这说明它隔绝的未必是噪音，而是一种被打扰的可能。边界本身没有好坏，关键在于它是被选择，还是被默认。",
      question:"隔离与开放，哪一种让你更接近自己，又或者你需要两者交替出现？",
      reflection:"拥有自己的声音空间，是否也让我们错过了周围正在发生的事？"
    },
    {
      id:"takeout", num:"03", cn:"外卖包装", en:"DISPOSABLE MEAL CONTAINER",
      theme:"便利背后的生活", focus:"即时消费 / 效率 / 生活过程",
      states:[
        {
          key:"a", tag:"STATE A", cn:"快速获得食物", en:"FOOD, DELIVERED QUICKLY",
          caption:"二十八分钟，食物从远处抵达桌面。",
          desc:"选择、下单、支付在几分钟内完成。等待被压缩到最短，食物到达时仍然温热。准备它的人只留下一个编号，而这段旅程被完整地记录在包装外侧。",
          art:"fast-food"
        },
        {
          key:"b", tag:"STATE B", cn:"亲自准备和共同用餐", en:"COOKING AND EATING TOGETHER",
          caption:"洗、切、煮，然后等所有人坐下。",
          desc:"一顿饭需要二十分钟的准备和更长的等待。过程里有气味、声音和交谈。食物不只是最后那个结果，也是一段可以被共同经历的时间。",
          art:"slow-meal"
        }
      ],
      observation:"包装上的时间记录精确到分钟，而它自身的使用寿命不到二十二分钟。未来研究员由此推断：2026 年的人重视效率，却未必把省下来的时间留给了自己——那些时间常常被下一段工作继续占用。便利与过程并不是对立的，只是占用的时间不同。",
      question:"当食物可以如此迅速地送到面前，人们是否还记得准备一顿饭、等待一顿饭的过程？",
      reflection:"便利让生活变得简单，但我们是否也忽略了一些过程？"
    },
    {
      id:"photo", num:"04", cn:"照片", en:"DIGITAL IMAGE",
      theme:"被保存的瞬间", focus:"数字记忆 / 记录 / 真实体验",
      states:[
        {
          key:"a", tag:"STATE A", cn:"不断记录瞬间", en:"CAPTURING EVERY MOMENT",
          caption:"食物端上桌，先举起设备，再拿起筷子。",
          desc:"相册里充满连续几十张相似的画面。记录几乎不费力，于是每一次经历都先被转译成一张可以保存的图像。照片不会褪色，但它们很难说明那一天究竟发生了什么。",
          art:"capture-many"
        },
        {
          key:"b", tag:"STATE B", cn:"专注体验当下", en:"BEING PRESENT",
          caption:"设备留在口袋里，光线和味道自己留下来。",
          desc:"没有拍照的那顿饭，反而更容易被记住。注意力完整地停留在眼前，记忆依靠气味、温度和对话保存，而不是依靠一个文件名。",
          art:"present-moment"
        }
      ],
      observation:"相册里有三千张相似的图像：同一张桌子、同一道菜、同一个角度。未来研究员无法判断这些图像究竟保存了记忆，还是替代了记忆形成的过程。记录与经历可以同时发生，但注意力只有一份。",
      question:"当人们越来越擅长保存瞬间，是否也会忘记认真经历这些瞬间？",
      reflection:"记录下来的瞬间，是否等于真正经历过的生活？"
    },
    {
      id:"letter", num:"05", cn:"手写信", en:"HANDWRITTEN LETTER",
      theme:"缓慢的情感表达", focus:"即时通讯 / 深度交流 / 情感联系",
      states:[
        {
          key:"a", tag:"STATE A", cn:"快速发送消息", en:"MESSAGES IN AN INSTANT",
          caption:"输入、发送、已读，三秒钟完成一次交流。",
          desc:"消息可以瞬间抵达，也可以瞬间撤回。交流变得频繁而轻，一天里说了很多话，却很少有一句被认真想过。重要的内容常常停在输入框里，没有被发出。",
          art:"quick-message"
        },
        {
          key:"b", tag:"STATE B", cn:"认真倾听与深度交流", en:"LISTENING, AT LENGTH",
          caption:"一封信要等两天，一句话要说很久才说出口。",
          desc:"纸上的犹豫和修改是慢的证据。等待让表达变得更慎重，也让收到的人知道：这段话被认真想过。面对面的交谈也是如此——不被打断，本身就是一种郑重。",
          art:"deep-talk"
        }
      ],
      observation:"在拥有即时通讯的年代，人们依然保留着这种缓慢的方式。纸面上的涂改与墨迹深浅，是即时消息会自动抹去的部分。未来研究员推测：速度解决了抵达的问题，却没有解决被理解的问题。",
      question:"为什么这个时代的人们拥有即时通讯，却依然需要这样一种缓慢的表达方式？",
      reflection:"我们可以随时联系彼此，却是否真正理解彼此？"
    }
  ]
};

/* ---------------------------------------------------------------
   V11.1 — five-position life observation. Each pair owns its own
   wording for -2 / -1 / 0 / +1 / +2. Zero is a real answer, not a
   missing value; the neutral state is authored, not a placeholder.
   --------------------------------------------------------------- */
(function () {
  var DEGREE_TEXT = {
    phone: {
      between: {
        key: "mid", tag: "STATE 0", cn: "在涌入与选择之间",
        en: "BETWEEN INCOMING AND CHOSEN",
        caption: "信息还在，但查看的时机偶尔由自己决定。",
        desc: "有些人保留提醒，也为自己设下几段不查看屏幕的时间。生活并不固定在某一端，而是在被吸引与主动安排之间反复调整。"
      },
      degrees: [
        "我明显更认同「信息不断涌入」：我已经习惯随时被提醒，很难想象完全由自己安排查看时机。",
        "我有些偏向持续在线，虽然偶尔也希望屏幕少亮几次。",
        "我觉得两种情况都有可能：有时需要即时回应，有时又想自己决定什么时候看。",
        "我更倾向主动选择信息，只是还做不到完全固定查看时段。",
        "我明显更认同「主动选择信息」：空白不该等待被填满，而是一段完整的时间。"
      ]
    },
    earbuds: {
      between: {
        key: "mid", tag: "STATE 0", cn: "在边界与开放之间",
        en: "BETWEEN BOUNDARY AND OPENNESS",
        caption: "有时戴上耳机，有时让环境自己进来。",
        desc: "边界并非一直存在才有效。有人按路程和心情切换：需要恢复时隔开声音，需要在场时重新听见风声、对话与铃声。"
      },
      degrees: [
        "我明显更认同私人声音空间：我需要这层可携带的边界来恢复感受力。",
        "我有些偏向戴上耳机，但也会担心错过周围正在发生的事。",
        "我觉得两者都需要：有时隔开世界，有时重新听见它。",
        "我更倾向留意环境，只是仍然舍不得完全放弃自己的声音空间。",
        "我明显更认同开放地听：我想确认自己身处具体的地方，而不是一段被配乐的镜头。"
      ]
    },
    takeout: {
      between: {
        key: "mid", tag: "STATE 0", cn: "在便利与过程之间",
        en: "BETWEEN CONVENIENCE AND PROCESS",
        caption: "接受送达的便利，也为偶尔的等待留出位置。",
        desc: "便利并不必然意味着省略生活。有人把送达当作工作日的选择，把一次完整的准备与共同用餐留给周末——差别在于时间最终去了哪里。"
      },
      degrees: [
        "我明显更认同快速送达：效率对我很重要，省下的时间我不愿再用来做饭。",
        "我偏向便利，但也隐约觉得准备的过程被省略得太快。",
        "我觉得便利与过程各有价值，关键是省下来的时间最终去了哪里。",
        "我更想认真吃一顿饭，只是很难每周都做到。",
        "我明显更认同亲自准备和共同用餐：过程本身就是值得经历的时间。"
      ]
    },
    photo: {
      between: {
        key: "mid", tag: "STATE 0", cn: "在记录与经历之间",
        en: "BETWEEN CAPTURING AND BEING",
        caption: "先停一会儿，再决定要不要举起设备。",
        desc: "记录与经历可以同时发生，但注意力只有一份。有人在拍之前先写下光线、温度或一句话，让那一刻不只留下一个文件名。"
      },
      degrees: [
        "我明显更认同持续记录：如果没拍下来，我总觉得那一刻没有被留下。",
        "我偏向先拍下来，但也发现相册里相似的画面越来越多。",
        "我觉得记录与经历可以同时发生，只是注意力只有一份。",
        "我更想先待在当下，不过偶尔还是会想拍一张。",
        "我明显更认同专注体验：气味、光线和对话比文件名更能留住那一天。"
      ]
    },
    letter: {
      between: {
        key: "mid", tag: "STATE 0", cn: "在即时与慎重之间",
        en: "BETWEEN INSTANT AND DELIBERATE",
        caption: "消息可以立刻发送，重要的话仍会多想一会儿。",
        desc: "速度与慎重并不冲突。有人用即时消息保持联系，却把真正重要的表达留到不被打断的时候——慢的不是媒介，而是愿意为对方留出完整注意。"
      },
      degrees: [
        "我明显更认同即时消息：快速抵达本身就很珍贵。",
        "我偏向即时沟通，但重要的话也确实常常留在输入框里。",
        "我觉得速度与慎重并不冲突，取决于这段话有多重要。",
        "我更希望重要的话被认真说完，不一定非要写一封信。",
        "我明显更认同缓慢而完整的表达：不被打断本身就是一种郑重。"
      ]
    }
  };
  FAB.observation.pairs.forEach(function (p) {
    var d = DEGREE_TEXT[p.id];
    if (!d) return;
    p.between = d.between;
    p.degrees = d.degrees;
  });
})();
