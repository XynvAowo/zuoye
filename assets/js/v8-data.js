/* ============================================================
   FAB / V8 — DARKROOM ARCHIVE DATA
   Whole-object + part dossiers for the five artifacts.
   `nodes` patterns match REAL node names in assets/models/*.glb
   (verified against the GLB scene graph). A part archive never
   references a mesh that is not present in the model.
   ============================================================ */
(function(){
  "use strict";
  window.FAB = window.FAB || {};

  /* explode: [x,y,z] direction in model space; dist: separation amount
     cam: spherical-ish {t:[target], p:[camera pos], z:zoomFactor} used when
     the part is read. u = user-supplied — no invented precision. */
  var D = {

    phone:{
      units:"模型归一化单位 · 尺寸为估算",
      parts:[
        {n:"00",t:"整机",en:"COMPLETE ASSEMBLY",type:"whole",nodes:["*"],
         material:"玻璃 / 阳极氧化铝 / 聚合物", structure:"一体式机身，正面显示组件覆盖大部分表面",
         use:"通讯、记录、导航、创作共用的随身界面",
         note:"玻璃面板留有反复擦拭的痕迹。它被设计成随时可以被唤醒——像一件等待被打开的工具。",
         specs:[["材料","玻璃 / 铝合金（估算）"],["结构","一体机身"],["尺寸","归一模型单位"],["状态","待机 / 可唤醒"]],
         cam:{p:[0,0,6.4],t:[0,0,0],z:1}},
        {n:"01",t:"屏幕组件",en:"DISPLAY ASSEMBLY",type:"part",nodes:["FrontGlass","Display","ScreenBlock_*"],
         material:"盖板玻璃 / 发光显示层", structure:"玻璃盖板覆盖显示层，下方为图像区块",
         use:"呈现信息，也承载触摸这一最频繁的动作",
         note:"屏幕上没有划痕，却有指纹的油污。它记录的是注意力，而不是文字。",
         specs:[["材料","玻璃 / 发光层（估算）"],["结构","盖板 + 图像层"],["触摸","高频区域"],["状态","点亮 / 熄屏"]],
         explode:[0,0,1],dist:1.15,cam:{p:[0.58,0.43,6.67],t:[0,0,0.5],z:1.35}},
        {n:"02",t:"摄像头模组",en:"CAMERA MODULE",type:"part",nodes:["CameraIsland","LensRing_*","LensGlass_*","Aperture_*","Flash","Sensor"],
         material:"光学玻璃 / 金属镜圈", structure:"多枚镜头与传感器集成于背部凸起区域",
         use:"把眼前的瞬间转成可以保存的图像",
         note:"镜头比磨损的外壳更干净。它被反复用来对准世界，也常被用来对准自己。",
         specs:[["材料","光学玻璃 / 金属"],["结构","多镜头阵列"],["光学","估算值"],["状态","可用"]],
         explode:[0.7,0.4,-0.6],dist:1.25,cam:{p:[1.8,0.6,-4.6],t:[0.45,0.35,-0.35],z:1.5}},
        {n:"03",t:"外壳与中框",en:"CHASSIS & FRAME",type:"part",nodes:["Chassis","MetalFrame"],
         material:"阳极氧化铝 / 聚合物", structure:"承载所有零件的骨架，边缘为金属中框",
         use:"保护内部结构，同时决定握在手中的重量与温度",
         note:"边角的涂层磨得最亮。机器被握住的地方，恰好是人最常经过的地方。",
         specs:[["材料","铝合金（估算）"],["结构","框架 + 背板"],["表面","阳极氧化"],["状态","轻微磨损"]],
         explode:[0,-0.8,-0.3],dist:1.05,cam:{p:[4.35,1.45,5.22],t:[0,-0.3,0],z:1.2}},
        {n:"04",t:"按键与接口",en:"CONTROLS & PORTS",type:"part",nodes:["VolumeUp","VolumeDown","PowerButton","SimTray","ChargingPort"],
         material:"金属 / 聚合物", structure:"侧边按键、卡托与底部接口",
         use:"用最少的动作完成调节、供电与连接",
         note:"接口的位置被反复摸索过。看不见的凹槽，其实比屏幕更接近手指的记忆。",
         specs:[["材料","金属 / 聚合物"],["结构","侧键 + 底部接口"],["操作","按压 / 插拔"],["状态","可用"]],
         explode:[-1,0.2,0.2],dist:1.3,cam:{p:[-4.35,1.45,4.93],t:[-0.4,0.1,0],z:1.45}},
        {n:"05",t:"声学组件",en:"ACOUSTIC ASSEMBLY",type:"part",nodes:["Earpiece","BottomMic","SpeakerHole_*","BottomSpeaker_*"],
         material:"金属网 / 声学腔体", structure:"听筒、麦克风与底部扬声孔",
         use:"让声音在两端之间往返：听见别人，也被别人听见",
         note:"扬声器孔里积着极细的灰尘。声音穿过它们时，也把房间带进了通话。",
         specs:[["材料","金属网 / 腔体"],["结构","听筒 + 麦克风"],["声学","估算值"],["状态","可用"]],
         explode:[0,-1,0.6],dist:1.1,cam:{p:[0.0,3.19,5.51],t:[0,-0.5,0.2],z:1.4}},
        {n:"06",t:"内部结构（通用示意）",en:"SCHEMATIC INTERIOR",type:"part",nodes:["InteriorPCB","InteriorBattery","InteriorFlex","InteriorChip_*"],
         material:"FR-4 电路板 / 锂离子电池 / 柔性排线（通用示意）", structure:"主板、电池与排线的通用结构示意，不代表任何具体型号的真实内部布局",
         use:"帮助理解零件如何在极小体积内被组织；不作为型号鉴定证据",
         note:"这一层是通用结构示意，不是对某一具体手机型号的拆解复原。它说明的可能，比它证明的更多。",
         specs:[["性质","通用示意 / 非型号证据"],["材料","FR-4 / 聚合物 / 铜"],["结构","主板 + 电池 + 排线"],["状态","示意"]],
         explode:[0,0.8,-1],dist:1.4,cam:{p:[2.8,2.1,-4.8],t:[0,0,-.3],z:1.5}}
      ]
    },

    earbuds:{
      units:"模型归一化单位 · 尺寸为估算",
      parts:[
        {n:"00",t:"整机",en:"COMPLETE ASSEMBLY",type:"whole",nodes:["*"],
         material:"聚合物 / 金属 / 蛋白皮", structure:"头梁连接两只耳罩，形成可佩戴的环形结构",
         use:"在公共空间里划出一小块只属于自己的声音区域",
         note:"头梁内侧有长期佩戴留下的压痕。它贴合的不是头型，而是一种习惯。",
         specs:[["材料","聚合物 / 皮革（估算）"],["结构","头梁 + 双耳罩"],["尺寸","归一模型单位"],["状态","可佩戴"]],
         cam:{p:[0,0,6.6],t:[0,0,0],z:1}},
        {n:"01",t:"头梁与衬垫",en:"HEADBAND & CUSHION",type:"part",nodes:["Headband","HeadbandCushion"],
         material:"聚合物 / 软质衬垫", structure:"弧形头梁，内侧为缓冲衬垫",
         use:"把重量分散到头顶，让佩戴可以持续很久",
         note:"衬垫的凹陷很浅，却很均匀。它记得每一次被戴上的时间。",
         specs:[["材料","聚合物 / 软垫"],["结构","弧形梁"],["接触","头顶"],["状态","轻微压痕"]],
         explode:[0,1,0],dist:1.0,cam:{p:[0.0,4.93,6.09],t:[0,0.8,0],z:1.35}},
        {n:"02",t:"伸缩与铰链",en:"SLIDERS & HINGES",type:"part",nodes:["Slider_*","Hinge_*","Yoke_*"],
         material:"金属 / 聚合物", structure:"双侧滑轨、铰链与叉架",
         use:"让耳罩能贴合不同的头型，也能被折叠收纳",
         note:"滑轨上有细密的刻度。可调节，意味着它愿意适应不同的人。",
         specs:[["材料","金属 / 聚合物"],["结构","滑轨 + 铰链"],["调节","多档位"],["状态","可活动"]],
         explode:[0,0.6,0],dist:1.2,cam:{p:[4.06,2.32,5.51],t:[0.6,0.5,0],z:1.4}},
        {n:"03",t:"左耳罩",en:"LEFT EAR CUP",type:"part",nodes:["CupShell_0","CUpRing_0","EarPad_0","ShellRim_0","MeshHole_0_*","CupLogo_0","EarCup_0"],
         material:"聚合物 / 网罩 / 耳垫", structure:"外壳、装饰环、耳垫与声学网孔",
         use:"容纳发声单元，并把声音温柔地送到左耳",
         note:"耳垫略微塌陷。耳机不说话，却陪人走过了很多段路。",
         specs:[["材料","聚合物 / 网罩"],["结构","壳 + 耳垫"],["声学","网孔阵列"],["状态","可用"]],
         explode:[-1.2,0,0],dist:1.15,cam:{p:[-4.93,1.16,4.64],t:[-0.9,0,0],z:1.5}},
        {n:"04",t:"右耳罩",en:"RIGHT EAR CUP",type:"part",nodes:["CupShell_1","CUpRing_1","EarPad_1","ShellRim_1","MeshHole_1_*","CupLogo_1","EarCup_1"],
         material:"聚合物 / 网罩 / 耳垫", structure:"与左耳罩对称的完整结构",
         use:"与左耳罩一起构成双声道，也分担同一段安静",
         note:"左右耳垫的磨损并不相同——总有一侧更早接触枕头。",
         specs:[["材料","聚合物 / 网罩"],["结构","壳 + 耳垫"],["声学","网孔阵列"],["状态","可用"]],
         explode:[1.2,0,0],dist:1.15,cam:{p:[4.93,1.16,4.64],t:[0.9,0,0],z:1.5}},
        {n:"05",t:"控制与拾音",en:"CONTROLS & MIC",type:"part",nodes:["PlayPause","VolumePlus","VolumeMinus","MicPort"],
         material:"聚合物 / 金属触点", structure:"耳罩外侧的按键与拾音孔",
         use:"不必掏出设备，就能暂停、调节、回应",
         note:"按键都很小，却常被按到。它们承担的是不想打断此刻的那些决定。",
         specs:[["材料","聚合物 / 金属"],["结构","按压键 + 拾音孔"],["操作","点按"],["状态","可用"]],
         explode:[0,-0.8,0.9],dist:1.2,cam:{p:[0.0,-2.61,5.22],t:[0,-0.5,0.3],z:1.45}},
        {n:"06",t:"充电盒与入耳式耳机",en:"CHARGING CASE & EARBUDS",type:"part",nodes:["CaseShell","CaseLid","CaseSeam","CaseLED","EarbudBody_*","EarbudStem_*","ChargeContact_*"],
         material:"陶瓷质感聚合物 / 金属充电触点", structure:"与头戴式耳机并存的另一种个人音频形态：带盖充电盒、两只入耳式耳机与触点",
         use:"在 2026 年，个人音频同时存在头戴与入耳两种形态；充电盒让耳机可以被随时带走与补充电量",
         note:"同一个档案里有两种形态。耳机不是一件物品，而是一种随时可携带的私人空间。",
         specs:[["形态","入耳式 + 充电盒"],["材料","聚合物 / 金属触点"],["结构","盒体 + 盒盖 + 双耳机"],["状态","示意组合"]],
         explode:[1.4,-0.7,0.4],dist:1.15,cam:{p:[4.3,1.6,4.4],t:[1.2,-.3,0],z:1.45}}
      ]
    },

    takeout:{
      units:"模型归一化单位 · 尺寸为估算",
      parts:[
        {n:"00",t:"整体包装",en:"COMPLETE PACKAGE",type:"whole",nodes:["*"],
         material:"纸浆 / 塑料薄膜", structure:"纸袋、餐盒与封带组成的一次性组合",
         use:"把一份食物从厨房带到桌前，通常在半小时内完成",
         note:"包装外侧印着精确到分钟的时间记录。食物被记住的是抵达，而不是被谁做好。",
         specs:[["材料","纸浆 / 塑料（估算）"],["结构","袋 + 盒 + 封带"],["尺寸","归一模型单位"],["状态","一次性"]],
         cam:{p:[0,0,6.2],t:[0,0,0],z:1}},
        {n:"01",t:"纸袋主体",en:"PAPER BAG",type:"part",nodes:["PaperBag","BagFoldFront","BagFoldBack","BagCrease_*","BagSideFold"],
         material:"复合纸浆", structure:"折痕明确的袋体，可折叠收纳",
         use:"容纳并保温，也把“刚送来”这件事写进纤维里",
         note:"油渍留在纸纤维里。它是这顿饭唯一没有被擦掉的补充记录。",
         specs:[["材料","复合纸浆（估算）"],["结构","折袋 + 侧褶"],["特征","油渍 / 折痕"],["状态","已使用"]],
         explode:[0,-0.6,0],dist:1.1,cam:{p:[0.0,1.45,6.67],t:[0,-0.2,0],z:1.3}},
        {n:"02",t:"提手开口",en:"HANDLE CUTOUTS",type:"part",nodes:["HandleHole_*"],
         material:"模切纸浆", structure:"袋体上部的两个模切开口",
         use:"让一只手就能带走整份食物",
         note:"提手边缘被压得发亮。一次性的物品，也会被认真对待。",
         specs:[["材料","纸浆"],["结构","模切开口"],["受力","手提"],["状态","完好"]],
         explode:[0,1.1,0],dist:1.35,cam:{p:[0.0,4.64,5.8],t:[0,0.9,0],z:1.5}},
        {n:"03",t:"餐盒与盒沿",en:"FOOD CONTAINER",type:"part",nodes:["FoodContainer","ContainerRim"],
         material:"纸浆 / 塑料内衬", structure:"带卷边的盒体，用于盛放食物",
         use:"让热气在抵达前尽可能留久一点",
         note:"盒沿上还留着指纹。有人急着把它打开，也有人小心地没让汤洒出来。",
         specs:[["材料","纸浆 / 内衬"],["结构","盒体 + 卷边"],["用途","盛放"],["状态","已开启"]],
         explode:[0,-1.0,0.4],dist:1.2,cam:{p:[0.0,-2.9,5.51],t:[0,-0.6,0],z:1.4}},
        {n:"04",t:"透明盖与封条",en:"LID & SEAL",type:"part",nodes:["TransparentLid","SealStrip","SealStamp"],
         material:"透明塑料 / 胶封", structure:"覆盖盒口的透明盖，附一次性封条与印章",
         use:"让食物在途中保持密封，也让打开成为明确的瞬间",
         note:"封条一旦撕开就无法复原。它用一个很小的动作，标记了“开始吃”的时刻。",
         specs:[["材料","塑料 / 胶封"],["结构","盖 + 封条"],["特征","一次性"],["状态","已撕开"]],
         explode:[0,1.0,0.5],dist:1.3,cam:{p:[0.0,3.77,5.51],t:[0,0.6,0.2],z:1.45}},
        {n:"05",t:"纤维封带",en:"FIBER BANDS",type:"part",nodes:["FiberBand_*"],
         material:"纸质纤维带", structure:"绕过包装的细带，用于固定与标识",
         use:"把散开的部件临时固定成一个整体",
         note:"纤维带上没有名字。它承担的是把许多人的劳动暂时捆在一起的角色。",
         specs:[["材料","纸纤维"],["结构","捆扎带"],["作用","固定"],["状态","完好"]],
         explode:[1.2,0,0],dist:1.25,cam:{p:[4.93,0.87,4.93],t:[0.8,0,0],z:1.4}}
      ]
    },

    photo:{
      units:"模型归一化单位 · 尺寸为估算",
      parts:[
        {n:"00",t:"整张照片",en:"COMPLETE PRINT",type:"whole",nodes:["*"],
         material:"相纸 / 覆膜", structure:"带白边的印刷图像，一角轻微卷起",
         use:"把某个瞬间固定下来，让它能被反复看见",
         note:"照片没有褪色，边缘却已经翘起。被保存下来的，是图像；被改变的，是纸。",
         specs:[["材料","相纸 / 覆膜（估算）"],["结构","白边 + 图像层"],["尺寸","归一模型单位"],["状态","轻微卷角"]],
         cam:{p:[0,0,6.0],t:[0,0,0],z:1}},
        {n:"01",t:"相纸与白边",en:"PAPER & BORDER",type:"part",nodes:["PhotoPaper","WhiteBorder"],
         material:"涂布相纸", structure:"白色边框围绕图像，便于手持与书写",
         use:"给图像一个可以拿在手里的实体边界",
         note:"白边上没有字。留白本身，也是一种保存的方式。",
         specs:[["材料","涂布相纸"],["结构","白边 + 基底"],["表面","哑光"],["状态","完好"]],
         explode:[0,-0.8,0],dist:1.0,cam:{p:[0.0,-2.61,5.8],t:[0,-0.4,0],z:1.35}},
        {n:"02",t:"图像层",en:"IMAGE LAYER",type:"part",nodes:["SkyBand_*","Sun","Hills","Foreground","PhotographicImage"],
         material:"印刷乳剂", structure:"由天空、太阳、山体与前景构成的图像区域",
         use:"记录一个具体时刻的光线、天气与位置",
         note:"图像里没有人。有时最想留下的，恰好是没有进入画面的东西。",
         specs:[["材料","印刷乳剂（估算）"],["结构","分层图像"],["色彩","自然光"],["状态","稳定"]],
         explode:[0,0,1],dist:1.2,cam:{p:[0.0,0.43,6.09],t:[0,0,0.4],z:1.45}},
        {n:"03",t:"覆膜与卷角",en:"LAMINATION & CURL",type:"part",nodes:["Lamination","CurledCorner"],
         material:"透明薄膜", structure:"覆盖图像的薄层，边角自然卷起",
         use:"保护图像表面，也把被翻看过的痕迹留在角上",
         note:"卷角说明它被拿出来过很多次。保存不是放进去，而是愿意再打开。",
         specs:[["材料","透明薄膜"],["结构","覆层 + 卷角"],["特征","可翻看"],["状态","轻微卷起"]],
         explode:[0.8,0.6,0.4],dist:1.35,cam:{p:[3.48,2.32,5.22],t:[0.5,0.3,0.2],z:1.5}},
        {n:"04",t:"边缘磨损",en:"EDGE WEAR",type:"part",nodes:["EdgeWear_*"],
         material:"相纸纤维", structure:"四边的轻微磨损与泛白",
         use:"记录这张照片被放进相册、钱包或抽屉的次数",
         note:"磨损最重的是右下角。那通常是拇指翻页时经过的地方。",
         specs:[["材料","相纸纤维"],["结构","边缘磨损"],["成因","反复翻阅"],["状态","自然痕迹"]],
         explode:[-1.1,-0.4,0],dist:1.3,cam:{p:[-4.35,0.58,5.22],t:[-0.7,-0.2,0],z:1.4}},
        {n:"05",t:"背面记录",en:"REVERSE NOTES",type:"part",nodes:["ReverseNote_*"],
         material:"墨迹 / 相纸背面", structure:"背面的数行手写记录",
         use:"给图像补上时间、地点和只有当事人才懂的注解",
         note:"背面的字比图像更像记忆本身——它说的是那一刻发生了什么。",
         specs:[["材料","墨迹 / 纸背"],["结构","手写行"],["内容","时间 / 备注"],["状态","可辨识"]],
         explode:[0,0,-1],dist:1.25,cam:{p:[0.0,1.45,-6.09],t:[0,0,-0.3],z:1.5}}
      ]
    },

    letter:{
      units:"模型归一化单位 · 尺寸为估算",
      parts:[
        {n:"00",t:"完整信件",en:"COMPLETE LETTER",type:"whole",nodes:["*"],
         material:"纸 / 墨 / 蜡 / 邮票", structure:"信纸折好放入信封，封口与邮票完整",
         use:"把一段需要认真说出的话，交给时间与距离",
         note:"它需要两天抵达，却会被保存二十年。慢，让一句话有了重量。",
         specs:[["材料","纸 / 墨 / 蜡"],["结构","信纸 + 信封"],["尺寸","归一模型单位"],["状态","已封缄"]],
         cam:{p:[0,0,6.2],t:[0,0,0],z:1}},
        {n:"01",t:"信纸",en:"LETTER SHEET",type:"part",nodes:["LetterSheet"],
         material:"书写纸", structure:"可折叠的单张信纸，带有折痕",
         use:"承载被逐字写下的内容",
         note:"折痕有三道。展开时，它们把阅读分成几次停顿。",
         specs:[["材料","书写纸（估算）"],["结构","单张 + 折痕"],["表面","吸墨"],["状态","已书写"]],
         explode:[0,-0.9,0.3],dist:1.15,cam:{p:[0.0,-2.9,5.51],t:[0,-0.5,0],z:1.4}},
        {n:"02",t:"手写内容",en:"HANDWRITING",type:"part",nodes:["InkLine_*","Signature"],
         material:"墨水 / 纸纤维", structure:"四行字迹与末尾签名",
         use:"让语气、停顿与犹豫留在纸上",
         note:"第一行被涂改过。被抹掉的部分，有时比写下来的更接近真心。",
         specs:[["材料","墨水 / 纸"],["结构","四行 + 签名"],["特征","墨色深浅"],["状态","可辨识"]],
         explode:[0,0,1],dist:1.2,cam:{p:[0.0,0.29,5.8],t:[0,0,0.3],z:1.5}},
        {n:"03",t:"信封结构",en:"ENVELOPE",type:"part",nodes:["Envelope","EnvelopeFront","EnvelopeFlap","FlapFold"],
         material:"牛皮纸", structure:"信封主体、正面、封盖与折线",
         use:"把私人的话暂时隐藏起来，直到收信人打开",
         note:"封盖的折线很整齐。有人认真地把它折好，像把话轻轻放下。",
         specs:[["材料","牛皮纸"],["结构","封盖 + 折线"],["用途","保护内容"],["状态","已封合"]],
         explode:[0,0.8,-0.4],dist:1.1,cam:{p:[0.0,3.48,5.51],t:[0,0.5,-0.2],z:1.35}},
        {n:"04",t:"火漆封印",en:"WAX SEAL",type:"part",nodes:["WaxSeal","WaxRim"],
         material:"蜡 / 压印", structure:"圆形蜡封，边缘有压痕",
         use:"用一个不可复原的痕迹，证明信被认真封好",
         note:"蜡封一压下去就无法重写。它把“决定说完”变成了一个物理事实。",
         specs:[["材料","封蜡"],["结构","圆封 + 边缘"],["特征","不可复原"],["状态","完整"]],
         explode:[0.8,0.4,0.6],dist:1.35,cam:{p:[3.77,2.03,5.22],t:[0.5,0.2,0.3],z:1.55}},
        {n:"05",t:"邮票",en:"POSTAGE STAMP",type:"part",nodes:["Stamp","StampPerfTop_*","StampPerfBottom_*"],
         material:"印刷纸 / 齿孔", structure:"带齿孔的邮票，贴在信封右上",
         use:"为一段话支付跨越距离的费用",
         note:"邮票的边缘有细密的齿孔。它让信件从一张纸，变成一段旅程。",
         specs:[["材料","印刷纸"],["结构","邮票 + 齿孔"],["作用","邮资凭证"],["状态","已贴附"]],
         explode:[-1.2,0.6,0],dist:1.3,cam:{p:[-4.64,2.03,4.93],t:[-0.8,0.3,0],z:1.5}}
      ]
    }
  };

  function matches(name,pattern){
    if(pattern==="*") return true;
    if(pattern.slice(-1)==="*") return name.indexOf(pattern.slice(0,-1))===0;
    return name===pattern;
  }
  function partOfNode(id,nodeName){
    var list=D[id]&&D[id].parts;
    if(!list) return 0;
    for(var p=1;p<list.length;p++){
      var pats=list[p].nodes;
      for(var i=0;i<pats.length;i++) if(matches(nodeName,pats[i])) return p;
    }
    return 0;
  }

  FAB.v8Data = {
    archive:D,
    partOfNode:partOfNode,
    matches:matches,
    vantages:[
      "ISOMETRIC / 等轴","FRONT / 正视","TOP / 俯视","DETAIL / 细节"
    ],
    /* camera presets blended with the part's own cam when reading */
    vantageCam:{
      whole:[0,0,6.4,0,0,0],
      iso:[4.4,3.2,5.0,0,0,0],
      front:[0,0.2,6.0,0,0,0],
      top:[0,6.2,0.01,0,0,0],
      detail:[2.6,1.4,3.6,0,0,0]
    }
  };
})();
