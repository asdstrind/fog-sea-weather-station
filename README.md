# 雾海气象站 · 免费版

**简体中文**　·　[English](README.en.md)

**[在线体验](https://asdstrind.github.io/fog-sea-weather-station/)**　·　[下载免费版 ZIP](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)　·　[查看静帧原图](media/clear-night.png)

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/"><img src="media/clear-night.png" width="100%" alt="蓝色夜海上的气象站。窗里亮着暖光，探照灯扫过礁石外的海面。"></a>
</p>

夜里，点一下海面，探照灯就会转向你选的那片浪。它在那里停留几秒，又慢慢扫回雾里。白天在同一片海面上，两只海豚会先后跃出水面。

《雾海气象站》是一张实时渲染的交互式 3D 壁纸。海浪拍上礁石，风袋和雷达在屋顶转动。雪落在栈桥和屋顶上，放晴后慢慢融化。画面全屏显示，没有菜单和声音。

## 怎样操作

| 想做什么 | 操作 |
| --- | --- |
| 白天和夜晚之间切换 | 用鼠标左键单击塔顶旋转的雷达天线 |
| 晴天和雪天之间切换 | 用鼠标左键单击红白风袋或支撑它的桅杆 |
| 绕塔环视，调整俯角 | 按住鼠标左键拖动，或在触屏上单指滑动 |
| 白天呼唤海豚，夜晚引导探照灯 | 单击或轻触开阔海面 |
| 恢复开场视角和晴朗夜晚 | 双击或双轻触 |

**时间与天气独立切换。** 转动镜头后，直接点击画面里看得见的雷达或风袋。切换时镜头留在原处。免费版只支持手动切换，不跟随设备时钟或当地天气，不定位，也不请求天气数据。

首次打开是晴朗夜晚。每次选择都会自动保存在本机。即使过渡还没结束就关闭，下次打开时也会直接显示选定的时间和天气，镜头回到开场位置。双击会同时重置保存的选择。

记忆依赖当前浏览器或 Wallpaper Engine 提供的本地存储。请在同一环境中重新打开。清除站点数据后会恢复默认值，禁用存储时仍可操作。

## 四种组合

| 晴天白昼 | 晴朗夜晚 |
| :---: | :---: |
| [![白天的气象站与碧蓝海面](media/clear-day.png)](media/clear-day.png) | [![夜晚的窗灯与探照灯](media/clear-night.png)](media/clear-night.png) |
| **白昼飘雪** | **夜晚飘雪** |
| [![雪落在红色屋顶和栈桥上](media/snow-day.png)](media/snow-day.png) | [![灯光照亮夜里的雪片](media/snow-night.png)](media/snow-night.png) |

以上四张图均来自免费版的浏览器实拍。点击图片可看原图。

## 雪中的日出与日落

先点风袋，让雪盖住屋顶。再点雷达，看金色晨光从海面升起。等天亮后再点一次，晚霞会映在浪尖和积雪的屋檐上。

<p align="center">
  <img src="media/snow-light.webp" width="100%" alt="雪中的气象站从蓝色夜海过渡到金色清晨，晚霞随后映红雪片和海面。">
</p>

雪天的雾更薄了。近处能看清礁石间的白浪和栈桥上的雪，远海仍有一层薄雾。晨光和晚霞只在昼夜切换时出现。

| 白天点海面 | 夜里点海面 |
| :---: | :---: |
| ![两只海豚接连跃出海面](media/dolphins.webp) | ![探照灯转向海面，再恢复巡扫](media/searchlight.webp) |

<details>
<summary>放晴后，屋顶的雪多久会融化？</summary>

再点一次风袋切回晴天。雪不会立刻消失，红屋顶会在几十秒里慢慢露出来。

<p align="center"><img src="media/thaw.webp" width="512" alt="积雪沿屋脊和屋檐渐渐退去，红色屋顶重新露出。"></p>

</details>

本节动图全部录自当前免费版。探照灯和融雪分别以两倍和八倍速度播放。

<details>
<summary>早期作品存档</summary>

[原版雾夜](media/fog-night.png) · [探照灯](media/free-searchlight.gif) · [海豚](media/pro-dolphins.gif) · [融雪](media/pro-snowmelt.gif) · [昼夜变化](media/pro-day-cycle.gif)

[晨雾](media/pro-morning-mist.gif)和[暴雨](media/pro-storm.gif)是早期桌面版的画面，免费版只提供晴天与雪天。

</details>

## 使用免费版

完整解压 [FogSea-Free.zip](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)，将五个文件放在同一文件夹。解压后可离线运行。

- **浏览器**　双击 `index.html`。浏览器需要支持 WebGL 2 并开启硬件加速。
- **Wallpaper Engine（Windows）**　将文件夹放入安装目录的 `projects/myprojects/FogSeaFree/`，确保 `project.json` 和 `index.html` 直接位于其中。在“已安装”中刷新并选择壁纸。

## 从源码构建

在仓库根目录使用 Node.js 24 运行以下命令。

```sh
npm ci
npm test
npm run build
```

打开 `dist/index.html` 即可查看。装有 Python 3 时，运行 `npm run build -- --zip` 可生成离线包。推送到 `main` 后，GitHub Actions 自动构建并部署到 GitHub Pages。

场景采用 Three.js 和程序化几何体，以 Pixel Gaussian Splatting 呈现像素颗粒，结合[高斯斑点](src/splats.js)、[水面反射](src/surfaces.js)和[体积雾](src/atmosphere.js)实时渲染。

[MIT 许可](third-party/three/LICENSE.txt)仅适用于 Three.js。作品及原创代码未指定开源许可。

项目由gpt 6.3 astra驱动，非常好的模型
