# 下雪工具箱

[Cloudflare Pages](https://xiaxuetoolbox.pages.dev/) · [GitHub Pages](https://srhovo.github.io/toolbox/)

这是下雪的程序入口页。直接发布根目录的 `index.html`，无需构建。首屏只显示入口和说明，点击后才加载各程序。仓库根目录的域名校验文件须保留。

| 程序 | 网页入口 | 安卓下载 |
| --- | --- | --- |
| 码单器 | [快速版，微信可直开](https://www.axureshow.com/project/pwVGoyaE/) · [无遮挡原入口](https://madan.pages.dev/) · [无遮挡备用](https://srhovo.github.io/madan/) | [蒲公英](https://www.pgyer.com/madanqi-android) · [备用 APK 8.4.58](https://gh-proxy.com/https://github.com/srhovo/madan/releases/download/v8.4.58/madan-8.4.58.apk) |
| 老板扣卡管理系统 | [原入口](https://xiaxueccm.pages.dev/) · [备用](https://srhovo.github.io/ccm/) · [微信直开](https://www.axureshow.com/project/87tqoLph/) | [蒲公英](https://www.pgyer.com/xueccm) · [备用 APK 2.0.1](https://xiaxueccm.pages.dev/ccm-2.0.1.apk) |
| 订单整理计算器 | [ORCA 独立版](https://xiaxueorca.pages.dev/) | [订单整理](https://www.pgyer.com/xueorca) |
| 冰箱管家 | [原入口](https://srhovo.github.io/FridgeChef/) · [备用](https://xiaxuefridge.pages.dev/) · [微信直开](https://www.axureshow.com/project/W2dy17fD/) | [蒲公英](https://www.pgyer.com/bingxiangguanjia) · [备用 APK 1.0.1](https://xiaxuefridge.pages.dev/fridge-1.0.1.apk) |

## 轻点与长按

三张卡的「iOS / 网页」和「安卓 App」入口轻点会尝试复制并打开同一个网址，按住约 0.55 秒只复制。键盘按 Enter 打开，点「•••」可单独复制。浏览器拒绝复制时仍可跳转，长按复制失败时提供手动复制。扣卡和冰箱的下载保留备份确认。

普通浏览器直接访问所选网址。微信、QQ 和可识别的内嵌浏览器里，可从菜单选择 Safari 或系统浏览器打开。网页通过 #go= 续跳，安卓下载通过 #dl= 续跳，两者分别只接受对应的页面原有地址。如果应用不保留片段，可粘贴弹窗内的链接。微信分栏的快速版仍可直开。

## 码单器

码单器会根据打开工具箱的环境选中对应分栏，微信优先于安卓。可以手动切换，切换分栏不会请求外部站点。

- **iOS / 网页**　快速版可能略有遮挡。两个无遮挡入口在联通网络下可能较慢。之前从工具箱进入网页版的用户请选「无遮挡版 · 原入口」。不同站点的本机记录不互通，换站前请先备份。工具箱右上角有「iOS 添加到主屏幕」指南。要保存码单器，请先在 Safari 中进入选好的码单器页面，再从共享菜单添加。
- **安卓 App**　启动快，支持离线使用和自动检查更新。用系统浏览器打开蒲公英，下载不顺时可选备用 APK。备用链接固定版本，更新时同步核对版本号与安装包。
- **微信**　可直接打开快速版，也可复制小程序链接 `#小程序://AxureShow/Lo2mfjqURgyDpWF`，发到微信聊天后点开。
- 「复制全部」生成一条可分享的说明，包含五个网址和小程序链接。快速版与微信网页版共用同一地址。需要其中一条时，点右上角「•••」单独复制。

## 其他工具与通用操作

三款工具都支持 iOS / 网页、安卓 App 和微信分栏。每张卡的选择独立，记录与账本只保存在当前入口。主屏幕图标由各站点提供。

- 老板扣卡管理小程序为 `#小程序://AxureShow/tAUAuDGoVk7yflH`。
- 冰箱管家小程序为 `#小程序://AxureShow/lv7UwBYhuF7kuNq`。
- 安卓扣卡 2.0.1 和冰箱 1.0.1 开始使用长期签名。已安装扣卡 2.0.0 或冰箱 1.0.0 可继续使用应用内网页更新。换装前先导出并核对账本和小票方案，冰箱请先截图记录库存与评分。
- 在 CCM 的消费项目下方可以整理订单和结账。只想用原版计算器时，展开「单独使用 ORCA 订单整理计算器」。网页版保留原来的域名，避免因换站找不到本机账本。不同程序的本地数据不会由工具箱合并。
- 每张卡片的「复制全部」包含各自的五个网址、一个小程序短链和使用提示。点「•••」可单独复制。ORCA 独立版另有复制入口。
- 在安卓微信或 QQ 中点下载，会提示用系统浏览器打开。工具箱只续跳到页面上列出的安卓下载地址。在 iPhone 微信或 QQ 里点安卓下载，会提示使用网页版，并提供复制链接的选项。

## 界面与字体

码单器、老板扣卡管理系统和冰箱管家分别用淡紫、杏橙和薄荷绿区分。复制、下载和手动复制面板沿用各自的配色。工具和操作都有文字标签。卡片使用半透明底色，只有打开弹窗时才模糊背景。

分栏通过原生单选控件切换。移动的是文字下方的玻璃滑块，点击区域保持不动。系统开启「减少动态效果」时直接切换。图标、雪人和背景都用内联 SVG 绘制，页面不依赖外部动效库。

站名、工具名和弹窗标题使用[荆南麦圆体](https://github.com/maoken-fonts/KNMaiyuan/tree/580b2bb873828122f7816f1c5c4caf2667cba62f)的精简字库，已改名为 Snow Toolbox。字体遵循 [SIL Open Font License 1.1](OFL.txt)，版权和许可也保留在内嵌 WOFF2 中。正文及按钮使用系统字体。

仅在修改标题用字时需要更新字库。下载上述版本中的 [KNMaiyuan-Regular.ttf](https://github.com/maoken-fonts/KNMaiyuan/blob/580b2bb873828122f7816f1c5c4caf2667cba62f/fonts/TTF/KNMaiyuan-Regular.ttf)，在 Python 虚拟环境里从仓库根目录执行以下命令。脚本校验源文件并从标题和弹窗文案提取字符，只更新 `index.html` 内嵌的字体。新增动态拼接的标题时需一并核对脚本里的后缀。

```sh
python -m pip install fonttools==4.61.1 brotli==1.1.0
python tests/title_font.py /path/to/KNMaiyuan-Regular.ttf
```

## 维护与验证

网址只在对应的 HTML 锚点里配置，小程序短链保存在各自卡片的 `.manual .url` 中。只在码单器卡片保留原有的 `#miniText`。整组分享、单条分享和外部浏览器续跳都使用实际的链接。更换地址时一起更新上表和测试中的预期地址。新工具直接链接正式站点，不将项目源码或安装包复制到导航页。

### 维护首屏和弹窗

- 每张卡的 `toolbox.select()` 放在三个单选控件之后、操作区之前。浏览器收到这一段 HTML 就能选好默认分栏。事件监听先于卡片注册，慢网下的下载点击也要经过原有的备份或系统浏览器提示。
- 分栏共用一个切换监听器，每张卡独立管理动效。切换时读取当前的「减少动态效果」设置，避免 WebKit 在系统设置刚改变时仍使用旧值。
- 在弹窗显示或重置滚动位置前填好内容。链接列表按位置复用行，目前最多八行。每次打开都从卡片重读名称、网址和小程序短链，动态文字用 `textContent` 写入。
- 按钮图标直接绘制，避免额外的 SVG 实例。雪花、树木等带变换的装饰保留原来的引用方式，避免缩放时边缘像素产生差异。

### 本地检查

`tests/` 中的依赖仅用于开发验证。使用 Node.js 22 或更高版本，在包含历史提交的仓库中运行以下命令。

```sh
cd tests
npm ci
npx playwright install chromium webkit
npm test
node gestures.mjs
npm run compare
npm run bench
```

- `npm test` 在 Chromium 与 WebKit 上检查八种视口的标题、触控区域、分栏和弹窗布局。另测 145% 与 200% 字号、连续切换、减少动态效果、键盘与焦点、分享和剪贴板回退、微信和 QQ 环境、下载续跳及关闭脚本时的导航。外部页面、客户端标识与剪贴板由测试模拟。真机验收另需检查小程序唤起、安卓安装和 iOS 主屏幕启动。可用 `CHROMIUM_PATH` 和 `WEBKIT_PATH` 指定兼容浏览器。
- `npm test` 还会在传输到弹窗之前暂停响应，检查提前点击下载、加载过程中手动切换、重新打开后更新链接和焦点恢复。
- `npm run compare` 给原版补上相同的页尾手势说明后，在同一浏览器中逐字节比较原版和当前版的截图，并核对控件坐标、尺寸、链接、可访问名称和焦点。每个引擎比较 60 组画面，覆盖三种分栏、展开 ORCA、长链接面板、切换卡片及主屏幕指南。截图使用减少动态效果模式，正常动效另由交互测试检查。
- `npm run bench` 在 Chromium 390 × 844 视口交替打开两个版本。各预热两次后取 15 次独立打开的中位数。样式与布局耗时取自浏览器计数器。弹窗测试先预热两次，再连续开关 CCM 链接面板 12 次，分别在开、关状态读取布局。耗时按每轮平均值取中位数，不含网络传输、完整绘制或等待动画结束的时间。gzip 大小由本机压缩估算。
- 对照测试默认从 `391f097` 读取包含相同工具和入口的原版。浅克隆或源码包可用环境变量 `BASELINE_HTML` 指向单独保存的原版 HTML。
- `npm run verify` 仅在发布后使用。它会读取两个公开站点的普通入口和带内容版本号的入口，逐字节对比当前 HTML。合并前或部署、缓存尚未更新时会报告差异。
