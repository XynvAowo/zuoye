/* ============================================================
   FAB / V4 — story engine, NOVA portrait, narrative content
   ------------------------------------------------------------
   This file adds a new narrative layer without replacing the
   existing artifact data, model loader, report state or exports.
   ============================================================ */
(function(){
  "use strict";
  var FAB = window.FAB || (window.FAB = {});

  function esc(s){
    return String(s==null?"":s).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }

  /* ----------------------------------------------------------
     01 / Artifact misreadings — the future researcher's first take
     ---------------------------------------------------------- */
  var ARTIFACT_NOTES = {
    phone:"初判：一种便携式计时兼导航装置。疑点：它同时被用作记忆容器、社交入口与注意力分配器。",
    earbuds:"初判：个人声场隔离器。疑点：佩戴者在没有噪音的环境中也会戴上它。",
    takeout:"初判：一次性进食容器。疑点：它记录了精确抵达时间，却没有记录制作它的人。",
    photo:"初判：高容量图像存储物。疑点：拍摄频率极高，回看率却很低。",
    letter:"初判：低效率文字传输介质。疑点：它被保存的时间，远远超过传递所需的时间。"
  };

  var ARTIFACT_QUESTIONS = {
    phone:"如果它能保存一切，为什么我们仍然会错过生活？",
    earbuds:"当声音被隔开，人是回到了自己，还是离开了现场？",
    takeout:"便利节省下来的时间，最后去了哪里？",
    photo:"被留下的画面，是否等于被经历过的生活？",
    letter:"为什么一种更慢的方式，反而保存得更久？"
  };

  var LENS_FEEDBACK = {
    phone:[
      ["注意看画面右侧。","这个人已经拿起手机很久了。你觉得他是在等待什么？"],
      ["我记录到一个重复动作。","同样的滑动出现了十一次。它也许不是阅读，而是一种安顿自己的方式。"],
      ["屏幕熄灭之后，车厢仍在移动。","有意思。真正停止的似乎不是信息，而是这个人看向窗外的动作。"]
    ],
    earbuds:[
      ["注意两个人之间的距离。","他们坐在同一空间里，却各自拥有完整的声场。"],
      ["我再问一次：这是隔离，还是保护？","如果边界可以随身携带，独处就不再需要一个房间。"],
      ["摘下耳机的一刻，环境回来了。","你觉得这种回来，是打扰，还是重新在场？"]
    ],
    takeout:[
      ["包装上只有时间，没有名字。","效率把许多人的劳动压缩成一个送达数字。"],
      ["注意这只手。","它完成了最后一段路程，却几乎不出现在这份记录里。"],
      ["热气正在散开。","一顿饭结束得很快，可它本来可以是一段时间。"]
    ],
    photo:[
      ["先举起的是手机，不是筷子。","记录发生在体验之前，这个顺序值得记住。"],
      ["二十张黄昏几乎一样。","它们证明那一刻被保存了，却没能说明那一刻是什么感觉。"],
      ["这张照片里没有人。","也许最想留下的，正是当时没有进入画面的东西。"]
    ],
    letter:[
      ["第一行被重写了三次。","这些犹豫是即时通讯会立刻抹去的部分。"],
      ["信离开手之后，有一段无人看见的时间。","等待本身也是信息。你同意吗？"],
      ["多年后再次展开，纸痕仍在。","物品比发送它的人更耐久，这让我有些困惑。"]
    ]
  };

  /* ----------------------------------------------------------
     02 / NOVA portrait — one consistent character, eight states
     The SVG is authored, not randomly generated: same face,
     same coat, same archive badge; only gaze/posture change.
     ---------------------------------------------------------- */
  var MOUTHS = {
    calm:'M188 280 Q210 290 232 280',
    thinking:'M193 284 Q210 286 227 281',
    curious:'M187 278 Q210 294 233 278',
    puzzled:'M194 283 Q207 278 226 284',
    focused:'M191 282 Q210 286 229 282',
    acknowledge:'M186 278 Q210 295 234 278',
    reflective:'M193 286 Q210 282 227 286',
    farewell:'M190 281 Q210 291 230 281'
  };

  function novaPortrait(emotion){
    var e = emotion||"calm";
    var mouth = MOUTHS[e]||MOUTHS.calm;
    return `<div class="v4-nova-portrait nova-emotion-${esc(e)}" aria-label="NOVA ${esc(e)} state">
    <svg viewBox="0 0 420 620" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="nvCoat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#D5D9D6"/><stop offset="1" stop-color="#A9C5C2"/>
        </linearGradient>
        <linearGradient id="nvSkin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#F0D8C8"/><stop offset="1" stop-color="#DCC0AC"/>
        </linearGradient>
        <clipPath id="nvHeadClip"><ellipse cx="210" cy="210" rx="72" ry="86"/></clipPath>
      </defs>
      <g opacity=".34" stroke="#779BA0" fill="none">
        <circle cx="210" cy="242" r="170" stroke-width=".7"/>
        <circle cx="210" cy="242" r="128" stroke-width=".5" stroke-dasharray="4 7"/>
        <path d="M34 242H386M210 42V442" stroke-width=".5"/>
      </g>
      <!-- torso / archive work coat -->
      <path d="M72 620 C80 478 128 410 174 392 L246 392 C294 410 340 478 348 620 Z" fill="url(#nvCoat)" stroke="#343B3D" stroke-width="1.2"/>
      <path d="M174 392 L210 474 L246 392 L228 380 L210 404 L192 380 Z" fill="#F2F0E9" stroke="#343B3D" stroke-width="1"/>
      <path d="M210 474 L196 620 M210 474 L224 620" stroke="#343B3D" stroke-width=".8" opacity=".5"/>
      <path d="M270 470 L305 470 L305 512 L270 512 Z" fill="#F2F0E9" stroke="#343B3D" stroke-width=".8"/>
      <text x="278" y="488" font-size="8" fill="#343B3D" font-family="monospace">NOVA</text>
      <path d="M278 496 H298" stroke="#C58A63" stroke-width="1.4"/>
      <!-- neck -->
      <path d="M188 330 H232 V392 H188 Z" fill="url(#nvSkin)" stroke="#343B3D" stroke-width="1"/>
      <!-- head group: expression changes are subtle -->
      <g class="nv-head">
        <ellipse cx="210" cy="210" rx="72" ry="86" fill="url(#nvSkin)" stroke="#343B3D" stroke-width="1.1"/>
        <path d="M138 194 C138 112 176 84 212 84 C258 84 282 126 282 190 C270 168 261 148 246 138 C226 158 184 164 148 152 C142 166 139 180 138 194 Z" fill="#343B3D"/>
        <path d="M142 148 C160 124 190 112 212 112 C244 112 268 136 278 166" fill="none" stroke="#171D20" stroke-width="3" opacity=".4"/>
        <g clip-path="url(#nvHeadClip)">
          <path d="M154 182 C170 172 188 172 202 180" fill="none" stroke="#779BA0" stroke-width=".6" opacity=".35"/>
          <path d="M218 180 C234 172 250 174 264 184" fill="none" stroke="#779BA0" stroke-width=".6" opacity=".35"/>
        </g>
        <!-- brows -->
        <path class="nv-brow left" d="M171 190 L199 185" stroke="#343B3D" stroke-width="3" stroke-linecap="round"/>
        <path class="nv-brow right" d="M221 185 L249 190" stroke="#343B3D" stroke-width="3" stroke-linecap="round"/>
        <!-- eyes -->
        <g class="nv-eye left">
          <ellipse cx="185" cy="208" rx="13" ry="7" fill="#F2F0E9" stroke="#343B3D" stroke-width="1"/>
          <circle cx="187" cy="208" r="3.4" fill="#343B3D"/>
          <circle cx="188" cy="207" r="1" fill="#F2F0E9"/>
        </g>
        <g class="nv-eye right">
          <ellipse cx="235" cy="208" rx="13" ry="7" fill="#F2F0E9" stroke="#343B3D" stroke-width="1"/>
          <circle cx="237" cy="208" r="3.4" fill="#343B3D"/>
          <circle cx="238" cy="207" r="1" fill="#F2F0E9"/>
        </g>
        <path d="M210 214 L205 244 L216 246" fill="none" stroke="#343B3D" stroke-width="1" opacity=".55"/>
        <path class="nv-mouth" d="${mouth}" fill="none" stroke="#9C6B58" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M158 250 C176 260 190 260 202 254" fill="none" stroke="#C58A63" stroke-width=".6" opacity=".45"/>
        <path d="M218 254 C232 260 246 258 262 250" fill="none" stroke="#C58A63" stroke-width=".6" opacity=".45"/>
      </g>
      <g fill="none" stroke="#C58A63" stroke-width="1" opacity=".7">
        <path d="M30 620 H390"/><path d="M30 612 V628 M390 612 V628"/>
      </g>
    </svg>
    <span class="v4-nova-tag">NOVA / FUTURE ARCHAEOLOGY BUREAU / ASSISTANT RESEARCHER</span>
    <span class="v4-nova-emotion">STATE · ${esc(e).toUpperCase()}</span>
    </div>`;
  }

  /* ----------------------------------------------------------
     03 / Story engine — six acts, meaningful branches
     ---------------------------------------------------------- */
  var ACTS = [
    {n:1,title:"研究任务结束",en:"ARRIVAL",scene:"briefing",emotion:"calm"},
    {n:2,title:"建立交流",en:"CONTACT",scene:"report",emotion:"focused"},
    {n:3,title:"观点碰撞",en:"COLLISION",scene:"collision",emotion:"curious"},
    {n:4,title:"理解与变化",en:"SHIFT",scene:"understanding",emotion:"reflective"},
    {n:5,title:"共同完成研究",en:"CO-AUTHOR",scene:"conclusion",emotion:"acknowledge"},
    {n:6,title:"研究结束",en:"FAREWELL",scene:"farewell",emotion:"farewell"}
  ];

  var CLOSING = [
    "这次研究让我明白，物品能够留下一个时代的痕迹，却无法代替那个时代的人讲述自己的生活。",
    "谢谢你让我看见了这些资料之外的东西。",
    "我们研究过去，是为了重新理解现在。"
  ].join("\n");

  function defaultStory(){
    return {
      act:1,
      phase:"arrival",
      stance:null,
      branch:null,
      turn:0,
      emotion:"calm",
      scene:"briefing",
      viewedHistory:false,
      conclusionReady:false
    };
  }

  function stanceOf(text){
    var s=String(text||"");
    if(/两者都|都重要|平衡|取决于|既.*也|同时.*也/.test(s)) return "both";
    var hasRecord=/记录|保存|拍|照片|留住|留下|存档|记忆|重要/.test(s);
    var hasExperience=/影响|替代|忽略|错过|当下|体验|经历|感受|分心|没有注意/.test(s);
    if(hasRecord&&hasExperience) return "both";
    if(hasRecord) return "record";
    if(hasExperience) return "experience";
    if(/不清楚|没想|不知道|说不清|不确定|也许|可能/.test(s)) return "unclear";
    return "other";
  }

  function echoOf(state){
    var r=(state&&state.report)||{};
    var raw=[r.observation,r.thinking,r.future,r.question]
      .filter(function(v){return v&&String(v).trim();})[0]||"";
    var piece=String(raw).split(/[。！？!?；;\n]+/).filter(function(s){return s.trim().length>4;})[0]||raw;
    piece=String(piece).replace(/^[\s—·:：-]+/,"");
    return piece.length>42?piece.slice(0,42)+"…":piece;
  }

  function preferredArtifact(state){
    var found=FAB.novaEngine&&FAB.novaEngine.detect?FAB.novaEngine.detect(state):null;
    return found&&found.artifact?found.artifact:null;
  }

  function choicesFor(act,story){
    if(act===2) return [
      {v:"我经常会有这种感觉。",b:"experience",n:"A"},
      {v:"我认为记录本身没有问题。",b:"record",n:"B"},
      {v:"我还没有想清楚。",b:"unclear",n:"C"}
    ];
    if(act===3) return [
      {v:"是，记录有时会替代体验。",b:"experience",n:"A"},
      {v:"不，记录只是工具，问题在人。",b:"record",n:"B"},
      {v:"也许取决于人怎样使用记录。",b:"both",n:"C"}
    ];
    if(act===4) return [
      {v:"我对时间的感觉，是你无法从物品中读出的。",b:"time",n:"A"},
      {v:"我和别人之间的关系，不只存在于消息里。",b:"people",n:"B"},
      {v:"我说不清，但它确实存在。",b:"unclear",n:"C"}
    ];
    return [];
  }

  function keyPoints(state,story){
    var a=preferredArtifact(state);
    var dirs=(FAB.directions||[]).filter(function(d){return (state.directions||[]).indexOf(d.key)>-1;});
    var stanceText={
      record:"你认为记录本身重要，它帮助人们保存生活。",
      experience:"你认为记录有时会改变甚至替代真实体验。",
      both:"你认为记录与体验并非对立，关键在于使用它们的方式。",
      unclear:"你暂时保留犹豫，不愿把复杂的感受过早整理成结论。",
      other:"你提供了自己的例子，我们把它作为这条线索的补充。"
    }[story.stance]||"你保留了自己的判断。";
    return [
      {n:"01",text:"来自你的报告：「"+echoOf(state)+"」"},
      {n:"02",text:stanceText},
      {n:"03",text:a?"我们反复回到「"+a.cn+"」所指向的日常经验。":"我们没有把研究固定在单件物品上，而是看见了生活的许多侧面。"},
      {n:"04",text:dirs.length?"你选择的方向是："+dirs.map(function(d){return d.cn;}).join("、")+"。":"你没有指定方向，这让结论更贴近你自己的语言。"}
    ];
  }

  function arrivalText(){
    return "你终于完成了全部观察。我刚刚重新整理了这五件文物的资料……不过，有一个问题我一直没能弄明白。\n我能描述它们的结构，也能统计它们被使用的次数。但我仍然不知道，它们究竟怎样参与了你的生活。";
  }

  function reportText(ctx){
    var echo=ctx.echo||"你在报告里留下了一段还没有完成的观察";
    return "你在报告里提到[[ "+echo+" ]]。\n如果这不是一个临时判断，而是一种持续了很久的感觉——它是从什么时候开始的？";
  }

  function collisionText(story){
    var lead={
      record:"你把记录看成一种保存生活的方式。可我也注意到，你说自己常常在保存之后，仍然觉得那个瞬间离开了。",
      experience:"你说出了我最难判断的部分：记录越完整，体验却未必更清晰。",
      both:"你不愿把记录和体验简单对立。也许真正的问题不是要不要记录，而是记录发生在体验之前还是之后。",
      unclear:"你保留了犹豫。这比一个确定的答案更接近研究——我们还没有把这件事整理完。",
      other:"你的回答里有一个我没有预料到的方向，我先把它放在这里，不急着归类。"
    }[story.stance]||"我记下了你的回答。";
    return lead+"\n如果一张照片能够保存一个瞬间，它是否也可能让人误以为自己已经充分体验了那个瞬间？";
  }

  function understandingText(story){
    var detail={
      time:"时间。物品能记录持续多久，却无法记录一段等待在心里有多长。",
      people:"关系。消息可以保存往来，却无法证明有人完整地在场。",
      unclear:"你说不清的那部分。它存在于你的判断之前，所以很难被我直接读取。",
      record:"你坚持记录的价值。也许我需要修正：问题不在记录，而在记录与在场之间的距离。",
      experience:"你提醒我，体验不能被压缩成可检索的数据。这一点我过去确实忽略了。",
      both:"你让两者之间出现了新的关系：记录不是体验的替代，而是体验之后的一次回望。",
      other:"你给出的例子让我意识到，物品之外还有一层只有使用者才知道的语境。"
    }[story.branch||story.stance]||"你说不清的那部分。";
    return "我研究过很多时代的物品，却很少有机会知道使用它们的人当时在想什么。\n你的回答让我修正了一个判断：我一直在寻找物品的用途，却忽略了使用它的人。\n如果只能留下你刚才说的一样东西——"+detail+"——你会把它放进档案吗？";
  }

  function conclusionText(){
    return "我想把我们已经确认过的东西整理出来。先由你确认：哪些话确实属于你，哪些只是我的分析。\n确认之后，我会再给出三条可以马上尝试的行动。它们只是提议，决定权始终在你。";
  }

  function askBack(act){
    return [
      "我先停在这里。刚才那句话对你来说，最容易引起疑问的是哪一部分？",
      "我意识到我用了太多分析性的语言。换一种说法：这件事在你的普通一天里，具体发生在什么时候？",
      "我可以修正刚才的判断，但先听你补充。你愿意从哪个细节开始？"
    ][(act||1)%3];
  }

  function emotionFor(act,story,mode){
    if(act===1) return "calm";
    if(act===2) return "focused";
    if(act===3){
      if(mode==="choice") return {record:"curious",experience:"reflective",both:"acknowledge",unclear:"puzzled"}[story.stance]||"curious";
      return story.stance==="unclear"?"puzzled":"curious";
    }
    if(act===4) return "reflective";
    if(act===5) return "acknowledge";
    if(act===6) return "farewell";
    if(mode==="ask") return "thinking";
    return "calm";
  }

  function sceneFor(act){
    return (ACTS[act-1]||ACTS[0]).scene;
  }

  function advance(story,act,mode){
    story.act=act;
    story.phase=(ACTS[act-1]||ACTS[0]).en.toLowerCase();
    story.scene=sceneFor(act);
    story.turn++;
    story.mode=mode||"reply";
    story.emotion=emotionFor(act,story,mode);
    return story;
  }

  var storyEngine={
    ACTS:ACTS,
    CLOSING:CLOSING,
    default:defaultStory,
    echoOf:echoOf,
    stanceOf:stanceOf,
    keyPoints:keyPoints,
    choicesFor:choicesFor,
    sceneFor:sceneFor,
    arrivalText:arrivalText,
    reportText:reportText,
    collisionText:collisionText,
    understandingText:understandingText,
    conclusionText:conclusionText,
    askBack:askBack,
    emotionFor:emotionFor,
    advance:advance,
    lensFeedback:function(id,sceneIdx,spotIdx){
      var list=LENS_FEEDBACK[id]||[["观察中。","这里出现了一个值得记录的细节。"]];
      return list[sceneIdx%list.length]||list[0];
    },
    artifactNote:function(id){return ARTIFACT_NOTES[id]||"初判：日常物品。疑点：使用痕迹比结构本身更有研究价值。";},
    artifactQuestion:function(id){return ARTIFACT_QUESTIONS[id]||"这件物品如何参与了你的生活？";},
    conclusion:function(state,story){
      var a=preferredArtifact(state);
      var userOpinion={
        record:"你认为记录帮助人们保存生活，即使它有时让人停下来。",
        experience:"你认为记录会改变体验，甚至让人误以为自己已经经历了那一刻。",
        both:"你认为记录与体验并非对立，关键是它们发生的顺序与使用方式。",
        unclear:"你暂时保留犹豫，不愿过早把复杂的感受整理成结论。",
        other:"你给出了一个来自自己生活的具体例子。"
      }[story.stance]||"你保留了自己的判断。";
      return {
        observation:"【你的原始观察】"+(echoOf(state)||"你在报告中留下了一段观察")+"。",
        clarified:"【对话中逐渐明确的】"+userOpinion,
        thinking:"【你产生的新思考】我们讨论过：物品能留下痕迹，却不能代替使用它的人讲述生活。这个问题仍然向你开放。",
        question:"【仍然存在的疑问】"+(a?a.question:"当记录越来越容易，我们怎样确认自己真正经历过什么？"),
        action:"【你愿意尝试的行动】"+(a?LENS_FEEDBACK[a.id][0][1]:"让一个自动发生的动作重新经过你的决定。"),
        credit:"【归属说明】前半部分来自你的报告与对话；分析方向由 NOVA 提出，最终判断属于你。"
      };
    }
  };

  FAB.v4 = {
    esc:esc,
    artifactNotes:ARTIFACT_NOTES,
    artifactQuestions:ARTIFACT_QUESTIONS,
    artifactNote:function(id){return storyEngine.artifactNote(id);},
    artifactQuestion:function(id){return storyEngine.artifactQuestion(id);},
    lensFeedback:LENS_FEEDBACK,
    novaPortrait:novaPortrait,
    story:storyEngine
  };
})();
