# 下雪工具箱

[Cloudflare Pages](https://xiaxuetoolbox.pages.dev/) · [GitHub Pages](https://srhovo.github.io/toolbox/)

这是下雪的程序入口页。直接发布根目录的 `index.html`，无需构建。首屏只显示入口和说明，点击后才加载各程序。仓库根目录的域名校验文件须保留。

| 程序 | 网页入口 | 安卓下载 |
| --- | --- | --- |
| 码单器 | [快速版，微信可直开](https://www.axureshow.com/project/pwVGoyaE/) · [无遮挡原入口](https://madan.pages.dev/) · [无遮挡备用](https://srhovo.github.io/madan/) | [蒲公英](https://www.pgyer.com/madanqi-android) · [备用 APK 8.4.58](https://gh-proxy.com/https://github.com/srhovo/madan/releases/download/v8.4.58/madan-8.4.58.apk) |
| 老板扣卡管理系统 | [CCM 网页版，含 ORCA 订单整理计算器](https://xiaxueccm.pages.dev/) | [老板扣卡管理](https://www.pgyer.com/xueccm) |
| 订单整理计算器 | [ORCA 独立版](https://xiaxueorca.pages.dev/) | [订单整理](https://www.pgyer.com/xueorca) |
| 冰箱管家 | [库存管理与菜谱推荐](https://srhovo.github.io/FridgeChef/) | 仅网页版 |

## 码单器

码单器会根据打开工具箱的环境选中对应分栏，微信优先于安卓。可以手动切换，切换分栏不会请求外部站点。

- **iOS / 网页**　快速版可能略有遮挡。两个无遮挡入口在联通网络下可能较慢。之前从工具箱进入网页版的用户请选「无遮挡版 · 原入口」。不同站点的本机记录不互通，换站前请先备份。工具箱右上角有「iOS 添加到主屏幕」指南。要保存码单器，请先在 Safari 中进入选好的码单器页面，再从共享菜单添加。
- **安卓 App**　启动快，支持离线使用和自动检查更新。用系统浏览器打开蒲公英，下载不顺时可选备用 APK。备用链接固定版本，更新时同步核对版本号与安装包。
- **微信**　可直接打开快速版，也可复制小程序链接 `#小程序://AxureShow/Lo2mfjqURgyDpWF`，发到微信聊天后点开。
- 「复制全部」生成一条可分享的说明，包含五个网址和小程序链接。快速版与微信网页版共用同一地址。需要其中一条时，点右上角「•••」单独复制。

## 其他工具与通用操作

- 在 CCM 的消费项目下方可以整理订单和结账。只想用原版计算器时，展开「单独使用 ORCA 订单整理计算器」。网页版保留原来的域名，避免因换站找不到本机账本。不同程序的本地数据不会由工具箱合并。
- 「复制链接」复制本项的网址。有安卓应用时一并复制下载地址。点卡片右上角的「•••」可以单独复制。没有剪贴板权限时可以长按文字复制。
- 在安卓微信或 QQ 中点下载，会提示用系统浏览器打开。工具箱只续跳到页面上列出的安卓下载地址。在 iPhone 微信或 QQ 里点安卓下载，会提示使用网页版，并提供复制链接的选项。

## 维护与验证

网址只在对应的 HTML 锚点里配置，小程序链接保存在 `#miniText` 中。整组分享、单条分享和外部浏览器续跳都使用实际的链接。更换地址时一起更新上表和测试中的预期地址。新工具直接链接正式站点，不将项目源码或安装包复制到导航页。

`tests/` 中的依赖仅用于开发验证。使用 Node.js 22 或更高版本，在包含历史提交的仓库中运行以下命令。

```sh
cd tests
npm ci
npx playwright install chromium webkit
npm test
npm run bench
npm run verify
```

- `npm test` 在本机临时端口验证两种引擎、七种视口、放大字体、分栏切换、链接与剪贴板回退、键盘与弹窗、微信和 QQ 的 UA 模拟、下载续跳及不启用脚本时的导航。外部页面与剪贴板由测试模拟。真机验收另需检查小程序唤起、安卓安装和 iOS 主屏幕启动。可用 `CHROMIUM_PATH` 和 `WEBKIT_PATH` 指定兼容浏览器。
- `npm run bench` 以 `da6dcae` 为基线，在 Chromium 390 × 844 视口交替打开两个版本。各预热两次后取 15 次独立打开的中位数。样式与布局耗时来自 Chromium 性能计数器，不含网络传输和完整绘制。页面高度以 CSS 像素计，首屏入口数统计操作区完整可见的主卡片。gzip 大小由本机压缩估算。
- `npm run verify` 仅在发布后使用。它会读取两个公开站点的普通入口和带内容版本号的入口，逐字节对比当前 HTML。合并前或部署、缓存尚未更新时会报告差异。
