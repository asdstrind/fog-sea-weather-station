<h1 align="center">The Weather Station · 雾海气象站</h1>

<p align="center">
  <strong>简体中文</strong>　·　<a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/"><strong>进入雾海 ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?offline">关闭实况天气进入</a>
</p>

[![月下的礁石与扫向海面的探照灯](media/moon.png)](https://asdstrind.github.io/fog-sea-weather-station/?hour=0.35&weather=clear)

<p align="center">
  夜里，一束光扫过海面。天亮后，探照灯停在塔侧，雷达还在转。
</p>

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=6.22&weather=clear"><img width="49%" src="media/radar.png" alt="晨光照亮风袋与雷达"></a>
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=1.88&weather=snow"><img width="49%" src="media/snow.png" alt="雪落在小屋外的台阶上"></a>
  <br>
  <sub>06:13　晨光　　　　　01:53　栈桥夜雪</sub>
</p>

## 岸边

白天，点一下远离礁石的海面。第一只海豚落水时，留意它身后的浪花。

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=12.26&weather=clear"><img src="media/passage.webp" width="704" alt="两只海豚先后跃出水面"></a>
</p>

只用鼠标左键，直接与站上的仪器互动。

| 操作 | 画面变化 |
| --- | --- |
| 拖动 | 环绕气象站，调整俯角 |
| 单击开阔海面 | 白天海豚跃出，夜里探照灯转向落点 |
| 单击雷达碟 | 经日落转到午夜，或经日出转到正午 |
| 单击风袋 | 晴天 → 海雾 → 暴雨 → 飘雪 → 自动 |
| 原地长按风袋后松开 | 在自动天气与离线循环之间切换 |
| 双击 | 恢复开场视角、本机时间与自动天气 |

## Pixel Gaussian Splatting

同一阵风吹起风袋，卷走浪花，也吹皱海面。雪在屋顶慢慢积起，回暖时从檐下滴落。镜像相机把窗灯映入起伏的海水。

浏览器用程序搭建塔楼与礁石，在表面采样带方向的高斯斑点。镜头环绕时，深度测试维持前后遮挡。分级透明度与像素网格让雾气和浪花显出颗粒。所有截图和动图均取自实时场景。

[表面采样](src/splats.js)　/　[海面](src/surfaces.js)　/　[天光](src/atmosphere.js)

## 本地运行

请使用支持 WebGL 2 且开启硬件加速的浏览器。安装 Node.js 和 npm 后，在仓库根目录运行以下命令。

```sh
npm ci
npm run build
```

双击打开 `dist/index.html`。修改 `src/` 后重新构建。推送到 `main` 时，GitHub Actions 会自动构建并发布到 GitHub Pages。

## 天气与署名

画面跟随本机时间。默认由 [GeoJS](https://www.geojs.io/) 通过 MaxMind 的 GeoLite 数据按公网 IP 粗估区域，浏览器将经纬度各保留一位小数后向 Open-Meteo 查询天气。两个服务均可看到请求来源 IP，无需设备定位权限。实况不可用时可自动转入离线天气。地址末尾加 `?offline` 可停用这两项请求。

[天气数据由 Open-Meteo.com 提供](https://open-meteo.com/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。数据经艺术化处理，影响风、浪、能见度与降水。[免费天气接口仅限非商业用途](https://open-meteo.com/en/terms) · [GeoJS 服务条款](https://www.geojs.io/tos/)

[MIT 许可](third-party/three/LICENSE.txt)仅适用于 Three.js。作品及其原创代码未指定开源许可。

---

项目由gpt 6.3 astra驱动，非常好的模型
