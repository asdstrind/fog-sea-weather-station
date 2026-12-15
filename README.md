# 雾海气象站 · 免费版

**简体中文**　·　[English](README.en.md)

[进入雾海](https://asdstrind.github.io/fog-sea-weather-station/)　·　[下载免费版 ZIP](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)

[![夜雾里，探照灯从亮着暖光的小站扫过暗礁与浪尖](media/fog-night.png)](https://asdstrind.github.io/fog-sea-weather-station/)

夜里，雷达在屋顶缓缓转动。雾从栈桥底下穿过去，探照灯照亮一小片浪尖。点一下远处的海面，让光束在那里停一会儿。

### 在雾里走一圈

| 操作 | 画面变化 |
| --- | --- |
| 按住鼠标左键拖动或单指滑动 | 绕塔环视，上下调整俯角 |
| 点按开阔海面 | 探照灯转向落点，稍作停留后恢复巡扫 |
| 双击或双轻触 | 回到开场视角 |

免费版始终是同一个雾夜。风、海浪、雷达和灯光持续运动。没有昼夜变化、天气切换、本机时钟同步或实况天气。运行时无需定位，也不向天气服务发送请求。画面无声，没有菜单。

### 在电脑上使用

1. 下载并完整解压上方的 ZIP，保留文件结构。
2. **浏览器**　双击 `index.html`，使用支持 WebGL 2 且已开启硬件加速的浏览器。解压后可离线运行。
3. **Wallpaper Engine（Windows）**　将解压后的文件夹放在 Wallpaper Engine 安装目录的 `projects/myprojects/FogSeaFree/` 中，确保 `project.json` 和 `index.html` 直接位于其中。刷新已安装列表。Wallpaper Engine 需另购。

### 创作者主页

《雾海气象站》的官方爱发电主页是 [coinlearner · 爱发电](https://afdian.com/a/coinlearner)。海外主页为 [The Weather Station · Patreon](https://www.patreon.com/c/FogSeaWeatherStation)（筹备中，发布前可能无法访问）。

Pro 桌面版尚未上架，计划提供多种天气、昼夜切换和时间同步。此前的网页实验版曾展示这些效果。当前主分支与在线体验提供固定雾夜免费版。

### 从源码构建

使用 Node.js 24，在仓库根目录运行：

```sh
npm ci
npm test
npm run build
```

打开 `dist/index.html` 即可查看。另装 Python 3 后可运行 `npm run build -- --zip` 生成离线包。推送到 `main` 后，GitHub Actions 自动构建并部署到 GitHub Pages。

场景采用 Three.js 和程序化几何体，结合[高斯斑点](src/splats.js)、[水面反射](src/surfaces.js)和[体积雾](src/atmosphere.js)实时渲染。开发中使用了 GPT-6.3 Astra 辅助编程。

[MIT 许可](third-party/three/LICENSE.txt)仅适用于 Three.js。作品及原创代码未指定开源许可。
