# UC Davis Campus Map

Open **UC Davis Campus Map.html** in a current WebGL 2 browser. The map, font, and data are embedded. The Google Maps and attribution links use the internet.

Drag to pan, scroll to zoom, and right-drag or Shift-drag to turn and tilt. On a touchscreen, drag with one finger or pinch and twist with two. Press / to search. The compass points the map north, and Home restores the initial view. Select a colored swatch to mute that category. The layers menu controls labels, trees, shadows, and sports markings.

## Editing

Use index.html for layout and main.js for interaction, colors, and rendering. The compact map.json contains the derived campus and city geometry. From this source directory, run `npm ci` if dependencies are missing, then `node build.js` to rebuild the standalone file in the parent directory. The Chrome interaction test runs with `node check.js` on macOS.

## Data

This unofficial visualization focuses on the main Davis campus. Building categories combine use records and name-based classifications. Some features have no name or construction year. Heights are approximate, with fallbacks based on floor counts or building footprint size. The rendering exaggerates heights by 1.8×. Tree sizes, shadows and ground colors are illustrative. The map is a snapshot and does not show live access or closures.

* [UC Davis GIS](https://campusplanning.ucdavis.edu/gis) provides [building footprints and records](https://gis.ucdavis.edu/server/rest/services/Community_Basemap_Buildings2/MapServer/0), [roads and walkways](https://gis.ucdavis.edu/server/rest/services/UC_Davis_Roads_Pathways/FeatureServer/0), [grounds tree locations](https://gis.ucdavis.edu/server/rest/services/Grounds_Tree_Database/FeatureServer/0), [street centerlines](https://gis.ucdavis.edu/server/rest/services/UCD_Street_Centerlines/FeatureServer/0), [sports markings, water and boundaries](https://gis.ucdavis.edu/server/rest/services/Base_UC_Davis_Basemap/MapServer).
* Surrounding buildings, streets and land cover use [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL. Original vector tiles and inputs are in data.
* The file embeds Three.js (MIT) and DM Sans (SIL Open Font License). Notices are included in the HTML.

To regenerate the processed geometry from the saved inputs, run `node tiles.js` and `python3 prepare.py` inside data with Shapely 2 installed. Rebuild the HTML from the source directory afterward.
