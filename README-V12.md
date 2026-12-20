# FUTURE ARCHAEOLOGY BUREAU / V12 — 空间化叙事重构与交付说明

本版本在 V11.3 最终版上**增量叠加**，没有重写路由、渲染器、状态系统、GLB 模型管线或 NOVA 数据。V12 只改变视觉语言、空间化交互与时间透镜的可见性/调试机制，V11.1—V11.3 的全部叙事与核心功能均保留。

修改前备份：`.workbuddy/backups/v12-pre-20261213/`  
修改后备份：`.workbuddy/backups/v12-final-20261213/`

## 启动

```bash
python3 -m http.server 4173
# 打开 http://127.0.0.1:4173/
```

Windows 可运行 `start-local.bat`，macOS / Linux 可运行 `start-local.sh`。

> 仍需通过本地服务器打开；`file://` 下浏览器会阻止 ES Module 与 GLTFLoader，三维终端无法显示。

---

## 一、设计来源与翻译方式

V12 参考了三个仓库，但**没有复制源码、图片或模型**，只提取了可迁移的交互原则：

| 参考 | 提取的设计语言 | 在本项目中的实现 |
|---|---|---|
| `reverieach/rhine-lab-art` | WebGL 氛围、粒子/视差、分幕转场 | 封面只保留一个指针场，`--pc-x/--pc-y` 直接写入 CSS 变量；章节切换使用分层扫描线、标签闪现与 820ms 电影级缓动；保留 NOVA 与场景 Canvas，不另起渲染循环。 |
| `Apollyonin/astra-theme-antigravity` | NASA-Punk 航电工作台、紧凑面板、明确 token | 新增统一 token：冷蓝黑 `#080D18`、面板 `#141F2E`、青 `#65DCE7`、蓝 `#7298FF`、紫 `#A795FF`，以及 display / UI / mono / stamp 四套字体层级；侧栏、顶栏、控制条、标签和按钮统一为仪表盘式密度。 |
| `zczxz3/STRATA` | 空间货架、焦点/虚化、状态连续 | 档案目录矩阵加入 3D perspective、键盘可聚焦卡片、焦点前移与同侪后退；选择文物时先聚焦再切场景，不改动既有路由和滚动保持逻辑。 |

整体仍以冷蓝黑为基底，暖橙只作为记忆/情感极弱点缀，不恢复旧版绿灰或棕黄大面积底色。

---

## 二、实际修改的文件

| 文件 | 改动 |
|---|---|
| `index.html` | 在 `v113.css` 之后加载最终覆盖层 `assets/css/v12.css`；在 `app.js` 之后加载 `assets/js/v12.js`。 |
| `assets/css/v12.css` | **新增**。V12 规范化设计系统、冷色 token 重映射、航电面板、空间货架、分幕转场、透镜三态信号、NOVA/观察/报告/最终档案的冷色统一、响应式与 `prefers-reduced-motion` 处理。 |
| `assets/js/v12.js` | **新增**。单一封面指针视差、档案卡片焦点增强、章节入场动画、NOVA 状态钩子、MutationObserver 挂接；提供 `FAB.v12.diag()` 与 `FAB.v12.lensDebug()`。 |
| `assets/js/v8-app.js` | 只改时间透镜：显式 marker 状态与 `--prox:0`、发现确认动画、resize/scroll/ResizeObserver 重算、辅助文案与 marker 解耦、开发者调试面板与诊断 API 扩展。 |

`assets/js/app.js`、`assets/js/v8-terminal.js`、`assets/js/nova-3d.js`、`assets/js/data.js` 以及全部 GLB/场景图均未改动。

### 交付前追加的两处可读性修正

并发首次回归时三个 Chrome 实例同时被外部分离，结果无效；改为单浏览器顺序重跑后，发现并修复了真实的 V12 对比度回退：

- `--v12-dim` 从 `#8A9CB1` 提到 `#9AAEC4`，侧栏次要标签在 `opacity:.78` 下仍达到可读阈值；
- `.topbar-dim{opacity:1!important}`，避免 V11.2 的透明度合成算法把 `DIGITAL FIELD ARCHIVE` 降到 `4.28:1`。

这两处只提高暗色界面上的次要文字亮度，不改变布局、配色方向或交互。

---

## 三、时间透镜信号消失的根因与修复

### 根因

旧版 marker 使用：

```css
opacity: calc(.12 + var(--prox) * .72)
```

但 `--prox` 在指针靠近之前没有初始化，浏览器按 `0` 计算，未发现状态长期停在 `0.12` 左右，肉眼几乎看不到。辅助文案开关又恰好控制唯一的脉冲提示，关掉辅助后就只剩“看不见的 marker”。此外，场景矩形只在透镜打开时采集一次，窗口 resize 或页面滚动后热点会漂移。

### V12 修复

1. `buildMarkers()` 创建 marker 时立即设置 `--prox:0` 和 `data-state="undiscovered"`；
2. CSS 给 marker 保证 `opacity:.62` 的可见基线，`--prox` 只负责靠近时的增强；
3. 三种显式状态：
   - `undiscovered`：稳定可见的青色实心信号 + 慢脉冲；
   - `near`：虚线环 + 快速脉冲 + proximity glow；
   - `found`：蓝色点、停止脉冲，并触发 `just-found` 确认动画；
4. `placeMarkers()` 在 resize、capture scroll 和 ResizeObserver 场景下重新计算；
5. `assistOn()` 只决定 NOVA 文字提示，**不再控制 marker 是否可见**；
6. 场景切换时重建 marker 状态，发现记录仍沿用原 localStorage 结构。

### 开发者调试模式

默认不显示，生产路径不会增加视觉噪音。两种开启方式：

- URL 追加 `?v12debug=1`；
- 控制台调用 `FAB.v12.lensDebug(true)`。

面板显示图像/舞台尺寸、鼠标坐标、当前场景、assist 状态、每个热点的原始坐标、屏幕坐标、可见性、遮挡情况、状态与发现记录。另有：

```js
FAB.v12.diag()      // V12 总体状态
FAB.v9LensDebug()   // 扩展后的透镜诊断对象
```

---

## 四、保留的核心功能

已实际复核，均未被 V12 覆盖层替换：

- NOVA 统一数字生命体：封面、序章、三维终端右下角、最终谢幕；
- 五件文物与真实 GLB：旋转、滚轮缩放、拆解/复位、场景切换、模型加载失败与重试；
- 时间透镜：15 场景 × 每场景 5 热点、发现记录、场景总结、跨文物反馈；
- 生活观察：每件文物 `-2 / -1 / 0 / +1 / +2` 五级选择，中性值有效；
- 研究报告、最终档案、导出、END / RESTART / ARCHIVE 与 NOVA 告别；
- V11.2 的本地交互滚动位置保持；
- V11.3 的透明目录缩略图与中央空白/失败提示；
- 键盘操作、`prefers-reduced-motion`、窄屏布局。

---

## 五、真实浏览器验收结果

环境：本地 Python HTTP 服务 `http://127.0.0.1:4173/`，Chrome + SwiftShader WebGL，Puppeteer 驱动；V12 验收后顺序重跑三套既有回归。所有脚本逐项输出 pass/fail，并捕获 `pageerror` 与 console error。

```text
V12 最终验收：58 passed / 0 failed
DESIGN_ROUTES 8 / 8
LENSES phone:5 earbuds:5 takeout:5 photo:5 letter:5
ERRORS 0 []

V11.1 回归：65 passed / 0 failed
BUTTONS 34 / 34 · HOTSPOTS 75 / 75 · ERRORS 0 []

V11.2 回归：36 passed / 0 failed
SCROLL_CHECKS 8 / 8 · COLOR_ROUTES 11 / 11 · ERRORS 0 []

V11.3 回归：24 passed / 0 failed
MODELS phone:PASS/55mesh/79colors  earbuds:PASS/74mesh/96colors
       takeout:PASS/21mesh/94colors photo:PASS/20mesh/55colors
       letter:PASS/21mesh/54colors
SCROLLS artifact selection 320→320 | five-degree slider 320→320
ERRORS 0 []
```

V12 浏览器检查覆盖：

- 8 条路由的 token、可读文字、冷色调背景与页面挂载；
- 档案 5 张空间卡片的 perspective、tabindex、焦点放大与同侪后退；
- 封面指针视差、Canvas 与唯一 NOVA Canvas；
- 五件文物各自的时间透镜：初始 marker 数、可见性、基线透明度、assist 关闭后保留、resize 后坐标重算、debug 面板、场景切换重建；
- 最终 NOVA、告别状态、三个最终动作与五个观察维度；
- 五度观察 slider 的 `-2` 至 `+2`；
- 桌面与窄屏响应式；
- 零 console/page error。

截图：`.workbuddy/v12-screenshots/`

- `01-spatial-archive.png`：空间货架与焦点深度；
- `02-cover.png`：冷色封面、视差与 NOVA；
- `03-lens-phone.png`：时间透镜信号与揭示层；
- `04-final.png`：最终档案与 NOVA 谢幕；
- `05-mobile-archive.png`：窄屏档案。

结果与日志：

- `.workbuddy/v12-results.json`
- `.workbuddy/v12-final-acceptance.log`
- `.workbuddy/v12-v111-regression-rerun.log`
- `.workbuddy/v12-v112-regression-final2.log`
- `.workbuddy/v12-v113-regression-final.log`

---

## 六、仍未覆盖的范围

- V12 验收环境为 Chrome + SwiftShader；未在 Safari、Firefox、真实 GPU 与移动真机上做矩阵测试；
- 调试面板是开发辅助，不提供生产 UI 入口；
- `earbuds.glb` 源模型与“TWS 耳机盒”文案的既有素材差异未改，仍属素材层问题，不属于本次视觉/透镜修复；
- 拆解零件是程序化演绎，不是工程图。

---

## 复测命令

在开始前确保本地服务器仍在 `127.0.0.1:4173` 运行；**不要并发启动三个浏览器回归脚本**。

```bash
node .workbuddy/v12-browser-test.js
node .workbuddy/v111-browser-test.js
node .workbuddy/v112-browser-test.js
node .workbuddy/v113-browser-test.js
```
