# FUTURE ARCHAEOLOGY BUREAU / V11.2 — READABLE SIGNAL SYSTEM

本版本在当前 V11.1 项目上直接修改，没有重建页面、没有删除功能，也没有替换任何三维模型或场景图片。重点只解决三个实际问题：

1. 深色背景上仍有深色文字；
2. 部分 UI 背景仍偏绿、偏暖、偏棕；
3. 局部交互后页面自动回到顶部。

修改前备份：`.workbuddy/backups/v112-pre-20261202/`  
修改后备份：`.workbuddy/backups/v112-final-20261202/`

## 启动

```bash
python3 -m http.server 4173
# 打开 http://127.0.0.1:4173/
```

Windows 可运行 `start-local.bat`，macOS / Linux 可运行 `start-local.sh`。

---

## 一、本次修改文件

| 文件 | 改动 |
|---|---|
| `index.html` | 在 `v111.css` 之后加载最终覆盖层 `assets/css/v112.css`。 |
| `assets/css/v112.css` | **新增**。统一文字色阶、背景变量、面板/按钮/弹窗文字、旧版遗留选择器覆盖、冷色光效、禁用态与交互态对比度。 |
| `assets/css/design-system.css` | 将遗留浅纸张文字色 `rgba(32,42,48,…)` 改为冷银浅色，修复观察、报告、NOVA、最终档案中的深色文字。 |
| `assets/css/v8.css` | 把 `#64758A` 提升为 `#8293A8`；将终端内深绿/灰黑硬编码背景改为蓝黑/深空色；修复 `.v8-idx-item` 使用浏览器默认浅色按钮底的问题。 |
| `assets/css/v9.css` | 把 `#64758A` 提升为 `#8293A8`，统一终端 HUD 与档案说明文字。 |
| `assets/css/v91.css` | 将封面、文物切换、对象索引里的旧绿灰/暖灰硬编码替换为冷银、蓝灰、信号青体系；移除棕黑与绿黑背景。 |
| `assets/css/v10.css` | 将档案卡中的米白纸张底、暖棕强调、深色说明文字替换为冷蓝面板与浅色文字。 |
| `assets/js/app.js` | 从根源修复滚动重置：路由感知渲染、双滚动容器记录/恢复、所有局部交互改用保持位置的重渲染路径；同哈希导航不再回顶。 |
| `assets/js/v8-app.js` | V8/V11 渲染器同样改为路由感知的滚动保持；修复动态生成的内联暗色/青绿文字颜色。 |
| `.workbuddy/v112-browser-test.js` | **新增** 本轮真实浏览器验收脚本。 |
| `.workbuddy/v112-color-scan.js` | **新增** 计算样式对比度与背景色诊断脚本。 |
| `.workbuddy/v112-results.json` | **新增** 本轮验收结果。 |
| `.workbuddy/v112-screenshots/` | **新增** 8 张视觉/滚动截图。 |
| `.workbuddy/v111-browser-test.js` | 热点回归中的 `enterTerm` 改为带 cache-bust 的完整加载，消除哈希复用造成的测试偶发失败；不改应用逻辑。 |

---

## 二、文字与背景统一内容

### 1. 统一文字色阶

新增最终覆盖层中的完整色阶：

- 主标题 / 重要内容：`#F0F4FA`
- 正文：`#D5DFEA`
- 次级说明：`#A6B5C7`
- 弱化标签：`#8293A8`
- 主要交互文字：`#EAFBFF`
- 禁用状态：`#7C8DA3`（在 `#718096` 基础上微调，保证在冷色底上达到 4.5:1 以上）
- 强调色：青 `#67DCE5`、蓝 `#638BFF`、紫 `#A38BFF`
- 暖橙 `#D5A477` 仅保留给记忆/情感语义，不再作为背景

同时把旧变量 `--v8-umber`、`--fab-faint`、`--p-ink`、`--v4-ink`、`--ink`、`--steel` 等统一重映射到新色阶，避免旧版选择器单独覆盖。

### 2. 修复深色背景上的深色文字

实际根因不是单一页面漏改，而是旧版浅纸张设计层 `design-system.css` 仍以 `rgba(32,42,48,0.7…)` 作为正文色；V10/V11 虽然把背景换成深色，却没有替换这些写死的文字颜色。另有 V8/V9/V91 中大量 `#64758A`、绿灰 `#69726a`、暖灰 `#7a7466` 等低对比文字。

修复方式：

- 在 `design-system.css` 源头把 `rgba(32,42,48,…)` 文字色改成冷银浅色；
- 在 `v8.css` / `v9.css` 源头把 `#64758A` 提升为 `#8293A8`；
- 在 `v91.css` / `v10.css` 源头替换绿灰、暖灰文字；
- 在 `v112.css` 中对所有遗漏的旧选择器做最终覆盖；
- 修复动态生成的 `color:#666B63`、`color:#61ACAE`；
- 修复浏览器默认按钮底色导致的 `.v8-idx-item` 浅底浅字。

受影响区域包括：NOVA 对话、文物档案、三维终端、时间透镜、生活观察、研究报告、最终档案、所有弹窗/提示框/底部操作区。

### 3. 统一背景色

新增变量：

```css
--bg-primary:#080B12;
--bg-secondary:#0D1420;
--bg-tertiary:#121C2A;
--panel-primary:#141F2D;
--panel-secondary:#182433;
--border-primary:rgba(150,180,215,.18);
--border-secondary:rgba(150,180,215,.10);
```

实际替换的旧背景来源：

- `v91.css`：封面尾段 `#050605`、对象索引 `#0e100e/#111310/#171a17/#1b1e1b/#1c1f1b`、深绿点 `#343a35`、青绿 HUD `#1d5c5e`；
- `v8.css`：终端短键栏 `#080a08`、档案卡渐变 `#141713`、NOVA 背景 `#1a1d18`、舞台 `#141614`、设置面板 `#101210`、虚线 `#3a403a`；
- `v10.css`：档案卡 `rgba(246,242,232,.66)`、`#d9d5c9`、暖棕进度 `#a87c50`；
- `v112.css`：最终覆盖 `.v8-term-head`、`.v8-stage-hint`、`.v101-tool`、`.v8-settings-overlay`、`.v8-index-overlay`、`.v91-oi-preview` 等。

计算样式扫描结果：**11 个章节全部无偏绿/偏暖/偏棕 UI 背景**。三维模型材质未改动。

---

## 三、滚动位置重置的根本原因与修复

### 根本原因

1. `assets/js/app.js` 的 `render()` 在每次重渲染结尾无条件执行：
   ```js
   pageHost.scrollTop = 0;
   ```
2. `assets/js/v8-app.js` 的 `FAB.v8.render()` 也无条件执行：
   ```js
   var host = c.page.parentNode; if (host) host.scrollTop = 0;
   ```
3. 大多数局部交互直接调用 `render()`，而不是项目已有的 `rerenderKeepScroll()`。
4. `goto(hash)` 在 `location.hash === hash` 时也调用 `render()`，因此同章节阶段切换同样回顶。
5. 滑块本身已做局部 DOM 更新，但同页的文物选择、方向展开/选择、NOVA 对话动作、最终档案折叠/保存等都会走整页重渲染。

### 修复方式

- 新增 `routeKey(view/param)`，只有章节或参数真正变化时才从头开始。
- 新增 `readScroll()` / `writeScroll()`，同时记录并恢复真正的滚动容器：桌面端 `#page-host`、小屏文档滚动。
- 局部重渲染统一走 `rerenderKeepScroll()`；临时关闭平滑滚动以避免恢复时被动画拉走，下一帧恢复原样式。
- `goto(sameHash)` 改为 `rerenderKeepScroll()`，同章节阶段切换不再回顶。
- 在 V8 渲染器内部也做同样的路由感知处理，避免两层渲染器互相把位置清零。
- 没有使用固定延迟反复 `scrollTo`，也没有把所有交互“统一恢复到顶部”。

### 验证过的交互

在页面中部或滑块位置操作后，滚动位置保持不变：

- 生活观察文物选择；
- 五级滑块拖动；
- 生活方向展开/选择；
- 研究报告自动保存输入；
- 最终档案折叠与保存；
- NOVA 局部历史；
- 终端 NOVA 面板。

明确的章节切换仍从顶部开始；浏览器未刷新。

---

## 四、实际测试结果

### 1. V11.2 专项验收

脚本：`.workbuddy/v112-browser-test.js`  
结果：`.workbuddy/v112-results.json`  
截图：`.workbuddy/v112-screenshots/`

```text
V112_RESULT 36 passed / 0 failed
SCROLL_CHECKS 8 passed 8
COLOR_ROUTES 11 clean 11
ERRORS 0 []
```

覆盖：

- 11 个章节的计算样式文字对比度与背景色温；
- 8 个滚动位置保持场景；
- 无 `href="#"` 空链接；
- 表单内按钮均有正确 `type`；
- 报告输入不触发页面刷新；
- 明确章节切换仍从顶部开始；
- 五级滑块、真实 GLB、NOVA 面板冒烟检查。

### 2. V11.1 全量回归

脚本：`.workbuddy/v111-browser-test.js`

```text
BUTTONS 34 passed 34
RESULT 65 passed / 0 failed
HOTSPOTS 75/75
ERRORS 0 []
```

原 V11.1 的 65 项流程断言、34 项按钮检查、75 个空间热点、失败/重试/WebGL 恢复、键盘与移动端触摸全部通过。

### 3. 截图

`.workbuddy/v112-screenshots/` 共 8 张：

- `01-cover-readable.png`
- `02-final-readable.png`
- `03-observation-scroll.png`
- `04-directions-scroll.png`
- `05-report-scroll.png`
- `06-final-scroll.png`
- `07-nova-scroll.png`
- `08-nova-panel.png`

---

## 五、仍然存在的问题

本轮验收没有失败项。以下为历史遗留或非本轮范围限制：

1. `earbuds.glb` 原始资产是头戴式耳机，而文物索引与叙事按 TWS 耳机盒表达；未替换资产。
2. 拆解后的内部零件仍是基于原始 GLB 节点的程序化解释层，不是制造商工程图。
3. 浏览器测试使用 Windows Chrome + SwiftShader 软件 WebGL；不同 GPU 驱动下反射/透明材质可能略有差异。
4. 未做 Safari、Firefox 与真实移动设备浏览器矩阵测试。
5. 长时间连续多指手势未做专门优化。

---

## 六、复测命令

保持本地服务运行后：

```bash
node .workbuddy/v112-browser-test.js
node .workbuddy/v111-browser-test.js
```
