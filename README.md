# Minnn 的个人主页

[个人主页](https://lsh33lxm.github.io/) · [学习专栏](https://lsh33lxm.github.io/books/) · [笔记仓库](https://github.com/lsh33lxm/minnn-learning-notes)

![Minnn 个人主页](assets/share.png)

主页展示正在做的 AI 工具与学习记录。学习专栏支持在线阅读、按章跳转和离线下载。GitHub Pages 从 main 分支根目录直接发布，阅读主页和浏览书目无需 JavaScript。

## 维护

在仓库目录下使用 Node.js 18 或以上版本。常规构建不需要安装依赖。

```sh
npm run build
npm run check
npm start
```

打开 [本地预览](http://127.0.0.1:4173/)。用 PORT 环境变量指定其他端口。

| 文件 | 用途 |
| --- | --- |
| `content/site.json` | 更新个人资料、精选项目、更多项目、电子书、学习笔记与更新时间 |
| `templates/index.html`、`templates/home.html` | 共用页面结构和首页简介 |
| `assets/` | 站点样式、插画、项目截图、书封和分享图 |
| `scripts/build.mjs` | 校验资料，生成首页、专栏、站点地图和 robots.txt |
| `books/network/index.html` | 计算机网络交互式电子书，直接维护的单文件 HTML |

新增书目时，在 `books` 数组复制一项，更新书名、章节、阅读和下载地址，在 assets 下添加以书目 id 命名的 SVG 封面。章节锚点按 `#ch00`、`#ch01` 顺序排列。本地书使用 `books/<目录名>/index.html`，并在预览服务允许的目录中登记。外部书使用 HTTPS 地址。

修改后重新构建，连同生成的 `index.html`、`books/index.html` 和 `sitemap.xml` 一起提交。Claude Code 走读仍由学习笔记仓库发布，离线包使用该仓库的 Release。

## 可选检查

```sh
npm install --no-save --package-lock=false playwright axe-core
npx playwright install chromium
node scripts/share-image.cjs
node scripts/check-browser.cjs
```

浏览器检查依赖已启动的本地预览服务，默认使用 4173 端口。可通过 CHECK_URL、CHECK_OUT 和 AXE_PATH 设置检查地址、报告目录和 axe 脚本路径。

## 截图来源

- [训典](https://fitness.maxminnn.cn/) 的公开产品首页。
- [走点](https://steps.maxminnn.cn/) 的公开登录页。
- [观复](https://github.com/lsh33lxm/career_agent_harness) 的 README 演示工作台。
- [BulletFarm](https://github.com/lsh33lxm/BulletFarm/blob/main/docs/screenshots/usage.png) 的用量看板局部。
