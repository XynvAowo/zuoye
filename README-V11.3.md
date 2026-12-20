# FUTURE ARCHAEOLOGY BUREAU / V11.3 — 三维模型加载与目录视觉融合修复

本版本在当前 V11.2 项目上直接修改。没有重建页面、没有删除功能、没有用静态图片替代三维模型，也没有改变文物模型本身的材质。

修改前备份：`.workbuddy/backups/v113-pre-20261202/`  
修改后备份：`.workbuddy/backups/v113-final-20261202/`

## 启动

```bash
python3 -m http.server 4173
# 打开 http://127.0.0.1:4173/
```

Windows 可运行 `start-local.bat`，macOS / Linux 可运行 `start-local.sh`。

> 必须通过本地服务器打开。直接双击 `index.html`（`file://`）会因浏览器禁止 ES Module 加载而使三维渲染器无法注册。

---

## 一、模型不加载的实际原因

五个 GLB 文件本身都在 `assets/models/` 下，文件名为全小写，实际的 HTTP 请求在本机服务器上均返回 200。因此问题不是文件丢失，而是加载链路上存在三个会表现为“中央空白”的缺陷：

1. **渲染器模块未注册时是静默空白。**  
   `bindTerm()` 无条件调用 `FAB.createTerminal()`。当 `v8-terminal.js` 这个 ES Module 没有加载成功（例如 `file://` 打开、模块请求失败、导入映射问题），`FAB.createTerminal` 不存在，`#v8-mount` 就一直保持空 DOM。顶部目录、右侧档案、底部控制栏和 NOVA 都来自另一个脚本，所以“框架正常、中央全空”，而且没有任何错误提示或重试入口。

2. **GLB 路径依赖文档所在目录。**  
   `v8-terminal.js` 与 `models.js` 都写死了文档相对路径 `assets/models/*.glb`。只要页面不是从项目根目录打开（子目录预览、非标准入口、带重写规则的预览服务），请求就会落到错误目录。V11.3 改为从模块自身 URL 解析 `../models/`，与页面路径和 hash 路由无关。

3. **容器首帧尺寸与裁剪面没有兜底。**  
   `resize()` 只在同步挂载时调用一次；若浏览器此时还没完成布局，Canvas 可能保持极小尺寸。同时观察区初帧如果相机/裁剪面参数不合适，模型会存在但不可见。V11.3 增加 `requestAnimationFrame(resize)` 与容器最小尺寸约束，并在缩略图生成时实际复现了“远裁剪面 100 导致模型完全不渲染”的情况（`triangles: 0`），把这一点作为明确的尺寸检查项。

另外，加载失败以前只依赖终端内部面板；如果失败发生在终端创建之前，则完全没有反馈。V11.3 让所有失败路径都显示明确面板。

---

## 二、修复模型加载所修改的文件

| 文件 | 改动 |
|---|---|
| `index.html` | 在 `v112.css` 后加载最终覆盖层 `assets/css/v113.css`。 |
| `assets/js/v8-terminal.js` | 新增基于 `import.meta.url` 的 `MODEL_ROOT/modelURL()`，所有 GLB 请求与错误信息统一走该入口；新增 `FAB.assetURL()`；观察区背景/雾色由绿灰 `#242925` 改为冷蓝黑 `#0D1420` / `#172436`；冷化半球光、主光、轮廓光与补光；挂载后追加 `requestAnimationFrame(resize)`。 |
| `assets/js/models.js` | `MODEL_ROOT` 同样改为模块相对 URL，避免旧版备用模型管线沿用文档相对路径。 |
| `assets/js/v8-app.js` | 新增 `showLoaderFailure()` 与 `bootTerminal()`：渲染器未注册时在中央显示真实失败面板（含重试按钮），并自动带缓存参数重新导入一次模块；成功后移除面板并走原有 `rebuild()` 路径，不新建第二套渲染系统。 |
| `assets/css/v113.css` | **新增**。统一三维观察区与目录背景；为 `#v8-mount` 增加加载占位与最小尺寸；为失败面板补充可读样式。 |

---

## 三、物品目录背景不融合的实际原因

两个叠加原因：

1. `assets/object-previews/*.webp` 五张缩略图本身就是**不透明的深绿灰底**（约 `#242925`），不是透明素材；
2. CSS 里 `.v91-oi-preview{background:var(--bg-tertiary)!important}` 又给图片容器加了一层独立底板，`.v91-oi-card` 也使用与终端不一致的旧绿灰/暖灰卡片底色。

所以物品后方出现明显矩形色块，和周围的蓝黑目录不是同一个颜色系统。

---

## 四、目录视觉修改的具体内容

- 五张缩略图全部**从真实 GLB 重新生成**：浏览器内 Three.js + GLTFLoader 渲染，`alpha:true`、`setClearColor(0,0)`，按模型实际包围盒自动居中与适配，导出透明 WebP。没有使用 CSS 滤镜去“洗掉”旧底色，也没有换成静态示意图。
- `.v91-oi-preview` 背景改为 `transparent`，移除旧遮罩，图片 `object-fit:contain`，材质与真实模型一致。
- 目录卡片、顶部文物切换条统一到 `#0B111B` / 深空蓝面板：
  - 未选中：透明底 + `rgba(150,180,215,.14)` 低对比边框；
  - 悬停：`rgba(103,220,229,.04)`；
  - 选中：`rgba(103,220,229,.08)` + `rgba(103,220,229,.42)` 边框 + 青色下沿与编号。
- 已完成/进行中状态仍用状态点与文字亮度区分，不再依赖大面积不同底色。
- 中央三维场景背景与雾色改为中性蓝黑，光照改为冷白/冷蓝，暖橙只保留为极弱的情感补光。文物模型材质未改动。

---

## 五、五件文物模型的实际测试结果

真实 Chrome + SwiftShader WebGL，本地服务器 `http://127.0.0.1:4173/`。验收脚本会截取中央区域并**解码像素**检查颜色数量与明暗跨度，因此不是只看“状态显示 READY”。

```text
V113_RESULT 24 passed / 0 failed
MODELS
  phone    55 meshes  77 color buckets  PASS
  earbuds  74 meshes  91 color buckets  PASS
  takeout  21 meshes 112 color buckets  PASS
  photo    20 meshes  62 color buckets  PASS
  letter   21 meshes  66 color buckets  PASS
GLB HTTP: 5 / 5 → 200
NO CONSOLE ERRORS: 0
```

已实际验证的交互：

- 五件文物通过顶部目录互相切换，切换后显示 ID、网格数与画布像素均正确；
- 拖拽旋转、滚轮缩放、拆解、复位、视角切换；
- 时间透镜开启后 Canvas 按设计隐藏、场景热点可见，ESC 关闭后模型重新显示；
- 右下角 NOVA 面板、右侧档案折叠；
- 观察页文物选择与五级滑块均保持原滚动位置（320 → 320）；
- 模拟 GLB 请求被拦截：中央显示“模型文件加载失败”和完整 URL，带“重新加载 / 重新初始化 / 返回档案”按钮；
- 模拟三维渲染器模块被拦截：中央显示“三维模型渲染器未能启动，中央观察区为空”和重试按钮，不再是空白；
- 1366×768、768×1024、390×844 下中央容器与 Canvas 尺寸均大于 100px 且模型已就绪。

同时重跑既有回归：

```text
V11.1: BUTTONS 34/34 · RESULT 65/0 · HOTSPOTS 75/75 · ERRORS 0
V11.2: RESULT 36/0 · SCROLL_CHECKS 8/8 · COLOR_ROUTES 11/11 · ERRORS 0
```

截图：`.workbuddy/v113-screenshots/`  
结果：`.workbuddy/v113-results.json`

---

## 六、是否仍存在未解决的问题

- 本机 HTTP 环境下五个 GLB 均能正常加载，未复现 404；本次修复针对的是会导致空白的加载链路与无反馈路径。若用户环境仍为空白，中央现在会直接显示具体原因和重试入口，而不是静默空白。
- `earbuds.glb` 源模型本身是一副头戴式耳机，与“TWS 耳机盒”的叙事描述不一致。这是既有素材问题，不属于本次加载/视觉修复范围，未改动模型文件。
- 拆解零件是程序化演绎，不是工程图。
- 测试环境为 Chrome + SwiftShader，未覆盖 Safari / Firefox、真机与 GPU 矩阵，也未做长时间多指手势测试。

---

## 复测命令

```bash
node .workbuddy/v113-browser-test.js
node .workbuddy/v112-browser-test.js
node .workbuddy/v111-browser-test.js
```
