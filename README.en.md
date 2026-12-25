# The Weather Station · Free Edition

[简体中文](README.md)　·　**English**

**[Play online](https://asdstrind.github.io/fog-sea-weather-station/)**　·　[Free ZIP](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)　·　[Full-size still](media/clear-night.png)

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/"><img src="media/clear-night.png" width="100%" alt="Warm windows above a deep blue sea. A searchlight sweeps past the rocks."></a>
</p>

At night, click the water and the searchlight turns to the patch of sea you picked. It lingers for a few seconds, then sweeps back into the mist. In daylight, two dolphins surface there, one after the other.

The Weather Station is a real-time interactive 3D wallpaper. Waves break over the reef. The windsock shifts and the radar dish turns. Snow settles on the roof and the walkway, then melts away as the sky clears. The scene fills the screen, with no menus or sound.

## Controls

| Action | How |
| --- | --- |
| Switch between day and night | Left-click the rotating radar dish on top of the tower |
| Switch between clear skies and snow | Left-click the red and white windsock or its mast |
| Orbit and tilt the camera | Drag with the left mouse button or swipe with one finger |
| Call the dolphins by day or aim the searchlight at night | Click or tap open water |
| Restore the opening view and a clear night | Double-click or double-tap |

**Time and weather change independently.** After moving the camera, click the instruments where you see them. Your view stays put during the transition. The free edition is fully manual. It never follows the device clock, looks up your location or requests weather data.

Your first visit starts on a clear night. The wallpaper saves each choice locally. Even if you close it during a transition, the next launch opens directly in your chosen light and weather, with the camera back at its original angle. A double-click also resets your saved choices.

Reopen the wallpaper in the same browser profile or Wallpaper Engine environment to keep your settings. Clearing site data restores the defaults. If local storage is disabled, the controls still work for the current session.

## Four combinations

| Clear day | Clear night |
| :---: | :---: |
| [![The station in sunlight above a blue sea](media/clear-day.png)](media/clear-day.png) | [![Lit windows and the searchlight after dark](media/clear-night.png)](media/clear-night.png) |
| **Snow by day** | **Snow at night** |
| [![Snow settling on the roof and walkway](media/snow-day.png)](media/snow-day.png) | [![Snowflakes catching the light at night](media/snow-night.png)](media/snow-night.png) |

These four stills were captured in the free edition running in a browser. Click a still to view it at full size.

## In motion

<p align="center">
  <img src="media/free-searchlight.gif" width="100%" alt="The searchlight moves over the water as waves break on the reef and the radar dish turns.">
</p>

| Dolphins | Snowmelt |
| :---: | :---: |
| ![Two dolphins leap and leave rings on the water](media/pro-dolphins.gif) | ![The red roof reappears as the snow melts](media/pro-snowmelt.gif) |

<p align="center">
  <img src="media/pro-day-cycle.gif" width="100%" alt="The last glow of sunset gives way to moonlight, then morning light returns across the sea.">
</p>

The searchlight clip comes from the earlier free edition. The dolphins, snowmelt and light transitions were rendered frame by frame in the desktop edition. Snowmelt and the passage of daylight are sped up. Dawn and sunset appear briefly as the light changes.

<details>
<summary>From the art archive</summary>

The [original misty night](media/fog-night.png) shows the opening view of the earlier free edition. The two desktop clips below are preserved as visual studies. Morning mist and storms are unavailable as separate choices in the free edition.

| Morning mist | Storm |
| :---: | :---: |
| ![Sunlight breaks through banks of mist](media/pro-morning-mist.gif) | ![Lightning catches the tips of distant waves](media/pro-storm.gif) |

</details>

## Run offline

Extract all five files in [FogSea-Free.zip](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip) into the same folder.

- **Browser**　Open `index.html` in a browser with WebGL 2 and hardware acceleration enabled.
- **Wallpaper Engine for Windows**　Place the files in `projects/myprojects/FogSeaFree/` inside the installation directory. Both `project.json` and `index.html` should sit directly in that folder. Refresh the Installed tab and select the wallpaper.

## Build from source

Use Node.js 24 and run the following in the repository root.

```sh
npm ci
npm test
npm run build
```

Open `dist/index.html`. With Python 3 installed, `npm run build -- --zip` also creates the offline archive. GitHub Actions builds and deploys the site to GitHub Pages on pushes to `main`.

The scene combines procedural geometry in Three.js with Pixel Gaussian Splatting, [water reflections](src/surfaces.js) and [volumetric fog](src/atmosphere.js). The [Gaussian splats](src/splats.js) give the moving spray and haze their fine grain.

The [MIT license](third-party/three/LICENSE.txt) applies to Three.js only. No open-source license has been assigned to the original artwork or project code.

This project is powered by GPT 6.3 Astra, an excellent model.
