<h1 align="center">The Weather Station · 雾海气象站</h1>

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/"><strong>Enter the scene ↗　进入雾海</strong></a>
  &nbsp; · &nbsp;
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?offline">Without live weather · 关闭实况</a>
</p>

[![Moonlight on the reef and a beam of light sweeping over the water · 月下的礁石与扫向海面的探照灯](media/moon.png)](https://asdstrind.github.io/fog-sea-weather-station/?hour=0.35&weather=clear)

<p align="center">
  A light crosses the water. By morning the lamp has come to rest, but the dish is still turning.<br>
  夜里，一束光扫过海面。天亮后，探照灯停在塔侧，雷达还在转。
</p>

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=6.22&weather=clear"><img width="49%" src="media/radar.png" alt="First light on the radar dish · 晨光里的雷达"></a>
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=1.88&weather=snow"><img width="49%" src="media/snow.png" alt="Snow on the steps below the cabin · 雪落在小屋外的台阶上"></a>
  <br>
  <sub>06:13　First light · 晨光　　　　　01:53　Snow on the pier · 栈桥夜雪</sub>
</p>

## At the water’s edge · 岸边

Click a patch of open water in daylight. Watch the second dolphin follow the first through its wake.

白天，点一下远离礁石的海面。第一只海豚落水时，留意它身后的浪花。

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=12.26&weather=clear"><img src="media/passage.webp" width="704" alt="Two dolphins leap in succession beside the station · 两只海豚先后跃出水面"></a>
</p>

Use the left mouse button. The instruments are the controls.<br>
只用鼠标左键，直接与站上的仪器互动。

| Gesture · 操作 | In the scene · 画面变化 |
| --- | --- |
| Drag · 拖动 | Orbit and tilt the camera · 环绕气象站，调整俯角 |
| Click open water · 单击海面 | Dolphins by day, a searchlight at night · 白天海豚跃出，夜里灯光转向落点 |
| Click the dish · 单击雷达碟 | Cross sunset or sunrise · 经日落转到午夜，或经日出转到正午 |
| Click the windsock · 单击风袋 | Clear → fog → storm → snow → auto · 晴天 → 海雾 → 暴雨 → 飘雪 → 自动 |
| Hold the windsock, then release · 原地长按风袋后松开 | Switch between automatic weather and the offline cycle · 自动天气与离线循环之间切换 |
| Double-click · 双击 | Restore the opening view, local clock and automatic weather · 恢复开场视角、本机时间与自动天气 |

## Pixel Gaussian Splatting

The same wind pulls at the windsock, carries the spray and roughens the sea. Snow settles on the roof and melts after the storm. A mirrored camera catches the windows in the moving water.

同一阵风吹起风袋，卷走浪花，也吹皱海面。雪在屋顶慢慢积起，回暖时从檐下滴落。镜像相机把窗灯映入起伏的海水。

The browser builds the station and reef from geometry. Directional Gaussian splats sampled from their surfaces soften the edges of the solid forms. Depth testing keeps the layers in place as the camera turns. Stepped opacity and a pixel grid give the fog and spray their grain. All stills and the animation were captured in the running scene.

浏览器用程序搭建塔楼与礁石，在表面采样带方向的高斯斑点。镜头环绕时，深度测试维持前后遮挡。分级透明度与像素网格让雾气和浪花显出颗粒。所有截图和动图均取自实时场景。

[Surface splats · 表面采样](src/splats.js)　/　[Sea · 海面](src/surfaces.js)　/　[Atmosphere · 天光](src/atmosphere.js)

## Run locally · 本地运行

Use a hardware-accelerated WebGL 2 browser. With Node.js and npm installed, run these commands from the repository root.<br>
请使用支持 WebGL 2 且开启硬件加速的浏览器。安装 Node.js 和 npm 后，在仓库根目录运行以下命令。

```sh
npm ci
npm run build
```

Open `dist/index.html` directly. Rebuild after editing `src/`. Each push to `main` builds and publishes `dist/` to GitHub Pages.<br>
双击打开 `dist/index.html`。修改 `src/` 后重新构建。推送到 `main` 时，GitHub Actions 会自动构建并发布到 Pages。

## Weather & credits · 天气与署名

The scene follows your clock. By default [GeoJS](https://www.geojs.io/) estimates the area from your public IP using GeoLite by MaxMind. The browser sends coordinates rounded to 0.1° to Open-Meteo. Both services see the request IP. If weather is unavailable, the station can run its own cycle. Append `?offline` to skip both services.

画面跟随本机时间。默认通过 GeoJS 按公网 IP 粗估区域，将经纬度各保留一位小数后向 Open-Meteo 查询天气。两个服务均可看到请求来源 IP，无需设备定位权限。实况不可用时可自动转入离线天气。地址末尾加 `?offline` 可停用这两项请求。

[Weather data by Open-Meteo.com](https://open-meteo.com/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · Adapted to wind, swell, visibility and precipitation. [Free API for non-commercial use](https://open-meteo.com/en/terms).<br>
天气数据经艺术化处理，影响风、浪、能见度与降水。免费天气接口仅限非商业用途。

[GeoJS terms · 服务条款](https://www.geojs.io/tos/)

The [MIT license](third-party/three/LICENSE.txt) covers Three.js only. No open-source license has been granted for the artwork or its original code.<br>
MIT 许可仅适用于 Three.js。作品及其原创代码未指定开源许可。
