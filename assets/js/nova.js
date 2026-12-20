/* ============================================================
   FAB / NOVA ENGINE — context-driven research assistant
   ------------------------------------------------------------
   v3 runs a staged, multi-turn conversation entirely in the
   browser. It reads the user's report, the three chosen
   directions and the FULL dialogue history, and asks exactly
   one question per turn. It never writes conclusions into the
   user's mouth: analysis is always credited to NOVA.

   A real model can be attached without touching the UI: set
   FAB.novaEngine.remote.enabled = true and provide an endpoint
   that proxies the request server-side. No API key is ever
   stored in this front-end file.
   ============================================================ */
(function(){
  "use strict";
  var FAB = window.FAB || (window.FAB = {});

  var VIEWS = {
    phone:{
      theme:"随时可抵达的打扰",
      social:"在 2026 年，信息被设计成持续流动：通知、提醒与短视频都在争取同一份注意力。安静不是自然状态，而是需要主动争取的例外。",
      individual:"你用来确认自己没有落后的方式，常常是再次查看屏幕。于是休息也变成一种需要被解释的行为。",
      alternative:"把「回应」与「在场」分开练习，也许比彻底断开连接更可行：你不必欠每一个消息一个即时回答。",
      title:"把一次回应推迟十分钟",
      text:"你写到消息与打断。关系并不会因为晚十分钟回复而消失，但一段完整的注意力很难再找回来。",
      action:"今天挑一次非紧急消息，先把手机放下十分钟，再决定要不要回复。",
      question:"如果不能随时回应所有消息，关系会因此变淡吗？"
    },
    earbuds:{
      theme:"随身携带的边界",
      social:"公共空间越来越拥挤，一个可以随身携带的房间变得必要。降噪耳机是 2026 年最温柔的自我保护。",
      individual:"独处并不等于孤独。有时它只是恢复感受力的过程——你需要在声音里暂时安放自己。",
      alternative:"偶尔不用背景音填满每一段空白，环境本身也可以成为生活的一部分，而不是需要被屏蔽的噪音。",
      title:"留出一段没有背景音的路",
      text:"你把耳机描述成边界。边界有用，但如果它一直存在，外界就再也没有机会进入你的注意。",
      action:"明天通勤时摘下耳机五分钟，留意两个你平时听不见的声音。",
      question:"一直带着边界，会不会也把一些值得听见的东西挡在外面？"
    },
    takeout:{
      theme:"被压缩的过程",
      social:"即时消费把许多人的劳动压缩成一个送达时间。效率提高的同时，准备与等待从生活里消失了。",
      individual:"我们节省下来的时间未必真的留给了自己，常常又被下一段工作填满。便利并没有自动带来空闲。",
      alternative:"不必拒绝便利，但可以让食物偶尔重新成为一段时间：一次品尝，而不只是一个待办事项。",
      title:"让一顿饭重新成为一段时间",
      text:"你关注的不只是食物，还有被省略的过程。你不需要每天做饭，只需要有一次认真吃完。",
      action:"这周选一顿饭，不看屏幕、不拍照，专心吃完，并说出其中两种味道。",
      question:"当过程被节省下来，我们真的把时间留给自己了吗？"
    },
    photo:{
      theme:"被保存的瞬间",
      social:"影像已经成为生活的默认语言。在 2026 年，没有被拍下来的时刻，仿佛就不算真正发生。",
      individual:"「先拍下来」有时让我们晚一步进入当下。记忆并不是存档，它在被回想时才会变得清晰。",
      alternative:"记录之前先停留一会儿：用一句话写下光线、温度或声音，也能把那一刻留住，而且不必隔着屏幕。",
      title:"先进入当下，再决定要不要记录",
      text:"你写到记录与经历之间的距离。照片可以留下画面，但留下不了当时的呼吸和温度。",
      action:"下次遇到想拍的画面，先停留十秒，用一句话写下光线、温度或声音，再决定是否拍照。",
      question:"如果暂时不拍下来，那一刻还会被记住吗？"
    },
    letter:{
      theme:"缓慢的表达",
      social:"即时通讯让表达变得廉价而频繁；越容易发送，真正重要的话反而越容易被留在草稿里。",
      individual:"一封信的珍贵不在于慢，而在于它要求你认真决定要说什么。那是被认真对待的一次交流。",
      alternative:"不必等一封完整的信。一次不被打断的交谈，一段写完再发送的话，已经保留了这种缓慢。",
      title:"把一句重要的话完整说完",
      text:"你谈到了交流的重量。重要的不是媒介，而是你愿意为对方留出完整的一段注意。",
      action:"给一个重要的人写一段不被打断的消息：先说你为什么想起他，再说你想说的话。",
      question:"在一切都可以立刻发送的时候，什么话值得我们慢慢说完？"
    }
  };
  var DEFAULT_VIEW = {
    theme:"日常生活",
    social:"2026 年的生活被许多默认设置推动着：即时响应、持续记录、随时可达。它们方便了生活，也悄悄决定了时间的去向。",
    individual:"你在报告里没有急着下结论，而是先把犹豫保留下来。这种迟疑本身也是一种观察。",
    alternative:"改变不必从拒绝开始。有时候，只是让一个原本自动发生的动作，重新经过你的决定。",
    title:"给一个自动动作加上停顿",
    text:"你写下的内容里有一种谨慎：你不想轻易把生活判断为对错。那就先观察一次，而不是改变一次。",
    action:"今天选一个你每天都会做的动作，在它发生前停三秒，问自己：这是我想做的，还是默认发生的？",
    question:"如果让一个自动发生的动作慢下来，你会先注意到什么？"
  };

  var ANGLES = [
    {key:"social",n:"01",k:"社会视角",title:"这些现象反映了怎样的时代生活方式？",desc:"把个人的感受放回更大的环境里看。"},
    {key:"individual",n:"02",k:"个体视角",title:"这些方式如何影响你的时间、情感与注意力？",desc:"回到你自己的一天，看时间究竟去了哪里。"},
    {key:"future",n:"03",k:"未来视角",title:"如果未来的人重新理解今天，我们希望他们看到什么？",desc:"想象很久以后，有人再次打开这份档案。"}
  ];

  var TOPIC_QUESTIONS = {
    rest:[
      "你写到的「慢下来」，更像是一种需要，还是一种已经很久没有发生的事？",
      "如果把这段时间真的留出来，你第一件想做的小事会是什么？",
      "你说想停一停。停下的时候，你担心自己会错过什么？"
    ],
    people:[
      "你把人放进了答案里。最近一次觉得被完整听见，是在什么时候？",
      "你说的是联系，还是被理解？这两者对你一样吗？",
      "如果只能给一个人完整的一小时，你会给谁，为什么会是他？"
    ],
    outdoor:[
      "你写到向外走。走在路上的时候，什么会先被你注意到？",
      "你说想离开屏幕一会儿。你希望身体先改变，还是注意力先改变？",
      "如果把一段路程留给没有目的的行走，你会走到哪里？"
    ],
    food:[
      "你回到了食物。它对你来说，更像一段过程，还是最后那个结果？",
      "你说想认真吃完。现在的吃饭时间，通常被什么占据着？",
      "如果一顿饭可以慢二十分钟，多出来的时间你会用来做什么？"
    ],
    study:[
      "你提到一种不急着得到结果的时间。这样的时候，你通常在哪里？",
      "你说想重新好奇。上一次因为「不知道会发生什么」而兴奋，是什么时候？",
      "你写下的兴趣里，有没有一件是不需要被别人看见的？"
    ],
    other:[
      "你保留了一种可能性，没有把它整理成结论。这种不确定对你意味着什么？",
      "你写下的这一点，如果再说得具体一些，会是什么样子？",
      "你说不清楚的地方，也许正是最值得再看一眼的地方。它让你想起了什么？"
    ]
  };

  var REGEN = [
    "我想换个方式接着问：",
    "让我把这个问题放轻一点：",
    "如果我刚才问得太快了，那么换一个方向："
  ];

  function topicOf(text){
    var s = String(text||"");
    if(/睡|休息|发呆|空|停|慢|安静|留白|放松/.test(s)) return "rest";
    if(/家|朋友|人|聊|陪|联系|交流|他|她|某人|爱/.test(s)) return "people";
    if(/走|散步|户外|自然|公园|路|窗|外面/.test(s)) return "outdoor";
    if(/饭|吃|食物|厨|菜|味道|喝/.test(s)) return "food";
    if(/书|读|学|写|兴趣|好奇|画|音乐|听/.test(s)) return "study";
    return "other";
  }
  function clip(s,n){ var t=String(s||"").replace(/\s+/g," ").trim(); return t.length>n?t.slice(0,n)+"…":t; }
  function lastOf(list,role){
    for(var i=(list||[]).length-1;i>=0;i--) if(list[i]&&list[i].role===role) return list[i];
    return null;
  }
  function userTexts(list){ return (list||[]).filter(function(m){return m&&m.role==="user";}).map(function(m){return m.text;}); }

  var engine = {
    CLOSING:[
      "考古员，感谢你完成这次研究。",
      "我们一起观察了2026年的生活，发现了许多值得思考的问题，也发现了许多值得珍惜的东西。",
      "也许，研究的意义并不是找到所有问题的答案。",
      "而是在继续向前之前，愿意停下来，重新看看自己正在经历的生活。",
      "这份档案将被保存。",
      "至于未来会变成什么样，就交给生活中的每一个选择吧。"
    ].join("\n"),

    /* RPC-style hook. Left disabled by default; a deployment supplies a
       server endpoint that holds the API key and returns {text:"..."}. */
    remote:{
      enabled:false,
      endpoint:"",
      call:function(payload,done,fail){
        if(!this.enabled||!this.endpoint){ if(done) done(null); return; }
        var xhr = new XMLHttpRequest();
        xhr.open("POST",this.endpoint,true);
        xhr.setRequestHeader("Content-Type","application/json");
        xhr.onreadystatechange=function(){
          if(xhr.readyState!==4) return;
          if(xhr.status>=200&&xhr.status<300){
            try{ var data=JSON.parse(xhr.responseText); if(done) done(data&&data.text?data.text:null); }
            catch(e){ if(fail) fail(e); }
          }else if(fail){ fail(new Error("HTTP "+xhr.status)); }
        };
        xhr.send(JSON.stringify(payload));
      }
    },

    detect:function(state){
      var report=(state&&state.report)||{};
      var text=["observation","thinking","question","future"].map(function(k){return report[k]||"";}).join(" ");
      var winners=(FAB.artifacts||[]).map(function(a){
        var score=0,hit=null,best=0;
        (a.keywords||[]).forEach(function(k){
          var n=text.split(k).length-1; score+=n; if(n>best){best=n;hit=k;}
        });
        return {artifact:a,keyword:hit,score:score};
      }).sort(function(x,y){return y.score-x.score;});
      if(!winners.length||winners[0].score===0) return {artifact:null,keyword:"生活",score:0};
      return winners[0];
    },

    echo:function(state){
      var report=(state&&state.report)||{};
      var raw=[report.observation,report.thinking,report.future,report.question]
        .filter(function(s){return s&&String(s).trim();})[0]||"";
      var pieces=String(raw).split(/[。！？!?；;\n]+/).filter(function(s){return s.trim().length>3;});
      var s=(pieces[0]||String(raw)).trim().replace(/^[\s-—·:：]+/,"");
      return s.length>46?s.slice(0,46)+"…":s;
    },

    buildContext:function(state){
      var picked=this.detect(state);
      var key=picked.artifact?picked.artifact.id:null;
      var report=(state&&state.report)||{};
      var dirs=(FAB.directions||[]).filter(function(d){return (state.directions||[]).indexOf(d.key)>-1;});
      return {
        state:state,report:report,picked:picked,key:key,
        view:key&&VIEWS[key]?VIEWS[key]:DEFAULT_VIEW,
        echo:this.echo(state),
        answer:lastOf(state&&state.novaChat,"user")?lastOf(state.novaChat,"user").text:(state&&state.novaAnswer)||"",
        directions:dirs,
        /* V5: the five investigation chapters travel with any backend call */
        chapters:(state&&state.chapters)||{},
        chapterLog:(FAB.v5&&FAB.v5.chapterLines)?FAB.v5.chapterLines(state):[]
      };
    },

    /* ---- STAGE 01: a short, personal first response ---- */
    opening:function(ctx){
      var echo=ctx.echo;
      var lead = echo
        ? "我已经读完了你的研究记录。你写下的「"+echo+"」让我停了一下。"
        : "我已经读完了你的研究记录。你留下了一些还没有写完的句子，我读到了一种谨慎。";
      var theme = ctx.picked.artifact
        ? "整份记录里，「"+ctx.view.theme+"」这条线索反复出现。"
        : "你没有把注意力固定在某一件物品上，而是写下了生活的许多侧面。";
      var q = "我想先听你说说："+ctx.view.question;
      var dirs = ctx.directions.length
        ? "你还选择了「"+ctx.directions.map(function(d){return d.cn;}).join("、")+"」，我们稍后会回到它们。"
        : "";
      return lead+theme+dirs+"\n"+q;
    },

    /* ---- STAGE 02: contextual follow-up, one question per turn ---- */
    follow:function(ctx,history,answer,round){
      var a=String(answer||"").trim();
      var topic=topicOf(a);
      var bank=TOPIC_QUESTIONS[topic]||TOPIC_QUESTIONS.other;
      var seen=userTexts(history);
      var i=Math.max(0,Math.min(bank.length-1,round%bank.length));
      var q=bank[i];
      if(REGEN.indexOf(a.slice(0,8))>-1) q=TOPIC_QUESTIONS.other[(round+1)%3];

      var reflect;
      if(topic==="rest") reflect="你说到的不是某件事，而是一种节奏：希望有段时间不必被安排。";
      else if(topic==="people") reflect="你把人放在了答案里。被记住的常常不是消息本身，而是有人完整地在场。";
      else if(topic==="outdoor") reflect="你写到向外走。身体移动的时候，注意力的方向也会跟着改变。";
      else if(topic==="food") reflect="你回到了日常最具体的地方：一顿饭、一个动作、一段时间。";
      else if(topic==="study") reflect="你提到的是一种不急着得到结果的时间，这和研究本身很像。";
      else reflect="你没有把它整理成一个结论，而是保留了一种可能性。这样的回答不需要被立刻验证。";

      var prior="";
      if(seen.length>=2){
        var earlier=clip(seen[0],26);
        if(earlier) prior="你一开始写下的「"+earlier+"」，和这次的回答其实连着同一条线。";
      }
      if(!a){
        return "你没有写回答，也没有关系。不是每一次观察都需要立刻变成语言。\n"+q;
      }
      return "我记下了你的回答：「"+clip(a,36)+"」。\n"+reflect+(prior?("\n"+prior):"")+"\n"+q;
    },

    /* ---- STAGE 03: three discussion directions ---- */
    angles:function(ctx){
      var dirs=ctx.directions.length?"与你选择的「"+ctx.directions.map(function(d){return d.cn;}).join("、")+"」一起看，这三条线会更清楚。":"";
      return ANGLES.map(function(a){
        return {key:a.key,n:a.n,k:a.k,title:a.title,desc:a.desc,text:dirs?dirs+(a.key==="social"?ctx.view.social:a.key==="individual"?ctx.view.individual:"如果未来的人打开这份档案，他们会看到什么？我们留给他们的，应该不只是影像和数据。"):(a.key==="social"?ctx.view.social:a.key==="individual"?ctx.view.individual:"如果未来的人打开这份档案，他们会看到什么？我们留给他们的，应该不只是影像和数据。")};
      });
    },

    angleReply:function(ctx,key,answer,history){
      var chosen=ANGLES.filter(function(a){return a.key===key;})[0]||ANGLES[0];
      var seed=key==="social"?ctx.view.social:key==="individual"?ctx.view.individual:ctx.view.alternative;
      var a=String(answer||"").trim();
      var lead="我们从「"+chosen.k+"」继续。";
      var body=a?("你刚才说：「"+clip(a,34)+"」。这是这段讨论里很具体的一处。\n"):"";
      var q=key==="social"
        ? "如果把个人的感受放回整个时代，你觉得这是一种进步，还是一种交换？"
        : key==="individual"
          ? "回到你自己的一天：这段时间的变化，最先影响到的是你的情绪，还是注意力？"
          : "如果未来真的有人读到，你最希望他们理解今天的我们什么？";
      return lead+"\n"+body+clip(seed,70)+"\n"+q;
    },

    /* ---- STAGE 04: a co-authored conclusion. User words and NOVA
         analysis are returned in separate fields and never merged. ---- */
    conclusion:function(ctx,history){
      var mine=userTexts(history);
      var first=mine.length?clip(mine[0],60):(ctx.echo||"一段尚未成形的观察");
      var later=mine.length>1?clip(mine[mine.length-1],54):"你还没有在对话里展开这一点。";
      var angle=(ctx.state&&ctx.state.novaAngle)||null;
      var angleLine=angle?("我们最后从「"+angle+"」这个方向看过一次。这部分是我提供的角度，不是你的原话。"):"这部分是我根据对话整理出的观察，不是你的原话。";
      return {
        observation:"【你的原始观察】"+first+"。",
        clarified:"【对话中逐渐明确的】"+later+"。",
        thinking:"【你产生的新思考】如果现在让你重新描述这件事，你会用到和报告里不同的词吗？这个问题留给你，我不替你回答。",
        question:"【仍然存在的疑问】"+ctx.view.question,
        action:"【你愿意尝试的行动】"+ctx.view.alternative,
        credit:angleLine
      };
    },

    /* ---- STAGE 05: three concrete suggestions ---- */
    suggestions:function(ctx,history){
      var list=[];
      list.push({n:"S-01",source:"来自你的报告 / FROM YOUR REPORT",title:ctx.view.title,text:ctx.view.text,action:ctx.view.action,status:null,editText:""});
      if(ctx.directions.length){
        var d=ctx.directions[0];
        list.push({n:"S-02",source:"来自你的选择 · "+d.cn+" / YOUR CHOICE",title:d.cn+"，从一次开始",text:d.nova,action:String(d.action||"").replace(/^微行动[：:]\s*/,""),status:null,editText:""});
      }else{
        list.push({n:"S-02",source:"来自你的报告 / FROM YOUR REPORT",title:"把观察写进日历",text:"你选择了不指定方向，这让提议可以更贴近你写下的原话。",action:"把你报告里最在意的那一句话抄进日历，给它留 15 分钟，这周只执行一次。",status:null,editText:""});
      }
      var a=(ctx.state&&ctx.state.novaChat&&lastOf(ctx.state.novaChat,"user")&&lastOf(ctx.state.novaChat,"user").text)||"";
      var third;
      if(/睡|休息|发呆|空|停|慢|安静/.test(a)) third={title:"给停顿一个位置",text:"你说想把时间留给自己，那就把它从「有空以后」里拿出来，变成一个具体的时间点。",action:"今晚睡前把手机放到伸手够不到的地方，留 10 分钟只是坐着，不输入也不输出。"};
      else if(/家|朋友|人|聊|陪|联系/.test(a)) third={title:"把一次交流留给一个人",text:"你的回答里有人。你不需要同时联系所有人，只要有一次完整的在场。",action:"今天给一个重要的人发一条不带请求的消息；对方回复时先只听，不同时处理别的事。"};
      else if(/走|散步|户外|自然|公园|路/.test(a)) third={title:"提前一站下车",text:"你写到向外走。让身体先改变路线，注意力会跟着慢下来。",action:"下一次出行提前一站下车，走完最后一段路，除了导航之外不看屏幕。"};
      else if(/饭|吃|做|厨|食物/.test(a)) third={title:"亲手完成一道简单的食物",text:"你回到了食物。它不只是一顿饭，也是一段可以感受的时间。",action:"这周洗一次菜、切一次菜，认真吃完，不拍照，记下其中一种味道。"};
      else if(/书|读|学|写|兴趣/.test(a)) third={title:"把输入换成一页纸",text:"你想把时间留给不被评价的兴趣。它不需要产出什么，只需要发生。",action:"今晚读两页纸质的文字，或手写三句话，不打开任何应用。"};
      else third={title:"给你的回答留一个格子",text:"你写下了「"+(a||ctx.echo||"一段尚未说清的想法")+"」。它值得被放进日程，而不是留在报告里。",action:"把这句话抄进日历，给它留 15 分钟，这周只执行一次。"};
      third.n="S-03"; third.source="来自你的回答 / FROM YOUR REPLY"; third.status=null; third.editText="";
      list.push(third);
      return list;
    },

    regenerate:function(ctx,history,kind){
      var i=(history.filter(function(m){return m&&m.role==="nova";}).length)||0;
      var lead=REGEN[i%REGEN.length];
      if(kind==="angle") return lead+"你想继续哪个方向：社会、个体，还是未来？选一个，我跟着你的选择走。";
      if(kind==="conclusion") return lead+"你最初的观察是什么？我们只写你确认过的部分，其余的留白。";
      return lead+ctx.view.question;
    },

    /* ---- legacy wrappers kept for the final archive / export ---- */
    analysis:function(ctx){
      var lead="我已经阅读了你的报告。";
      var body=ctx.echo?"你提到了[[ "+ctx.echo+" ]]。":"你在报告里留下了几个尚未成形的句子，我读到的是一种谨慎。";
      var theme=ctx.picked.artifact?"你反复回到「"+ctx.view.theme+"」这件事上。":"你没有把注意力固定在某一件物品上，而是写下了生活的许多侧面。";
      return lead+body+theme+"我注意到，你不仅在观察一种社会现象，也在观察自己的生活习惯。";
    },
    perspectives:function(ctx){
      var extra=ctx.directions.length?"与你选择的「"+ctx.directions.map(function(d){return d.cn;}).join("、")+"」放在一起看，这条线索会更清楚。":"";
      return [
        {n:"01",k:"社会视角",title:"现象与背景",text:ctx.view.social+extra},
        {n:"02",k:"个体视角",title:"与个人经历相连",text:ctx.view.individual+(ctx.report.thinking?"你在「个人思考」里写下的内容，正是这条线的延伸。":"")},
        {n:"03",k:"另一种可能",title:"不同的思考方向",text:ctx.view.alternative}
      ];
    },
    question:function(ctx){ return this.opening(ctx).split("\n").pop(); },
    reply:function(ctx){
      var a=String((ctx.state&&ctx.state.novaChat&&lastOf(ctx.state.novaChat,"user")&&lastOf(ctx.state.novaChat,"user").text)||ctx.answer||"").trim();
      if(!a) return "你没有写下回答，也没有关系。不是每一次观察都需要立刻变成语言。";
      return "我记下了你的回答：「"+clip(a,36)+"」。\n"+ctx.view.alternative;
    }
  };

  FAB.novaEngine = engine;
})();
