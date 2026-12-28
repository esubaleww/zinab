# Zinab · ዝናብ

Zinab helps farmers in Ethiopia explore precipitation, temperature and soil estimates in English, Amharic and Afaan Oromo. Choose a field, choose a crop and ask a question by text or voice.

**Status** — Pilot preparation. Forecasts and soil values are estimates. Crop guidance is general and still needs local agronomic and language review.

## Try it

Use Node.js 24 and npm. Run the following from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Start with Bahir Dar, ask “Will it rain tomorrow?” and compare the answer with the second day of the forecast. Change the crop and try “Should I plant?”. Switch towns while offline to check that previous readings disappear.

The dashboard, common questions and language selection work without AI keys. A network connection is required to load new weather data. Search, map tiles, soil data, voice and additional question recognition depend on their respective providers.

Use **My crop**, **Forecast** or **Soil** to jump to each section on a phone. Open the location menu to pick a field on the map or use GPS. Zinab shows the mapped woreda or sub-city where available. Open **Location details** to check the pin.

Choose **5 days** or **16 days** under **Field forecast**. Both start today in Ethiopia. Compare daily lows and highs, total rainfall and the highest hourly chance of rain. The rainfall total and longest stretch below 1 mm per day follow the selected period. Missing days leave both calculations unavailable.

**Soil estimates** shows the source and depth alongside pH, clay and sand. Moisture loads with the weather. The other readings load separately and can be retried without losing the forecast. Select a pin inside your field to check its own coverage.

In **Ask Zinab**, tap a suggested question, type your own or choose **Tap to speak**. Tap again to finish within 30 seconds. **Cancel** during recording discards the clip and keeps any typed draft. Use the pencil to correct a transcript. If you had started another question, choose **Restore my draft** to get it back. **New question** returns to the panel.

Choose **Listen to today’s forecast** for a local briefing with the Ethiopian calendar date, retrieval time on the Ethiopian clock, today’s high and low, rainfall today and tomorrow, peak hourly chance of rain, estimated soil moisture and a crop check. The language menu controls the interface, microphone and playback.

The **My crop** guide works independently of voice services. Compare the signs for your crop with the field and select a stage. Try “What growth stage?” or “What does flowering look like?”. Switch fields or crops to start a new observation.

Before sowing, enter the Gregorian start and end dates for your variety and field under **Planting window**. Choose **See matching days** to compare those dates with the forecast. Ask “Should I plant tomorrow?” to check where tomorrow falls. The two [published examples](docs/plan.md#planting-windows) are for reference only. Confirm dates and field readiness locally.

## Optional configuration

Copy [.env.example](.env.example) to `.env.local` if you need external AI services. Leave unused keys blank. Restart after changing server settings. Keep keys on the server and out of Git.

| Setting | Used for |
| --- | --- |
| `GROQ_API_KEY`, `GROQ_MODEL` | Classifying questions the local parser cannot recognize |
| `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2` | English and Amharic transcription and speech. The second key is a fallback |
| `ADDIS_API_KEY` | Afaan Oromo transcription and speech |
| `NOMINATIM_SEARCH_URL` | Alternative Nominatim-compatible search endpoint |
| `NEXT_PUBLIC_OSM_TILE_URL` | Alternative Leaflet tile template, configured at build time |

Use HTTPS when testing voice and GPS on a phone. Localhost is suitable for desktop development. The browser asks for location or microphone access only after a user action.

## Verify changes

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

The automated tests use fixtures and mocked services. Use the [field checklist](docs/field-testing.md) to verify real devices, pronunciation, forecast comprehension and recovery on poor connections.

## Project documents

- [Project plan and release gates](docs/plan.md)
- [Architecture and data quality](docs/architecture.md)
- [Woreda boundaries, sources and coverage](docs/woredas.md)
- [HTTP API and migration notes](docs/api-spec.md)
- [Pilot checklist](docs/field-testing.md)
- [Guide for future contributors](CONTRIBUTING.md)

## Sources and limits

[Open-Meteo](https://open-meteo.com/en/docs) provides modeled weather and soil moisture. [ISRIC SoilGrids](https://www.isric.org/explore/soilgrids) provides 0–5 cm estimates. When none are available, the six public town presets can use [iSDAsoil](https://registry.opendata.aws/isdasoil/) 0–20 cm estimates at those exact coordinates ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). See [soil data and attribution](docs/architecture.md#town-soil-estimates). Search and maps use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). A field can differ from the surrounding model grid. Confirm decisions with an agricultural development agent familiar with the site.
