# 雾海气象站 · 免费版

**简体中文**　·　[English](README.en.md)

**[在线体验](https://asdstrind.github.io/fog-sea-weather-station/)**　·　[下载免费版 ZIP](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)　·　[查看静帧原图](media/fog-night.png)

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/"><img src="media/free-searchlight.gif" width="100%" alt="免费版雾夜。探照灯在海面落下暖光，浪花拍上礁石，屋顶的雷达缓缓转动。"></a>
</p>

点一下海面，探照灯就会转向你选的那片浪。它在那里停留几秒，又慢慢扫回雾里。

《雾海气象站》是一张实时渲染的交互式 3D 壁纸。**在线体验和免费版 ZIP 都是固定雾夜。** 海浪、风袋和雷达一直在动。画面没有菜单，也没有声音。免费版不定位，也不请求天气数据，解压后可以离线运行。

| 在雾夜里 | 操作 |
| --- | --- |
| 绕塔环视，调整俯角 | 按住鼠标左键拖动，或在触屏上单指滑动 |
| 引导探照灯 | 单击或轻触开阔海面 |
| 回到开场视角 | 双击或双轻触 |

## Pro 桌面版预览

夕阳沉到海平线下，塔灯亮起。等到天色泛白，海面上又能看见小屋的倒影。

<p align="center">
  <img src="media/pro-day-cycle.gif" width="100%" alt="Pro 昼夜延时。红色晚霞转入月夜，晨光穿过云层，随后是晴朗的白天。">
  <br>
  <sub>黄昏　→　黑夜　→　清晨　→　白天</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top"><img src="media/pro-morning-mist.gif" width="100%" alt="晨雾散开，日光在远处的海面铺开。"><br><strong>晨雾</strong> · 阳光穿过雾带</td>
    <td width="50%" valign="top"><img src="media/pro-dolphins.gif" width="100%" alt="晴天的礁石旁，两只海豚先后跃出水面，留下两圈涟漪。"><br><strong>晴天</strong> · 海豚跃出水面</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="media/pro-storm.gif" width="100%" alt="暴雨中的气象站，远处一道闪电照亮云层和浪尖。"><br><strong>暴雨</strong> · 闪电照亮浪尖</td>
    <td width="50%" valign="top"><img src="media/pro-snowmelt.gif" width="100%" alt="积雪盖住小屋和栈桥，融化时红屋顶渐渐露出。"><br><strong>飘雪</strong> · 屋顶积雪消融</td>
  </tr>
</table>

在 Pro 版里，点雷达切换四个时段，点风袋切换天气。白天点一下栈桥外的海面，两只海豚就会先后跃出。光照可以跟随设备时钟。天气默认在本地循环，也可以主动开启区域天气同步，让画面跟随当前时段的数值预报变化。

以上五张 Pro 动图由桌面版离线逐帧渲染，昼夜、天气过渡和积雪过程经过加速。免费版不含这些时段、天气变化或海豚互动。

**购买 Pro 桌面版**　[爱发电](https://afdian.com/item/145091ccf82e11f1ae6c52540083324c) · [Patreon](https://www.patreon.com/StrindStudio/posts/weather-station-178285859)

Strind Studio 在两个平台提供相同的版本，任选其一购买即可，无需订阅。

## 使用免费版

完整解压 [FogSea-Free.zip](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)，将五个文件放在同一文件夹。

- **浏览器**　双击 `index.html`。浏览器需要支持 WebGL 2 并开启硬件加速。
- **Wallpaper Engine（Windows）**　将文件夹放入安装目录的 `projects/myprojects/FogSeaFree/`，确保 `project.json` 和 `index.html` 直接位于其中。在“已安装”中刷新并选择壁纸。Wallpaper Engine 需另购。

## 从源码构建

在仓库根目录使用 Node.js 24 运行以下命令。

```sh
npm ci
npm test
npm run build
```

打开 `dist/index.html` 即可查看。装有 Python 3 时，运行 `npm run build -- --zip` 可生成离线包。推送到 `main` 后，GitHub Actions 自动构建并部署到 GitHub Pages。

场景采用 Three.js 和程序化几何体，结合[高斯斑点](src/splats.js)、[水面反射](src/surfaces.js)和[体积雾](src/atmosphere.js)实时渲染。开发中使用了 GPT-6.3 Astra 辅助编程。

[MIT 许可](third-party/three/LICENSE.txt)仅适用于 Three.js。作品及原创代码未指定开源许可。
