<h1 align="center">The Weather Station</h1>

<p align="center">
  <a href="README.md">简体中文</a>　·　<strong>English</strong>
</p>

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/"><strong>Enter the scene ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?offline">Enter without live weather</a>
</p>

[![Moonlight on the reef and a beam of light sweeping over the water](media/moon.png)](https://asdstrind.github.io/fog-sea-weather-station/?hour=0.35&weather=clear)

<p align="center">
  A light crosses the water. By morning the lamp has come to rest, but the dish is still turning.
</p>

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=6.22&weather=clear"><img width="49%" src="media/radar.png" alt="First light on the radar dish"></a>
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=1.88&weather=snow"><img width="49%" src="media/snow.png" alt="Snow on the steps below the cabin"></a>
  <br>
  <sub>06:13　First light　　　　　01:53　Snow on the pier</sub>
</p>

## At the water’s edge

Click a patch of open water in daylight. Watch the second dolphin follow the first through its wake.

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/?hour=12.26&weather=clear"><img src="media/passage.webp" width="704" alt="Two dolphins leap in succession beside the station"></a>
</p>

Use the left mouse button. The instruments are the controls.

| Gesture | In the scene |
| --- | --- |
| Drag | Orbit the station and tilt the camera |
| Click open water | Dolphins surface by day. At night the searchlight follows your click. |
| Click the dish | Pass through sunset to midnight or through sunrise to noon |
| Click the windsock | Clear → fog → storm → snow → automatic |
| Hold the windsock still, then release | Switch between automatic weather and the offline cycle |
| Double-click | Restore the opening view, local clock and automatic weather |

## Pixel Gaussian Splatting

The same wind pulls at the windsock, carries the spray and roughens the sea. Snow settles on the roof and drips from the eaves as the air warms. A mirrored camera catches the windows in the moving water.

The browser builds the station and reef from geometry. Directional Gaussian splats sampled from their surfaces soften the edges of the solid forms. Depth testing keeps the layers in place as the camera turns. Stepped opacity and a pixel grid give the fog and spray their grain. All stills and the animation were captured in the running scene.

[Surface splats](src/splats.js)　/　[Sea](src/surfaces.js)　/　[Atmosphere](src/atmosphere.js)

## Run locally

Use a hardware-accelerated WebGL 2 browser. With Node.js and npm installed, run these commands from the repository root.

```sh
npm ci
npm run build
```

Open `dist/index.html` directly. Rebuild after editing `src/`. Each push to `main` builds and publishes `dist/` to GitHub Pages.

## Weather & credits

The scene follows your clock. By default [GeoJS](https://www.geojs.io/) estimates the area from your public IP using GeoLite by MaxMind. The browser sends coordinates rounded to 0.1° to Open-Meteo. Both services see the request IP. If weather is unavailable, the station can run its own cycle. Append `?offline` to skip both services.

[Weather data by Open-Meteo.com](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), adapted to wind, swell, visibility and precipitation. [Free API for non-commercial use](https://open-meteo.com/en/terms) · [GeoJS terms](https://www.geojs.io/tos/)

The [MIT license](third-party/three/LICENSE.txt) covers Three.js only. No open-source license has been granted for the artwork or its original code.

---

This project is powered by GPT 6.3 Astra, an excellent model.
