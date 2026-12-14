<div align="center">

# UC Davis Live

**An explorable 3D campus of UC Davis in your browser: fly, walk, bike or drive with live weather, real sunlight, traffic reports and Unitrans buses.**

[**▶ Live demo**](https://uc-davis-live.onrender.com/) · [**🗺 Campus map**](https://uc-davis-live.onrender.com/map) · [Run locally](#quick-start) · [Deploy your own](#deploy)

![Three.js](https://img.shields.io/badge/three.js-r180-black?logo=threedotjs)
![WebGL 2](https://img.shields.io/badge/WebGL-2.0-990000?logo=webgl)
![Python](https://img.shields.io/badge/python-3.9%2B-3776AB?logo=python&logoColor=white)
[![Live on Render](https://img.shields.io/badge/live-uc--davis--live.onrender.com-46E3B7?logo=render&logoColor=white)](https://uc-davis-live.onrender.com/)
![No dependencies to run](https://img.shields.io/badge/runtime%20deps-none-brightgreen)
![Unofficial](https://img.shields.io/badge/UC%20Davis-unofficial-022851)
[![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

![UC Davis Live simulator](Simulator%20preview.png)

</div>

> [!NOTE]
> The live demo is hosted on [Render](https://render.com) at **[uc-davis-live.onrender.com](https://uc-davis-live.onrender.com/)**, with the campus map at [/map](https://uc-davis-live.onrender.com/map). It runs on a free server that sleeps when idle. If it hasn't been visited recently, the first load takes 30–60 seconds. The simulator page is about 21 MB, so it also takes a moment on slow connections.

## What's inside

This repository has two independent web apps. Each one builds into a **single self-contained HTML file** with no external assets.

### 🐄 UC Davis Live: the campus simulator

A single-player 3D reconstruction of the main Davis campus. It starts beside the Silo, where you play a cow in a navy and gold shirt.

- **Four ways to get around:** fly, walk, ride a bike or drive a golf cart, in third or first person, with joystick controls on touchscreens.
- **A living campus:** the sun's position follows the real clock in Davis. Current weather from Open-Meteo drives the clouds, rain and visibility.
- **Transit and traffic:** 20 Unitrans buses run on simulated routes. You can switch them to the published GTFS timetable, or to live GPS if you have an authorized feed. CHP incident reports appear on the minimap, and simulated cars, cyclists and up to 128 pedestrians move around you.
- **Measured buildings:** 983 footprints from UC Davis GIS, 874 of them with roof heights from USGS 3DEP LiDAR. Landmarks are modeled by hand, including the Silo, Shields Library, the Memorial Union, Mrak Hall, the Mondavi Center, Manetti Shrem, the ARC, the water towers and the Arboretum bridges.
- **Campus details:** 4,310 street lights from the facilities GIS, grounds trees grouped by genus, bike racks, sports field markings and the Egghead sculptures.
- **Optional real-world imagery:** add your own Google Maps Platform key to swap in Photorealistic 3D Tiles (**P**) or open a Street View panel that follows you (**V**).
- **Extras:** a flight trial through eight gold hoops on the Quad, place search, a minimap you can click to travel, day/sunset/night previews and a mobile layout.

<table>
  <tr>
    <td><img src="Simulator%20views/The%20Silo.png" alt="The Silo"></td>
    <td><img src="Simulator%20views/Quad%20from%20above.png" alt="The Quad from above"></td>
    <td><img src="Simulator%20views/Campus%20at%20night.png" alt="Campus at night"></td>
  </tr>
  <tr>
    <td><img src="Simulator%20views/Shields%20Library.png" alt="Shields Library"></td>
    <td><img src="Simulator%20views/Arboretum.png" alt="Arboretum Waterway"></td>
    <td><img src="Simulator%20views/Quad%20in%20rain.png" alt="The Quad in rain"></td>
  </tr>
</table>

More screenshots are in [`Simulator views/`](Simulator%20views/).

### 🗺 UC Davis Campus Map: an interactive 3D map

A lighter 3D map (about 2 MB) of every campus building, colored by use. It includes search, category filters, trees, shadows, sports markings, a compass and tilt and rotate controls. It works fully offline.

![UC Davis Campus Map](Map%20preview.png)

## Quick start

**Requirements:** a current browser with WebGL 2 (Chrome, Edge, Firefox or Safari). Python 3 and curl are needed only for live traffic and bus data.

```bash
# Simplest: open either file directly in your browser
open "UC Davis Live.html"
open "UC Davis Campus Map.html"

# With live traffic reports (and buses, if you have a feed token):
python3 source/simulator/server.py
```

On macOS you can also double-click **`Start UC Davis Live.command`**. It starts the local server on a random `127.0.0.1` port and opens your browser. Keep the Terminal window open while you play.

| Feature | Opened as a file | With `server.py` |
|---|:-:|:-:|
| 3D campus, controls, simulated traffic and buses | ✅ | ✅ |
| Live weather (Open-Meteo) | ✅ | ✅ |
| CHP incident reports | — | ✅ |
| Live Unitrans GPS (requires authorization) | — | ✅ |

## Controls

| Action | Keyboard / mouse | Touch |
|---|---|---|
| Fly · Walk · Bike · Cart | `1` `2` `3` `4` | Mode buttons |
| Move | `W` `A` `S` `D` or arrow keys | Joystick |
| Look around | Drag | Drag on the landscape |
| Boost | `Shift` | — |
| Descend / climb | `Q` / `E` | — |
| Brake (bike, cart) | `Space` | — |
| Follow camera ↔ first person | `C` | — |
| Hide / show controls | `H` | Eye icon |
| Search for a place | `/` | Search box |
| Photorealistic 3D · Street View | `P` · `V` | Menu |
| Leave the flight trial | `Esc` | — |

Click the clock to change the time of day, weather, labels, buses and pedestrians.
Campus map: drag to pan, scroll to zoom, right-drag or Shift-drag to tilt and rotate, `/` to search.

## Deploy

The server is a single Python file that uses only the standard library. It serves both pages and acts as a cached proxy for the live data feeds, so it runs on any host that gives it a `PORT`.

### Deploy on Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/KTH-Sys/ucd-map)

The repository includes a [`render.yaml`](render.yaml) Blueprint. It creates one free Python web service. The service has no build step and installs no packages, because both pages are already built and the server uses only the Python standard library.

#### Option A: Blueprint (recommended)

1. Click **Deploy to Render** above. Or fork this repository, then in the [Render Dashboard](https://dashboard.render.com) choose **New → Blueprint** and connect your fork.
2. Render reads `render.yaml` and lists one service, `uc-davis-live`. To get a different URL, change `name:` in `render.yaml` and push the change before this step.
3. Render asks for `SWIFTLY_AUTHORIZATION`. Paste the full `Authorization` header value for the Unitrans vehicle feed, or leave it blank to run without live bus positions.
4. Click **Deploy Blueprint**. The service shows **Live** once `/healthz` answers `ok`, which usually takes a minute or two.
5. Open `https://<service-name>.onrender.com/` for the simulator and `/map` for the campus map.

#### Option B: create the web service by hand

In the Dashboard, choose **New → Web Service**, connect the repository, and enter:

| Field | Value |
|---|---|
| Language | Python 3 |
| Branch | `main` |
| Root Directory | *(leave blank)* |
| Build Command | `echo "No build step"` |
| Start Command | `python3 source/simulator/server.py` |
| Instance Type | Free |
| Health Check Path (under **Advanced**) | `/healthz` |
| Environment variable (optional) | `SWIFTLY_AUTHORIZATION` |

Replace the default Build Command. It runs `pip install -r requirements.txt`, which fails because this repository has no `requirements.txt`.

#### After the first deploy

- **Updates:** Render redeploys automatically when you push to `main`. After you change anything in `source/`, rebuild the HTML files and commit them, because Render serves the committed files as they are.
- **Cold starts:** a free instance sleeps after about 15 minutes without traffic, and the next visit wakes it in 30–60 seconds. A paid instance stays awake.
- **Service URL:** if the service name is already taken, Render adds a suffix to the subdomain. Update the demo links at the top of this README to match.
- **Google imagery:** if your Google Maps Platform key is restricted by referrer, add `https://<service-name>.onrender.com/*` to its allowed referrers.
- **Bus token:** to add or change it later, open the service's **Environment** tab, edit `SWIFTLY_AUTHORIZATION` and save. Render restarts the service.

#### Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Build fails with `requirements.txt` not found | The Build Command is still the default. Set it to `echo "No build step"`. |
| Deploy times out with "no open ports detected" | The Start Command is wrong. It must be `python3 source/simulator/server.py`, run from the repository root, so the server binds to Render's `PORT`. |
| `/vehicles` returns 204 | No bus token is set. Buses use the simulated routes or the timetable instead. This is expected. |
| `/incidents` or `/weather` returns 503 | The upstream feed didn't respond. The server retries on the next request after its cache expires. |
| The page loads slowly | `/` serves a 21 MB file. Browsers cache it for 10 minutes. |

### Deploy anywhere else

Run `PORT=8000 python3 source/simulator/server.py` behind any reverse proxy. The host needs Python 3.9+ and `curl`.

### Routes

| Route | Serves | Cache |
|---|---|---|
| `/` | `UC Davis Live.html` | 10 min |
| `/map` | `UC Davis Campus Map.html` | 10 min |
| `/weather` | Open-Meteo current conditions for Davis | 10 min server-side |
| `/incidents` | CHP QuickMap incidents within the modeled area | 2.5 min server-side |
| `/vehicles` | Unitrans GTFS-realtime positions from Swiftly (204 if no token) | 30 s server-side |
| `/healthz` | Health check | — |

### Configuration

| Setting | Where | Purpose |
|---|---|---|
| `PORT` | Environment | Set by the host. When present, the server listens publicly on `0.0.0.0`. When absent, it stays on loopback and checks the Host header. |
| `SWIFTLY_AUTHORIZATION` | Environment (secret) | Optional. The full HTTP `Authorization` header value for the Unitrans vehicle feed. It never reaches the browser. |
| Google Maps Platform key | In the app: Time and weather → Real-world imagery | Optional. Stored only in the visitor's `localStorage`. Enable the **Map Tiles API** (3D) and the **Maps Embed API** (Street View). If you restrict the key by referrer, allow your deployed domain. |

## Project structure

```
.
├── UC Davis Live.html              # Built simulator (single file)
├── UC Davis Campus Map.html        # Built campus map (single file)
├── Start UC Davis Live.command     # macOS launcher for the local server
├── render.yaml                     # Render Blueprint
├── Simulator views/                # Screenshots
└── source/
    ├── index.html, main.js         # Campus map UI and renderer
    ├── map.json                    # Processed campus and city geometry
    ├── build.js                    # Builds UC Davis Campus Map.html
    ├── data/                       # Raw GIS and vector-tile inputs and prep scripts
    └── simulator/
        ├── game.js, scene.js, …    # Simulator modules (Three.js)
        ├── server.py               # Local or hosted server and data proxy
        ├── build.js                # Builds UC Davis Live.html
        ├── *.py                    # Data preparation (LiDAR, lighting, paths, GTFS…)
        ├── *.json                  # Processed datasets
        ├── art/, pack/             # Sculpture models, textures and skies
        └── README.md               # Detailed simulator notes and sources
```

## Development

**Requirements:** Node.js 18+ and npm. Google Chrome is needed for the Playwright tests. Python 3 with NumPy and Shapely 2 is needed only to regenerate data.

```bash
cd source
npm ci                      # install three.js, esbuild, playwright, …

node build.js               # rebuild "UC Davis Campus Map.html"
cd simulator && node build.js   # rebuild "UC Davis Live.html"
```

Both builds bundle the JavaScript with esbuild and inline the font, textures and data into one HTML file in the repository root.

**Tests** (headless Chrome through Playwright, macOS):

```bash
node source/check.js                              # campus map interactions
cd source/simulator
node test.js                                      # simulator smoke test: modes, search, trial, mobile
node verify.js                                    # local launcher and live feeds
node landmark-test.js "The Silo" "Shields Library"   # landmark views, with screenshots
node photoreal-test.js                            # Google 3D / Street View controls (needs an API key)
```

**Regenerating data:**

| Data | Command |
|---|---|
| Campus geometry | `cd source/data && node tiles.js && python3 prepare.py` |
| Unitrans timetable | `python3 source/simulator/timetable.py <gtfs.zip>` |
| LiDAR roof heights | `python3 lidar_fetch.py <workdir> ../map.json 10 && python3 lidar_tiers.py <workdir> ../map.json lidar.json` |
| Walkways | `python3 source/simulator/paths.py` |

Rebuild the HTML afterward. See [`source/README.md`](source/README.md) and [`source/simulator/README.md`](source/simulator/README.md) for the full notes.

## Data sources and credits

- **[UC Davis GIS](https://campusplanning.ucdavis.edu/gis):** building footprints, roads and walkways, grounds trees, street lighting, bike parking, public art, sports markings, water and boundaries.
- **[USGS 3DEP](https://www.usgs.gov/3d-elevation-program):** 2018 airborne LiDAR for roof heights, from [Entwine point tiles](https://usgs.entwine.io/).
- **[USDA NAIP 2022](https://gis.wildlife.ca.gov/images/rest/services/Base_Remote_Sensing/NAIP_2022/ImageServer):** aerial imagery, via CDFW.
- **[OpenFreeMap](https://openfreemap.org):** surrounding city © [OpenMapTiles](https://openmaptiles.org) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL.
- **[Open-Meteo](https://open-meteo.com):** weather. **[Caltrans QuickMap](https://quickmap.dot.ca.gov/):** CHP incidents. **[Unitrans GTFS](https://unitrans.ucdavis.edu/gtfs):** bus timetable.
- **[Poly Haven](https://polyhaven.com):** CC0 textures and skies (individual credits are in the [simulator README](source/simulator/README.md#poly-haven-cc0-credits)).
- **Libraries:** [three.js](https://threejs.org) (MIT), [3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS) (Apache-2.0), [DM Sans](https://fonts.google.com/specimen/DM+Sans) (SIL OFL), [esbuild](https://esbuild.github.io), [Playwright](https://playwright.dev).
- **Photorealistic 3D Tiles and Street View:** © Google and its data providers. Nothing from Google is bundled. These features stream at runtime only, with your own key.

## Accuracy and disclaimer

This is an **unofficial** fan project. It is not affiliated with, sponsored by or endorsed by the University of California, Davis. UC Davis names and marks belong to the Regents of the University of California.

The campus is an illustrative reconstruction:
- The ground is flat, buildings have no interiors, and many facades use general styles.
- Car, pedestrian and default bus positions are simulated.
- Data is a snapshot, so recent construction or closures may be missing.

Don't use it for navigation or travel decisions. Check the official [Unitrans](https://unitrans.ucdavis.edu) and [QuickMap](https://quickmap.dot.ca.gov) sites instead.

The Egghead sculpture models in `source/simulator/art/` come from the UC Davis virtual exhibition. They and the original reference photographs keep their respective rights and are **not** covered by this project's license.

## Contributing

Issues and pull requests are welcome, especially:
- More accurate landmark models and facades
- Data corrections, such as building names, heights and years
- Performance improvements on mobile
- Accessibility fixes

Please run the relevant build and tests before opening a PR. Keep the built HTML files in sync with `source/` by committing the output of `node build.js`.

## License

The project's own code is released under the [MIT License](LICENSE). Third-party data, libraries and assets keep the licenses listed under [Data sources and credits](#data-sources-and-credits). The Egghead sculpture models and their reference photographs are not covered by the MIT License (see [Accuracy and disclaimer](#accuracy-and-disclaimer)).
