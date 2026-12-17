# The Weather Station · Free Edition

[简体中文](README.md)　·　**English**

**[Play online](https://asdstrind.github.io/fog-sea-weather-station/)**　·　[Free ZIP](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip)　·　[Full-size still](media/fog-night.png)

<p align="center">
  <a href="https://asdstrind.github.io/fog-sea-weather-station/"><img src="media/free-searchlight.gif" width="100%" alt="Free edition. The searchlight picks out a patch of water as waves break on the reef and the radar dish turns."></a>
</p>

Click the sea to aim the searchlight. It lingers on the waves for a few seconds, then resumes its slow sweep through the fog.

The Weather Station is an interactive 3D wallpaper rendered in real time. **The web demo and free ZIP both stay on this foggy night.** The waves roll in, the windsock flutters and the radar turns. The scene is silent and has no on-screen menus. The free edition makes no location or weather requests and runs offline after extraction.

| On the reef | Gesture |
| --- | --- |
| Orbit the tower and tilt the view | Drag with the left mouse button or one finger |
| Aim the searchlight | Click or tap open water |
| Restore the opening view | Double-click or double-tap |

## Pro desktop preview

The tower lights come on as the sun slips below the horizon. By morning, the station casts a reflection on the water again.

<p align="center">
  <img src="media/pro-day-cycle.gif" width="100%" alt="Pro time-lapse. A red sunset gives way to moonlight, then the clouds catch the first light of dawn and the sky turns blue.">
  <br>
  <sub>Dusk　→　Night　→　Dawn　→　Day</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top"><img src="media/pro-morning-mist.gif" width="100%" alt="Morning mist parts to reveal sunlight on the distant water."><br><strong>Sea fog</strong> · First light at sea</td>
    <td width="50%" valign="top"><img src="media/pro-dolphins.gif" width="100%" alt="Two dolphins leap in turn beside the reef, leaving rings on the water."><br><strong>Clear skies</strong> · Two dolphins surface</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="media/pro-storm.gif" width="100%" alt="A single flash of lightning lights the clouds and waves in a downpour."><br><strong>Storm</strong> · Lightning over the reef</td>
    <td width="50%" valign="top"><img src="media/pro-snowmelt.gif" width="100%" alt="Snow builds up on the station and pier, then melts to reveal the red roof."><br><strong>Snow</strong> · A thaw on the red roof</td>
  </tr>
</table>

In Pro, click the radar dish to cycle through four times of day or the windsock to change the weather. Click the water beyond the pier in daylight and two dolphins leap out in turn. The light can follow your device clock. Weather cycles offline by default, with the option to sync to a regional forecast for the current hour.

These five Pro animations were rendered offline from the desktop edition. The lighting, weather transitions and snow cycle are sped up. The free download does not include the time controls, weather changes or dolphins.

**Buy the Pro desktop edition**　[Patreon](https://www.patreon.com/StrindStudio/posts/weather-station-178285859) · [Afdian](https://afdian.com/item/145091ccf82e11f1ae6c52540083324c)

Strind Studio offers the same edition on both platforms. Choose either one for a one-time purchase. No subscription is required.

## Run the free edition

Extract [FogSea-Free.zip](https://asdstrind.github.io/fog-sea-weather-station/FogSea-Free.zip) and keep all five files together.

- **Browser** Open `index.html` in a WebGL 2 browser with hardware acceleration enabled.
- **Wallpaper Engine for Windows** Place the files in `projects/myprojects/FogSeaFree/` inside the installation directory. Both `project.json` and `index.html` should sit directly in that folder. Refresh the Installed tab and select the wallpaper. Wallpaper Engine is sold separately.

## Build from source

Use Node.js 24 and run the following in the repository root.

```sh
npm ci
npm test
npm run build
```

Open `dist/index.html`. With Python 3 installed, `npm run build -- --zip` also creates the offline archive. GitHub Actions builds and deploys the site to GitHub Pages on pushes to `main`.

Three.js renders procedural geometry with [Gaussian splats](src/splats.js), [water reflections](src/surfaces.js) and [volumetric fog](src/atmosphere.js). Developed with coding assistance from GPT-6.3 Astra.

The [MIT license](third-party/three/LICENSE.txt) applies to Three.js only. No open-source license has been assigned to the original artwork or project code.
