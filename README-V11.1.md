# FUTURE ARCHAEOLOGY BUREAU / V11.1 — UNIFIED SIGNAL SYSTEM

本版本是在当前 V11 工作区上的整体优化与交互修复，没有重建项目，也没有删除标题 WebGL 封面、NOVA、五件文物、三维考察、时间透镜、生活观察、研究报告和最终档案等核心功能。

V11.1 的重点是：全站只使用一个 NOVA 数字生命体渲染器；统一深蓝黑 / 冷银 / 信号青 / 蓝紫的色彩系统；修正首页三维记忆核心的鼠标跟随方向；把生活观察从二选一升级为五级选择；让三维终端右下角的 NOVA 真正可点击；并为最终档案补上谢幕和三个真实操作。

## 启动

```bash
# 必须通过 HTTP 服务打开，不能直接双击 index.html
python3 -m http.server 4173
# 浏览器访问 http://127.0.0.1:4173/
```

Windows 可直接运行 `start-local.bat`，macOS / Linux 可运行 `start-local.sh`。

---

## 一、实际修改文件

| 文件 | 本轮改动 |
|---|---|
| `index.html` | 在 `v11.css` 之后加载最终覆盖层 `assets/css/v111.css`。脚本加载顺序保持不变。 |
| `assets/css/v111.css` | **新增**。统一设计令牌层；重映射旧变量；隐藏封面平面照片层；五级滑块、NOVA 信息通道、最终谢幕、确认弹窗、最终档案滚动修复。 |
| `assets/css/style.css` | 将旧版暖色 / 浅色硬编码替换为冷银、信号青、蓝紫体系。 |
| `assets/css/v10.css` | 同上，修复档案目录与目录卡的冷暖不一致。 |
| `assets/css/v8.css` | 同上，修复终端、观察与报告中的遗留棕 / 橙 / 绿硬编码。 |
| `assets/css/v9.css` | 同上，修复最终报告中的遗留暖色标签。 |
| `assets/css/v91.css` | 同上，统一 NOVA、封面与过渡层色板。 |
| `assets/js/nova-3d.js` | 统一四套 NOVA 光谱色板；新增 `farewell` 状态与速度；谢幕时加入舒展 / 亮度变化；新增共享标记 API `FAB.nova3d.markup(kind, state)`。 |
| `assets/js/app.js` | 新增 `novaStateOf()` / `novaMarkup()` / `mountNovaIfPresent()`；渲染前卸载旧 Canvas，渲染后统一挂载；替换全部旧人物 SVG 肖像调用；新增 `obsChoices`、`sessionEnded`、旧二选一存档迁移、`finalChoiceOf()`、`resetState()`；观察页改为五级滑块。 |
| `assets/js/data.js` | 为五件文物补充 `between` 和五条 `degrees` 文案。中间档是作者撰写的有效答案，不是占位符。 |
| `assets/js/v8-app.js` | 精简封面装饰；新增文物专属 NOVA 提示与观点；终端右下角改为真实按钮与动态面板；最终报告读取五级选择；移除静态 NOVA 封印，改为排印档案标记；加入 NOVA 谢幕、三个最终操作和确认弹窗。 |
| `assets/js/v91-cover-impl.js` | 停止让相机跟随鼠标反向移动；在指针桥中只反转一次屏幕 Y；把逐帧缓动改为基于时间的指数缓动；新增 `diag()`。 |
| `assets/js/v91-cover.js` | 向外部暴露 `FAB.cover3d.diag()` 用于真实浏览器验证。 |
| `.workbuddy/v111-browser-test.js` | **新增** V11.1 全真实浏览器验收脚本。 |
| `.workbuddy/v111-results.json` | **新增** 最终验收结果。 |
| `.workbuddy/v111-screenshots/` | **新增** 21 张流程截图。 |
| `.workbuddy/backups/v111-pre-20261202/` | 修改前备份。 |
| `.workbuddy/backups/v111-final-20261202/` | 本轮最终备份。 |

`README-V11.md`、`README-V10.2.md`、`README-V10.1.md` 与启动脚本均为历史文档 / 工具，未参与 V11.1 功能改动。

---

## 二、完成的修改

### 1. 全站 NOVA 数字生命体统一

- 封面、连接动画、序章、文物目录、三维终端、时间透镜、研究对话、最终谢幕现在都通过同一套 `FAB.nova3d` Canvas 渲染。
- 旧版 `FAB.v5.portrait(...)` 人物 SVG 肖像调用已全部替换为 `FAB.nova3d.markup(kind, state)`。
- 最终档案里的静态 `v91-nova-seal` 已移除，改为 `.v11-quote-mark` 排印档案标记；谢幕处的 NOVA 使用同一个动态渲染器。
- 情绪标签被映射到共享状态：`calm → idle`、`curious / focused → listening`、`puzzled / thinking → thinking`、`acknowledge → discovery`、`reflective → reflection`、`farewell → farewell`，另有 `connecting / speaking / archiving / formation` 供流程使用。
- 每次重渲染前先 `unmount()`，渲染后只挂一个 Canvas；浏览器实测终端与对话页均为 `canvas: 1`、`old: 0`。
- NOVA 使用 Canvas 2D，不占用三维终端的 WebGL 上下文；没有新增并行动画循环。

### 2. 全站视觉系统统一

- 新增最终令牌层：深空蓝黑 `#080B12`、深蓝 `#0B111B`、面板 `#151F2C`、冷银 `#E7EDF4`、信号青 `#67DCE5`、蓝 `#638BFF`、紫 `#A38BFF`、记忆暖橙 `#D5A477`。
- 旧变量如 `--ink`、`--paper`、`--v8-cream`、`--v8-sand`、`--p-ink`、`--v4-orange` 统一重映射。
- 旧 CSS 中的米色、沙色、棕色、绿色硬编码已替换为冷色研究档案色板。
- 暖橙不再作为全局底色，只保留给记忆、情绪和少量谢幕语义。
- 最终覆盖层最后加载，避免旧样式重新覆盖新令牌。

### 3. 首页简化与鼠标跟随修复

- 保留真实 WebGL `MEMORY CORE` 球体、标题、信号环、点云与五件文物索引。
- 移除了平面照片层 `.v10-cover-strata` 和大尺度装饰数字层 `.v11-cover-numerals`。
- 元信息数量减少，视觉重心回到三维核心与进入按钮。
- 修复方向问题：不再让相机按鼠标反方向位移；屏幕 Y 只反转一次；缓动改为时间基准，软件 WebGL 下也能及时响应并保持有界。
- 真实浏览器诊断结果：鼠标在左 `px ≈ -0.672`、右 `px ≈ 0.659`、上 `py ≈ 0.751`、下 `py ≈ -0.596`，方向与屏幕位置一致。

### 4. 生活观察升级为五级

- 滑块范围 `-2 / -1 / 0 / +1 / +2`，中间档有明确刻度标记。
- `0` 是有效答案，会真实写入 `state.obsChoices[artifactId]`，并显示两幅场景各 50% 混合和作者撰写的中间态反馈。
- 五件文物都有五条独立文案；极端档、邻近档和中性档不是简单复用。
- 点击左右标签仍可直接选择 `-2` / `+2`。
- 旧存档中的二选一 `state.obs.side = "a" | "b"` 会迁移为 `-2` / `+2`，不会丢失历史进度。
- 刷新后选择保持不变；最终报告读取全部五条选择并显示中性档。

### 5. 三维终端右下角 NOVA 可点击

- 原装饰 `div` 已改为真实 `<button data-nova-trigger>`，带 `aria-label` 和 `aria-expanded`。
- 点击后展开小面板，显示：
  1. 当前文物专属观察提示；
  2. NOVA 基于已存选择生成的个人观点；
  3. 五件文物当前进度。
- 同一文物反复点击会轮换提示，点击计数写入存档；实测提示从“观察屏幕之外的部分”轮换到“注意那些看不见的接缝”。
- 面板支持关闭按钮、再次点击按钮和 `Escape` 关闭，不会遮挡三维模型操作。

### 6. 最终档案谢幕与三个真实操作

- 最终报告加入五级生活观察摘要，五件文物全部显示，中性档读取正确。
- 移除静态 NOVA 印章，加入使用同一渲染器的 `farewell` 状态 NOVA 谢幕段落。
- 三个操作均有真实行为：
  - **END SESSION / 完成研究**：写入 `sessionEnded: true`，保留档案数据。
  - **START AGAIN / 重新开始**：先弹确认层，可选“保留进度返回首页”“清除进度重新开始”“取消”。只有明确选择清除才会调用 `resetState()`。
  - **BACK TO ARCHIVE / 返回档案**：回到 `#/archive`，保留全部记录。
- 修复最终档案无法滚动到底部的问题：在该路由下强制 `.page-host` 自身滚动，谢幕与按钮现在都可达。

### 7. Bug 排查与代码清理

- 排查并确认没有重复 NOVA Canvas、没有遗留人物 SVG 肖像、没有静态 NOVA 封印。
- 保持 V11 的请求 token、首帧验证、原子替换、WebGL 上下文恢复与失败重试机制。
- 75 个时间透镜热点仍全部可达，原 V11 的 23 项按钮审计全部保留并通过。
- 全流程无 JavaScript 页面错误。

---

## 三、真实浏览器验收

测试脚本：`.workbuddy/v111-browser-test.js`  
测试环境：真实 Chrome + SwiftShader WebGL，本地服务 `http://127.0.0.1:4173/`  
结果文件：`.workbuddy/v111-results.json`  
截图目录：`.workbuddy/v111-screenshots/`

最终一次完整运行输出：

```text
HOTSPOTS phone 15/15
HOTSPOTS earbuds 15/15
HOTSPOTS takeout 15/15
HOTSPOTS photo 15/15
HOTSPOTS letter 15/15
BUTTONS 34 passed 34
RESULT 65 passed / 0 failed
HOTSPOTS 75/75
ERRORS 0 []
```

验收覆盖：

- 标题封面 WebGL 装置、移除平面层、鼠标四方向跟随诊断；
- 开始研究 → 连接动画 → NOVA 序章 → 文物目录 → 三维考察 → 拆解 / 零件 / 视角 / 复原 → 时间透镜 → 研究对话 → 归档 → 报告 → 最终档案；
- 真实鼠标点击 / 拖动 / 滚轮、键盘 `E / O / T / Escape`、移动端触摸；
- GLB 请求失败后的错误面板与重试、WebGL 上下文丢失与恢复；
- 单一 NOVA 渲染器、终端 NOVA 面板、提示轮换、关闭行为；
- 五级滑块的极值、中性档、标签点击、持久化与最终报告读取；
- 谢幕、END SESSION、START AGAIN 的取消 / 保留 / 清除、BACK TO ARCHIVE；
- 1600×1000、1366×768、768×1024、390×844 下封面与观察页无横向溢出；
- 原 V11 的全部按钮与 75 个空间热点回归。

### 按钮专项

34 项专项断言全部通过，包括新增的：

- `NOVA FIELD CHANNEL`
- `FIVE-DEGREE SLIDER`
- `NEUTRAL IS A REAL ANSWER`
- `SLIDER EXTREMES + LABEL CLICKS`
- `FIVE DEGREE PERSISTENCE`
- `FINAL CURTAIN CALL`
- `END SESSION`
- `RESTART CONFIRMATION`
- `RESTART KEEP`
- `BACK TO ARCHIVE`
- `RESTART RESET`

原有 23 项 V11 按钮断言也全部通过。

### 截图

共 21 张，覆盖封面、连接、NOVA、目录、终端、NOVA 面板、拆解、零件、透镜、对话、归档、报告、五级观察、谢幕和移动端。

关键文件：

- `.workbuddy/v111-screenshots/01-cover.png`
- `.workbuddy/v111-screenshots/02b-pointer-sphere.png`
- `.workbuddy/v111-screenshots/06b-nova-channel.png`
- `.workbuddy/v111-screenshots/17-five-degree-observation.png`
- `.workbuddy/v111-screenshots/18-nova-farewell.png`
- `.workbuddy/v111-screenshots/19-mobile-observation.png`

---

## 四、尚未解决的问题 / 已知限制

本次 V11.1 验收没有失败项。以下为历史遗留或非本次范围的限制：

1. `earbuds.glb` 原始资产是头戴式耳机，而文物索引与叙事按 TWS 耳机盒表达；这是早期版本留下的源模型与文案差异，本轮未替换资产。
2. 拆解后的内部零件仍是基于原始 GLB 节点的程序化解释层，不是制造商工程图。
3. 浏览器测试使用 Windows Chrome + SwiftShader 软件 WebGL；不同 GPU 驱动下反射与透明材质可能略有差异。
4. 移动端已验证单点触摸拖动与点击，长时间连续多指手势未做专门优化。
5. 未在 Safari、Firefox 或真实移动设备浏览器上做矩阵测试。

---

## 五、备份与交付

- 修改前备份：`.workbuddy/backups/v111-pre-20261202/`
- 最终备份：`.workbuddy/backups/v111-final-20261202/`
- 最终验收脚本：`.workbuddy/v111-browser-test.js`
- 最终验收结果：`.workbuddy/v111-results.json`
- 最终截图：`.workbuddy/v111-screenshots/`

需要重新验收时，保持本地服务运行后执行：

```bash
node .workbuddy/v111-browser-test.js
```
