# 下雪工具箱

[Cloudflare Pages](https://xiaxuetoolbox.pages.dev/) · [GitHub Pages](https://srhovo.github.io/toolbox/)

这是下雪的程序入口页。直接发布根目录的 `index.html`，无需构建。首屏只显示入口和说明，点击后才加载各程序。仓库根目录的域名校验文件须保留。

| 程序 | 网页入口 | 安卓下载 |
| --- | --- | --- |
| 码单器 | [网页版](https://madan.pages.dev/) | [下载](https://www.pgyer.com/madanqi-android) |
| 老板扣卡管理系统 | [CCM 网页版，含 ORCA 订单整理计算器](https://xiaxueccm.pages.dev/) | [老板扣卡管理](https://www.pgyer.com/xueccm) |
| 订单整理计算器 | [ORCA 独立版](https://xiaxueorca.pages.dev/) | [订单整理](https://www.pgyer.com/xueorca) |
| 冰箱管家 | [库存管理与菜谱推荐](https://srhovo.github.io/FridgeChef/) | 仅网页版 |

## 使用

- 在 CCM 的消费项目下方可以整理订单和结账。只想用原版计算器时，展开「单独使用 ORCA 订单整理计算器」。网页版保留原来的域名，避免因换站找不到本机账本。不同程序的本地数据不会由工具箱合并。
- 「复制链接」复制本项的网址。有安卓应用时一并复制下载地址。点卡片右上角的「•••」可以单独复制。没有剪贴板权限时可以长按文字复制。
- 微信或 QQ 的移动端内置浏览器会提示从系统浏览器打开安卓下载页。工具箱仅自动续跳到当前列出的安卓下载地址。iPhone 用户可在页面下方查看添加到主屏幕的步骤。

## 维护与验证

链接只在对应的 HTML 锚点里配置。整组分享、单条分享和外部浏览器续跳都使用实际的链接。更换地址时一起更新上表和测试中的预期地址。新工具直接链接正式站点，不将项目源码或安装包复制到导航页。

`tests/` 中的依赖仅用于开发验证。使用 Node.js 22 或更高版本，在包含历史提交的仓库中运行以下命令。

```sh
cd tests
npm ci
npx playwright install chromium webkit
npm test
npm run bench
npm run verify
```

- `npm test` 在本机临时端口验证两种引擎、七种视口、链接与剪贴板回退、键盘与弹窗、微信和 QQ 的 UA 模拟、旧版下载片段及不启用脚本时的导航。下载页由测试拦截，不下载或安装应用。可用 `CHROMIUM_PATH` 和 `WEBKIT_PATH` 指定兼容浏览器。
- `npm run bench` 以 `912b9d8` 为基线，在 Chromium 390 × 844 视口交替打开两个版本。各预热两次后取 15 次独立打开的中位数。样式与布局耗时来自 Chromium 性能计数器，不含网络传输和完整绘制。页面高度以 CSS 像素计，首屏入口数统计操作区完整可见的主卡片。gzip 大小由本机压缩估算。
- `npm run verify` 仅在发布后使用。它会读取两个公开站点的普通入口和带内容版本号的入口，逐字节对比当前 HTML。合并前或部署、缓存尚未更新时会报告差异。
