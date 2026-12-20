# FUTURE ARCHAEOLOGY BUREAU / V11 — SIGNAL & DISCOVERY

本版本直接修改当前工作区的 V10.2 网站，没有重建项目。全部交互与美术改动都落在原文件中，并新增一个最后加载的样式层 `assets/css/v11.css`。

## 启动

```bash
# 本地 HTTP 服务（必须使用服务端，不能直接双击 index.html）
python3 -m http.server 4173
# 浏览器打开 http://127.0.0.1:4173/
```

Windows 可直接运行 `start-local.bat`。

## 一、实际修复说明（P0）

### 1. 三维按钮失效与无反馈
- `data-v8-mode="investigation"` 按钮原先只有 HTML、没有任何监听器；已接入真实路由切换。
- 零件索引点击原先只调用 `term.cursor()`，只换纸面档案、不聚焦真实零件；新增 terminal API `focus(i)`，现在会真实移动对应网格零件、将其余零件转为幽灵材质并更新档案纸。
- 模型加载期间原有无统一禁用态；新增 `setBusy()`，拆解 / 视角 / 复位 / 透镜 / 折叠 / 机位按钮在 GLB 未就绪时显示禁用原因，READY 后自动恢复。
- MORE 中原先没有重载入口，而错误提示却写着"请使用面板中的重新加载"；已加入真实 `RELOAD` 按钮，调用 `term.reload()` 并反馈结果。
- 相同文物重复点击原先静默返回；现在给出明确提示。
- `EXPLODE` 点击后按钮现在真实变为 `ASSEMBLE / 复原`，RESET 会同步复原标签。
- 修复 `Escape` 被旧版全局处理器拦截后直接跳回档案、销毁三维会话的问题；观察终端内的 Escape 现在只关闭当前浮层 / 退出拆解 / 关闭透镜。
- 修复文物索引浮层 `.show` 后 `visibility` 过渡导致前 ~350ms 点击穿透到 WebGL canvas 的问题；浮层现在打开即可点击。
- 增加 `term.snapshot()` 中的 `rotX / rotY / camera / target / offsets` 诊断字段，测试可以直接验证镜头和零件确实移动，而不是只看按钮状态。

### 2. Canvas / 层级 / 生命周期
- 复核 `.v8-overlay`、`.v8-lens-ui`、故障面板、转场层的 `pointer-events`；隐藏层不再占据交互区域。
- 新增 stage nav 后重新固定 `.v8-term` 的 grid rows，避免文物切换条被拉伸占用三维视窗。
- 防止 `commitArtifact` 与 `bindTerm` 重复创建 TIME LENS；切换文物后零件索引、索引浮层、档案纸均重新绑定。
- 修复宽屏 `object-fit: cover` 裁切导致信件场景 L-01-05 热点落在可视舞台之外、无法停留触发的问题；现在热点标记与判定位置统一夹取到可见边缘，75 个热点全部可达。
- 保留 V10.1 的请求 token、首帧验证、原子替换、上下文恢复与失败重试机制；本轮未用图片 / SVG 冒充三维模型。

### 3. 模型与镜头
- `focus()` 与 `read()` 分离：选择 ≠ 已读，未完成内容不会被错误标记。
- 滚轮缩放、拖动旋转、键盘、触摸均触发真实状态变化并写入轻量研究记录。

## 二、研究阶段引导（P1 / P2）

- 新增统一五阶段路径：`01 OBJECT SELECTION / 02 STRUCTURAL OBSERVATION / 03 TIME LENS / 04 RESEARCH DIALOGUE / 05 ARCHIVE`，出现在三维考察、TIME LENS 与研究对话中。当前阶段高亮，已完成阶段用克制 ✓，所有阶段仍可自由点击进入。
- 三维操作后（旋转 / 拆解 / 视角 / 读取任一零件即满足条件）触发一次 NOVA 引导，使用五件文物各自指定的过渡文本，主按钮真实进入当前文物的时间透镜；辅助按钮为继续观察 / 切换文物。引导只出现一次，不反复弹窗。
- 时间透镜发现 5 个热点或点击 `NEXT STAGE` 后触发第二次 NOVA 引导，主按钮真实进入研究对话并带入实际发现数量；不需要找齐 15 个热点。
- 研究对话完成后提供归档当前文物、选择下一件文物、生成当前研究报告；归档只标记用户主动完成的章节，热点 / 零件读取状态保持真实数值。
- 阶段状态、操作记录和引导已显示记录保存在 `localStorage`，刷新后不丢失。

## 三、美术升级（P3 — P6）

- 新增统一多光谱数字档案色板（深空黑 / 数字深蓝 / 冷银白 / 电光蓝 / 信号青 / 光谱紫 / 荧光绿 / 记忆暖橙），全部页面仍在同一深色体系内，不再出现浅色整页切换。
- 标题 MEMORY CORE 扩展为真实 WebGL 装置：玻璃切片、信号环、点云、五件文物线稿索引、描边标题、档案元信息、空间扫描线、大尺度编号；`BEGIN EXPLORATION` 入口提高对比度。
- 连接动画增加光谱流线、档案坐标点阵和渐变进度；NOVA 待机 / 倾听 / 思考 / 发现 / 反思使用不同的冷暖与光谱倾向，并平滑插值过渡。
- 三维考察维持无展示台、无圆形底座、连续暗空间；只保留真实 GLB、物理材质、轮廓光与无边界软阴影。
- TIME LENS 未发现热点改为低透明蓝灰，靠近增强为信号青，扫描中显示旋转虚线环，发现瞬间短暂荧光绿后恢复稳定青色。
- 档案目录与最终报告采用不对称网格、文物专属强调色、描边标题与光谱细线，保留出版物式数字人文档案结构。

## 四、真实浏览器验收

测试脚本：`.workbuddy/v11-browser-test.js`（真实 Chrome + SwiftShader WebGL，非内部函数调用）。
结果：`.workbuddy/v11-results.json`。截图：`.workbuddy/v11-screenshots/`。

- 用户流程：封面 → 开始研究 → 连接动画 → NOVA 序章 → 文物目录 → 三维观察 → 拆解 → 零件档案 → 复原 → 视角 → NOVA 下一阶段 → 时间透镜 → NOVA 研究对话 → 归档 → 切换文物 → 报告 → 刷新验证存档。
- 真实操作包括鼠标点击 / 拖动 / 滚轮、键盘 1–5 / E / O / T / Escape、移动端触摸、请求拦截后的失败重试、WebGL 上下文丢失恢复。
- 最终断言：`RESULT 41 passed / 0 failed`，按钮专项 `23 passed / 23`，空间热点 `75 / 75`，页面错误 `0`。
- 75 个热点全部通过移动透镜真实停留触发；拆解验证零件坐标变化，视角验证摄像机实际位移，零件档案验证真实零件高亮。

### 按钮专项结果

| 按钮 / 操作 | 预期 | 实测 |
|---|---|---|
| EXPLODE | 零件分离，按钮变 ASSEMBLE | 通过 |
| ASSEMBLE | 模型复原 | 通过 |
| VIEW | 机位菜单打开 | 通过 |
| VANTAGE 俯视 | 摄像机实际移动 | 通过 |
| FLIP | 模型翻面 | 通过 |
| RESET | 镜头 / 拆解 / 翻面复原 | 通过 |
| DRAG ROTATE | 旋转值改变 | 通过 |
| WHEEL ZOOM | 半径改变 | 通过 |
| PART SELECTION | 真实零件高亮 + 档案更新 | 通过 |
| READ RECORD | 已读状态写入存档 | 通过 |
| STUDIO / DARKROOM | 光照切换 | 通过 |
| MORE MENU | 设置浮层打开 | 通过 |
| RELOAD MODEL | 真实 GLB 重载 | 通过 |
| OBJECT INDEX | 五件文物预览浮层 | 通过 |
| ARTIFACT SWITCH | 模型与档案同步切换 | 通过 |
| KEYBOARD E / O / T | 拆解 / 索引 / 透镜 | 通过 |
| NOVA CUE 主按钮 | 真实进入时间透镜 | 通过 |
| LENS NEXT | 真实进入研究对话 | 通过 |
| ARCHIVE ARTIFACT | 仅归档已完成章节 | 通过 |
| REPORT | 进入研究报告 | 通过 |

### 截图

`01-cover`、`02-cover-detail`、`03-connection`、`04-nova-dialogue`、`05-archive`、`06-terminal`、`07-explode`、`08-part-detail`、`09-nova-guidance`、`10-time-lens`、`11-lens-guidance`、`12-research-dialogue`、`13-archived`、`14-report`、`15-mobile-cover`、`16-mobile-terminal`。

## 五、尚未解决的问题 / 已知限制

1. `earbuds.glb` 原始资产是头戴式耳机，而文物索引与叙事按 TWS 耳机盒表达；这是源模型与文案的历史差异，本轮未替换资产。
2. 拆解后的内部零件仍是依据原始 GLB 节点做的程序化解释层，不是制造商工程图。
3. 浏览器测试使用 Windows Chrome + SwiftShader 软件 WebGL；不同 GPU 驱动下的反射 / 透明材质可能略有差异。
4. 移动端触摸可稳定拖动与点击，但长时间连续多指手势未做专门优化。
