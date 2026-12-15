# The Weather Station · Free Edition

[简体中文](README.md)　·　**English**

[Open the scene](https://asdstrind.github.io/fog-sea-weather-station/)　·　[Download the free ZIP](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)

[![The searchlight sweeps across the reef below the station’s warm windows](media/fog-night.png)](https://asdstrind.github.io/fog-sea-weather-station/)

A radar dish turns above the roof. Fog drifts under the pier. Click a patch of open water and watch the searchlight linger there before it resumes its sweep.

### Explore the station

| Gesture | What happens |
| --- | --- |
| Drag with the left mouse button or one finger | Orbit the tower and adjust the viewing angle |
| Click or tap open water | Aim the searchlight for a few seconds |
| Double-click or double-tap | Return to the opening view |

The free edition stays on one foggy night. The wind, waves, radar and searchlight keep moving. There is no day–night cycle, weather switching, local clock sync or live weather. The scene runs without location lookups or weather requests. It has no sound or on-screen controls.

### Run it locally

1. Download and extract the entire ZIP above. Keep the files together.
2. **Browser** — Open `index.html` in a WebGL 2 browser with hardware acceleration enabled. The extracted scene works offline.
3. **Wallpaper Engine for Windows** — Place the extracted files in `projects/myprojects/FogSeaFree/` inside the Wallpaper Engine installation. Both `project.json` and `index.html` should sit directly in that folder. Refresh the installed wallpapers list. Wallpaper Engine is sold separately.

### Creator pages

The official creator pages for this project are [coinlearner on Afdian](https://afdian.com/a/coinlearner) and [The Weather Station on Patreon](https://www.patreon.com/c/FogSeaWeatherStation). The Patreon page is in preparation and may be inaccessible until launch.

The Pro desktop edition is not yet on sale. Planned features include multiple weather settings, day and night controls and local clock sync. An earlier web experiment showed these effects. The current main branch and online demo both feature the free foggy night scene.

### Build from source

Use Node.js 24 and run the following in the repository root.

```sh
npm ci
npm test
npm run build
```

Open `dist/index.html`. With Python 3 installed, `npm run build -- --zip` also creates the offline archive. GitHub Actions builds and deploys the site to GitHub Pages on pushes to `main`.

Three.js renders procedural geometry with [Gaussian splats](src/splats.js), [water reflections](src/surfaces.js) and [volumetric fog](src/atmosphere.js). Developed with coding assistance from GPT-6.3 Astra.

The [MIT license](third-party/three/LICENSE.txt) applies to Three.js only. No open-source license has been assigned to the original artwork or project code.
