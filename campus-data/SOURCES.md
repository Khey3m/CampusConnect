# Map sources

## Central Mindanao University, Musuan

[cmu.json](cmu.json) contains an extract of roads, paths, water, green spaces and building outlines from [OpenStreetMap](https://www.openstreetmap.org/#map=17/7.86055/125.05050), retrieved December 18, 2026. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived GeoJSON database is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The snapshot contains 340 features and 56 searchable buildings and landmarks. A marker is the mean of the outline vertices, so it can fall outside an irregular building. It is an approximate destination. College abbreviations are search shortcuts. Each source link opens the OpenStreetMap way. The edit date is for that feature, and does not imply field verification. Some names, shapes and paths may be missing or outdated. CMU has not endorsed this snapshot.

Both clients use the same local file with no tile service. Location is optional, used once on the device, and never submitted to CampusConnect. Opening Directions shares the destination coordinates with Google Maps. The external service may request location separately.

### Refresh from the repository root

Run these commands in PowerShell with Python 3 installed.

```powershell
New-Item -ItemType Directory -Force artifacts/map | Out-Null
curl.exe --fail --location "https://api.openstreetmap.org/api/0.6/map?bbox=125.036,7.846,125.061,7.875" --output artifacts/map/cmu.osm
if ($LASTEXITCODE -eq 0) { python scripts/campus-map.py }
npm.cmd --prefix admin-web test
```

Review names, way IDs, excluded features, abbreviation mappings and positions against the new source. Update the snapshot counts and date above. Rebuild the web and Android clients to ship the changes. The script uses the local date, so generate on the day of download.

## Demo rooms

The original places.json and buildings.geojson contain synthetic names and positions near zero degrees latitude and longitude. They support directory editing and fictional room searches separately. Admin directory changes only affect demo entries.
