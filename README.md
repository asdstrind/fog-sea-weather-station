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

## 动态展示

<p align="center">
  <img src="media/free-searchlight.gif" width="100%" alt="夜里，探照灯在海面落下暖光，浪花拍上礁石，雷达缓缓转动。">
</p>

| 海豚跃出水面 | 屋顶积雪消融 |
| :---: | :---: |
| ![两只海豚先后跃起，留下两圈涟漪](media/pro-dolphins.gif) | ![雪层渐渐融化，红色屋顶重新露出](media/pro-snowmelt.gif) |

<p align="center">
  <img src="media/pro-day-cycle.gif" width="100%" alt="天色从晚霞转入月夜，晨光过后海面重新亮起。">
</p>

探照灯动图来自早期免费版。海豚、融雪与昼夜动图沿用桌面版逐帧渲染的画面，其中融雪和昼夜变化做了加速。晨光和晚霞会在昼夜过渡中短暂出现。

<details>
<summary>早期作品存档</summary>

[原版雾夜静帧](media/fog-night.png)记录了早期免费版的开场构图。下列两段桌面版动图保留作美术参考。免费版无法单独选择晨雾或暴雨。

| 晨雾 | 暴雨 |
| :---: | :---: |
| ![阳光穿过雾带](media/pro-morning-mist.gif) | ![闪电照亮远处的浪尖](media/pro-storm.gif) |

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
