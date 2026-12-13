# 灵录官网

> L2 | Parent: ../AGENTS.md

- `index.html` 提供静态产品介绍、演示和下载。配乐库独立部署到 `/music/`。
- `site.config.json` 保存 Umami ID 与各平台的预览标签。
- `scripts/build.mjs` 根据平台配置生成下载入口、结构化数据和 Agent 清单。构建时计算 CSP 与资源版本。
- `viewfinder.js` 用 Three.js 绘制分层镜头、录制标和声波。浏览器按需加载。
- `public/app.js` 连接导航、实机图、章节跳转、弹窗和 SVG 播放头。动效失败时保留静帧。
- `public/styles.css` 定义基础样式、首屏和图库。`public/features.css` 定义功能、下载和页脚。
- `public/optics.css` 定义镜头控件、滚动入场、局部取景和波形。
- `public/assets/` 提供应用图标、静帧、截图、内置形象和分享卡。
- `public/downloads/` 存放演示工程与成片。`public/fonts/` 存放本地字体。
- `public/sw.js` 缓存图片和离线页。`public/site.webmanifest` 引用带版本的应用图标。
- `public/llms.txt` 约束安装流程。构建时注入下载表。
- `deploy/` 存放 Nginx 模板。正式站部署边界见 README。
- `music/` 由批量上架工具生成共用目录、试听资源和独立曲目页。
- `package.json` 与 `package-lock.json` 锁定构建依赖。`DESIGN.md` 记录设计和验收规则。

[PROTOCOL]: Update this header on change, then check AGENTS.md
