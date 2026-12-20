/* ============================================================
   FAB / V5 — PAINTED ARCHIVE NARRATIVE
   ------------------------------------------------------------
   NOVA is a human researcher from a future era, not an assistant
   program. One authored portrait, eight expressions, five
   investigation chapters. Loads before app.js; no stack changes.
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
     01 / ONE FACE, EIGHT STATES
     The geometry, hair, coat and badge are fixed. Only gaze,
     brow, mouth and head posture move — never a new character.
     ---------------------------------------------------------- */
  var MOUTH = {
    calm:'M186 276 Q210 287 234 276',
    thinking:'M193 281 Q210 284 227 279',
    curious:'M184 275 Q210 293 236 275',
    puzzled:'M192 282 Q206 276 228 284',
    focused:'M189 280 Q210 285 231 280',
    acknowledge:'M184 274 Q210 294 236 274',
    reflective:'M192 285 Q210 281 228 285',
    farewell:'M188 280 Q210 289 232 280'
  };

  function portrait(emotion){
    var e = emotion||"calm";
    var mouth = MOUTH[e]||MOUTH.calm;
    return `<div class="v5-portrait nova-emotion-${esc(e)}" role="img" aria-label="NOVA，未来考古局研究员，${esc(e)}状态">
      <svg viewBox="0 0 420 620" aria-hidden="true">
        <defs>
          <filter id="nv5Oil" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.028 0.052" numOctaves="3" seed="17" result="grain"/>
            <feDisplacementMap in="SourceGraphic" in2="grain" scale="5.6" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
          <filter id="nv5Soft" x="-5%" y="-5%" width="110%" height="110%">
            <feGaussianBlur stdDeviation="1.1"/>
          </filter>
          <linearGradient id="nv5Coat" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#C8D0CB"/><stop offset=".52" stop-color="#7C9E9A"/><stop offset="1" stop-color="#303A37"/>
          </linearGradient>
          <linearGradient id="nv5Skin" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stop-color="#E8D3C2"/><stop offset=".6" stop-color="#D4B49E"/><stop offset="1" stop-color="#895C50"/>
          </linearGradient>
          <linearGradient id="nv5Hair" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#303A37"/><stop offset="1" stop-color="#202825"/>
          </linearGradient>
          <clipPath id="nv5Head"><ellipse cx="210" cy="212" rx="71" ry="85"/></clipPath>
        </defs>

        <!-- painted ground: irregular strokes, not a circle icon -->
        <g opacity=".4" filter="url(#nv5Soft)">
          <path d="M46 568 C30 430 78 296 154 214 C196 168 254 162 302 206 C362 260 390 402 374 568 Z" fill="#DCE2DC"/>
          <path d="M70 548 C58 410 104 306 168 244 C206 206 258 210 296 254 C338 302 362 428 350 548 Z" fill="#C8D0CB" opacity=".7"/>
        </g>
        <g opacity=".24" stroke="#895C50" fill="none" stroke-linecap="round">
          <path d="M84 470 C118 438 120 388 104 350" stroke-width="7"/>
          <path d="M336 500 C310 452 316 396 338 358" stroke-width="5"/>
          <path d="M58 560 H364" stroke-width="3"/>
        </g>

        <!-- coat and shoulders: identical in every state -->
        <g filter="url(#nv5Oil)">
          <path d="M64 620 C72 486 118 414 172 392 L248 392 C302 414 348 486 356 620 Z" fill="url(#nv5Coat)" stroke="#303A37" stroke-width="1.4"/>
          <path d="M172 392 L210 478 L248 392 L230 380 L210 406 L190 380 Z" fill="#F1EFE8" stroke="#303A37" stroke-width="1"/>
          <path d="M210 478 L194 620 M210 478 L226 620" stroke="#202825" stroke-width="1" opacity=".5"/>
          <path d="M96 560 C132 542 150 548 170 562 M250 558 C274 544 298 548 322 564" fill="none" stroke="#F1EFE8" stroke-width="2" opacity=".22"/>
          <path d="M266 470 L306 470 L306 514 L266 514 Z" fill="#F1EFE8" stroke="#303A37" stroke-width=".9"/>
          <text x="273" y="489" font-size="8.5" fill="#303A37" font-family="monospace" letter-spacing="1">NOVA</text>
          <path d="M273 497 H299" stroke="#895C50" stroke-width="1.6"/>
          <path d="M186 330 H234 V394 H186 Z" fill="url(#nv5Skin)" stroke="#303A37" stroke-width="1"/>
        </g>

        <!-- head: only posture, gaze and mouth change -->
        <g class="nv5-head" filter="url(#nv5Oil)">
          <ellipse cx="210" cy="212" rx="71" ry="85" fill="url(#nv5Skin)" stroke="#303A37" stroke-width="1.2"/>
          <path d="M139 196 C134 112 174 80 212 80 C260 80 284 124 281 192 C268 166 258 146 242 136 C222 158 180 164 146 152 C141 166 139 181 139 196 Z" fill="url(#nv5Hair)"/>
          <path d="M146 150 C166 124 192 110 214 112 C246 114 268 140 276 170" fill="none" stroke="#C48C63" stroke-width="2.4" opacity=".38"/>
          <g clip-path="url(#nv5Head)" opacity=".42">
            <path d="M152 186 C170 176 190 176 204 184" fill="none" stroke="#895C50" stroke-width="1"/>
            <path d="M220 184 C236 176 252 178 266 188" fill="none" stroke="#895C50" stroke-width="1"/>
            <path d="M160 252 C178 262 194 260 206 252" fill="none" stroke="#895C50" stroke-width=".8"/>
          </g>
          <path class="nv5-brow left" d="M170 190 L199 184" stroke="#303A37" stroke-width="3.2" stroke-linecap="round"/>
          <path class="nv5-brow right" d="M221 184 L250 190" stroke="#303A37" stroke-width="3.2" stroke-linecap="round"/>
          <g class="nv5-eye left">
            <ellipse cx="185" cy="210" rx="12.5" ry="7" fill="#F1EFE8" stroke="#303A37" stroke-width="1"/>
            <circle cx="187" cy="210" r="3.5" fill="#303A37"/>
            <circle cx="188.4" cy="208.6" r="1" fill="#F1EFE8"/>
          </g>
          <g class="nv5-eye right">
            <ellipse cx="235" cy="210" rx="12.5" ry="7" fill="#F1EFE8" stroke="#303A37" stroke-width="1"/>
            <circle cx="237" cy="210" r="3.5" fill="#303A37"/>
            <circle cx="238.4" cy="208.6" r="1" fill="#F1EFE8"/>
          </g>
          <path d="M210 216 L205 246 L217 248" fill="none" stroke="#303A37" stroke-width="1" opacity=".55"/>
          <path class="nv5-mouth" d="${mouth}" fill="none" stroke="#895C50" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M156 258 C174 268 190 268 202 260" fill="none" stroke="#C48C63" stroke-width=".7" opacity=".5"/>
          <path d="M218 260 C232 268 248 266 264 256" fill="none" stroke="#C48C63" stroke-width=".7" opacity=".5"/>
        </g>

        <!-- visible brushwork: short, directional strokes over the painted planes -->
        <g clip-path="url(#nv5Head)" fill="none" stroke-linecap="round">
          <path d="M148 172 C168 158 190 154 208 158" stroke="#F1EFE8" stroke-width="9" opacity=".2"/>
          <path d="M156 246 C176 258 196 258 214 250" stroke="#895C50" stroke-width="8" opacity=".16"/>
          <path d="M226 152 C246 156 262 170 270 190" stroke="#303A37" stroke-width="6" opacity=".12"/>
          <path d="M164 200 C176 194 190 194 202 198" stroke="#F1EFE8" stroke-width="4" opacity=".25"/>
          <path d="M220 236 C236 242 252 240 264 232" stroke="#895C50" stroke-width="3" opacity=".18"/>
          <path d="M176 268 C194 276 214 276 232 268" stroke="#C48C63" stroke-width="5" opacity=".14"/>
          <path d="M196 130 C214 124 236 130 248 144" stroke="#C48C63" stroke-width="4" opacity=".2"/>
        </g>
        <g fill="none" stroke-linecap="round" opacity=".26">
          <path d="M96 500 C124 480 148 482 172 498" stroke="#F1EFE8" stroke-width="7"/>
          <path d="M248 494 C274 480 298 484 320 502" stroke="#303A37" stroke-width="6"/>
          <path d="M112 566 C146 548 174 552 198 568" stroke="#C8D0CB" stroke-width="9"/>
          <path d="M232 566 C262 550 292 554 316 570" stroke="#202825" stroke-width="7"/>
        </g>
        <g fill="none" stroke="#895C50" stroke-width="1" opacity=".65">
          <path d="M34 620 H386"/><path d="M34 612 V628 M386 612 V628"/>
        </g>
      </svg>
      <span class="v5-portrait-caption">NOVA / FUTURE ARCHAEOLOGY BUREAU / RESEARCHER</span>
      <span class="v5-portrait-state">STATE · ${esc(e).toUpperCase()}</span>
    </div>`;
  }

  /* ----------------------------------------------------------
     02 / FIVE CHAPTERS — each is a real question with real branches
     ---------------------------------------------------------- */
  var CHAPTERS = {
    phone:{
      intro:"我研究过很多时代的通信物。这一件最难解释：它让两个人相隔千里也能立刻说话，可档案里关于 2026 年最频繁的词，仍然是「孤独」。",
      question:"我们发现，2026 年的人类几乎随身携带这种设备。它能够让人随时与远方的人联系。可是，为什么资料中仍然有那么多人表示孤独？",
      choices:[
        {v:"因为联系太容易，反而没人认真说话。",b:"distance",n:"A"},
        {v:"它连接的是信息，不是人。",b:"signal",n:"B"},
        {v:"也许孤独本来就不是手机造成的。",b:"self",n:"C"}
      ],
      reply:{
        distance:"你把问题放在「容易」上。这提醒我：通道越多，并不等于有人真正停下来听。\n我在你的话里听到一个判断——你珍惜的是被认真对待的感觉。",
        signal:"你区分了信息和人。这个区分很重要。\n我过去把「收到消息」当作「发生联系」，现在看来，我把两件不同的事算成了同一件。",
        self:"你不愿把责任推给物品。这一点我没有想到。\n那么，如果我不能靠设备解释孤独，我该从哪里开始理解它？"
      },
      reflect:function(n){
        if(n>=4) return "你在三个场景里都发现了同一个动作：人在等待消息，而不是在与人交谈。\n我想修正我的档案说明：这件物品的主要功能不是连接，而是一种随时可能被中断的等待。";
        if(n>=1) return "你找到了一些细节。请告诉我：这些画面里的人，是在联系别人，还是在确认自己没有被忘记？";
        return "如果你还没有找到细节，可以再移动一次透镜。\n我想知道，画面里的人看向屏幕时，眼睛里有没有在等一个具体的人。";
      },
      close:"我暂时把这一章记为：连接变得容易，在场却没有随之增加。你同意这句话吗？"
    },
    earbuds:{
      intro:"这件物品没有改变房间，却改变了房间里的人。资料显示，佩戴率最高的地方不是吵闹的街道，而是安静的房间。",
      question:"这种设备可以让人听见自己想听的声音。它是否也帮助人们暂时离开周围的世界？",
      choices:[
        {v:"是，我需要一个可以随时带走的空间。",b:"shelter",n:"A"},
        {v:"不是离开，是让自己安静下来。",b:"calm",n:"B"},
        {v:"它也可能让人错过身边的人。",b:"miss",n:"C"}
      ],
      reply:{
        shelter:"你把隔离称为「空间」，而不是「逃避」。\n我意识到，我过去把独处当成缺失，也许它对你来说是一种需要被保护的状态。",
        calm:"安静。这个词在我的资料里没有对应项，因为它无法被测量。\n但你用了它，我就必须把它写进研究笔记。",
        miss:"你同时看见了代价。\n那么边界在哪里？什么时候它保护你，什么时候它把你关起来？"
      },
      reflect:function(n){
        if(n>=4) return "你发现同一空间里的人各自拥有完整的声场。\n我过去问「是否离开现场」，现在我想改问：在现场，是否必须一直向所有人开放？";
        if(n>=1) return "你记录了一个摘下耳机的瞬间。\n那个瞬间，周围的声音回来了。你感到的是打扰，还是重新在场？";
        return "再靠近一点看。我想知道，戴上耳机的动作发生在什么时候——是在声音变吵之前，还是在那之后。";
      },
      close:"这一章我会写：可携带的边界让人得以继续生活，也让人更容易错过生活。这个矛盾不需要被解决。"
    },
    takeout:{
      intro:"包装上的信息非常精确：时间、温度、路线。可是关于准备食物的人，档案里几乎空白。效率把很多人的劳动压缩成一个送达数字。",
      question:"我们发现这种包装经常出现在人们的生活中。它让食物能够快速抵达，但我想知道，人们是否仍然会记得食物是如何被准备的？",
      choices:[
        {v:"多数时候不会，我只在意它快不快。",b:"fast",n:"A"},
        {v:"偶尔会，尤其是吃到熟悉味道的时候。",b:"taste",n:"B"},
        {v:"记得与否，不该由包装决定。",b:"care",n:"C"}
      ],
      reply:{
        fast:"你很坦率。\n我并不打算纠正你——我只想提醒，你刚才承认的这件事，正是我档案里最难写的一部分。",
        taste:"味道把你带回了准备的过程。\n这说明记忆不靠标签，而靠身体。我的资料里缺少这一栏。",
        care:"你把责任从物品移回了人。\n也许问题不是包装有没有记录名字，而是我们有没有花时间去知道。"
      },
      reflect:function(n){
        if(n>=4) return "你看见了两只手：一只递来食物，一只接过食物。\n我想承认，我研究包装很久，却从没想过要把手写进档案。";
        if(n>=1) return "你发现了热气散开的时刻。\n一顿饭结束得很快，可它本来可以是一段时间。你愿意把这段时间留给自己吗？";
        return "透镜里还有一个时间标记。请你留意：它记录的是抵达，还是开始？";
      },
      close:"这一章的结论先留白：便利节省的时间去了哪里，我没有答案，只有你的观察。"
    },
    photo:{
      intro:"这个时代的人保存图像的数量非常惊人。但我在整理时发现，拍摄频率远高于回看频率。保存，似乎和经历并不相同。",
      question:"我们发现 2026 年的人们会大量保存图像。为什么他们如此希望留住那些已经发生的瞬间？",
      choices:[
        {v:"因为害怕忘记。",b:"fear",n:"A"},
        {v:"因为想让别人也看见。",b:"share",n:"B"},
        {v:"因为那一刻我想多停留一会儿。",b:"stay",n:"C"}
      ],
      reply:{
        fear:"害怕忘记。这是一个诚实的答案。\n但我在想：被保存下来的画面，真的能阻止遗忘吗，还是只让我们误以为已经记住了？",
        share:"你把保存变成了一种给予。\n那么被看见的人是谁？是未来的自己，还是此刻不在场的朋友？",
        stay:"你想多停留一会儿。\n这句话让我停下来。也许拍照不是为了把瞬间带走，而是为了承认它正在离开。"
      },
      reflect:function(n){
        if(n>=4) return "你注意到举起手机的动作发生在体验之前。\n我修正了判断：记录不是记忆的副本，它本身就是那个时代的一种体验方式。";
        if(n>=1) return "你看见了一张没有人物的照片。\n也许最想留下的，恰好是当时没有进入画面的东西。你说那会是什么？";
        return "再移动一次透镜。我想知道，拍摄者和被拍摄者，谁更接近那个瞬间。";
      },
      close:"这一章我会写：被留下的画面不等于被经历的生活，但它证明有人希望生活被留下。这句话来自你。"
    },
    letter:{
      intro:"在所有遗物里，这一件最慢。它需要手写、折叠、等待、抵达。按效率计算，它早该消失；可它被保存得最久。",
      question:"这种物品需要人们花费时间完成，却仍然被保留下来。它与快速的信息传递有什么不同？",
      choices:[
        {v:"慢，让一句话变得慎重。",b:"careful",n:"A"},
        {v:"它被保存，因为只有一份。",b:"unique",n:"B"},
        {v:"等待本身也是表达的一部分。",b:"wait",n:"C"}
      ],
      reply:{
        careful:"慎重。你用了一个我在效率模型里删掉的词。\n我现在意识到，被删掉的恰恰是我最需要解释的东西。",
        unique:"唯一性。可以复制的东西更容易被替换，难以复制的东西才被留下。\n但纸张真的唯一吗，还是写信那一刻的你唯一？",
        wait:"你把等待也算进了表达。\n那么，一条秒回的消息和一封迟到的信，哪一种包含了更多的时间？"
      },
      reflect:function(n){
        if(n>=4) return "你看见第一行被重写三次。\n这些犹豫是即时通讯会立刻抹去的部分。我想把它们写进档案：犹豫也是内容。";
        if(n>=1) return "你发现了无人看见的那段时间。\n我过去把等待当作延迟，现在它看起来更像一种共同的忍耐。";
        return "请再看一次折痕。我想知道，是什么让一张纸值得被反复展开。";
      },
      close:"这一章先记成：慢不是缺点，它让表达有了重量。这句话里有一个我无法验证的词——重量。它来自你。"
    }
  };

  function chapter(id){ return CHAPTERS[id]||CHAPTERS.phone; }
  /* ----------------------------------------------------------
     03 / FINAL REFLECTION — the five chapters speak in the finale
     ---------------------------------------------------------- */
  function chapterLines(state){
    var out=[];
    (FAB.artifacts||[]).forEach(function(a){
      var c=state&&state.chapters&&state.chapters[a.id];
      if(!c||!c.answer) return;
      out.push({num:a.num,cn:a.cn,answer:String(c.answer).slice(0,46)+(String(c.answer).length>46?"…":"")});
    });
    return out;
  }

  function finalReflection(state){
    var lines=chapterLines(state);
    if(!lines.length) return "你留下的五段观察，我都已经读过了。";
    return lines.map(function(l){return "第"+l.num+"章·"+l.cn+"：你说「"+l.answer+"」。"}).join("\n");
  }

  FAB.v5 = {
    esc:esc,
    portrait:portrait,
    chapters:CHAPTERS,
    chapter:chapter,
    chapterLines:chapterLines,
    finalReflection:finalReflection,
    emotions:Object.keys(MOUTH)
  };
})();
