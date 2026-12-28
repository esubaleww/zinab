# Architecture and data quality

## Request flow

1. The Next.js App Router renders a dashboard for the initial Bahir Dar preset. A user can explicitly select a search result, map pin or device location. The map loads only on request. Zinab looks up the administrative area on its own server, independently of the weather. GPS and pins use the exact selected coordinates for the forecast. The label never moves the pin to a town center.
2. The client requests weather and soil profiles independently for the selected coordinates. The server checks a rectangular service area and indexes weather readings by date in Ethiopia. The rectangle limits the map extent and includes some territory outside Ethiopia. Settlement search filters to Ethiopia.
3. The client renders measurements, forecast rows and answers from a single snapshot. An aborted request cannot replace the active place. The hook hides any result whose coordinate and refresh key no longer match. Refreshing, switching fields, changing language or choosing a different crop resets the assistant and stops playback.
4. Common typed questions resolve locally. Unrecognized topics can be classified by Groq. Only a topic on the allowlist is accepted. The model does not supply the date, number, unit or displayed prose. An unsupported question or time range receives a limitation message.
5. A spoken question is transcribed in the selected language and follows the same path. Localized templates insert the selected day's measurements before optional speech synthesis. The language setting controls both directions.

## Code map

| Path | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Current place, language, crop and active snapshot |
| `src/components/LocationPicker.tsx` | Manual search, GPS, saved places, interactive map |
| `src/lib/woredas.ts` | Point-in-polygon lookup against a [local administrative boundary snapshot](woredas.md) |
| `src/lib/hooks/useConditions.ts` | Request cancellation, refresh and visibility checks |
| `src/lib/services/conditions.ts` | Join weather dates and optional soil data |
| `src/lib/connectors/` | Provider parsing, unit checks, timeouts and soil caching |
| `src/lib/facts.ts` | Measurements, complete-period totals and dry runs |
| `src/lib/ai/intent.ts`, `answer.ts` and `questions.ts` | Local interpretation, dated answers, quick questions and spoken replies |
| `src/lib/ai/crops.ts` | Crop-specific observations for discussion |
| `src/lib/agronomy/stages.ts` | Localized signs and field checks for the selected crop and observed stage |
| `src/lib/agronomy/window.ts` | Gregorian date validation, inclusive forecast overlap, status and localized wording |
| `src/lib/agronomy/references.ts` | [Published calendars](plan.md#planting-windows) with explicit geographic and farming limits |
| `src/lib/ai/speech.ts` | Provider routing, audio validation and playback cache |
| `src/lib/ethiopianTime.ts` and `src/lib/ai/briefing.ts` | Ethiopian dates, local clock and spoken summaries of the active forecast |
| `src/app/api/` | [HTTP API](api-spec.md) |

## Measurement definitions

| Field | Meaning and limits |
| --- | --- |
| Daily dates | Gregorian dates in Africa/Addis_Ababa. Today starts at midnight EAT. Missing days keep their calendar positions. |
| Precipitation | Open-Meteo daily precipitation sum in mm. The historical total covers the previous seven complete days. The forecast covers today and 15 further days. |
| Chance of rain | Maximum hourly precipitation probability for the day. It does not describe the probability of rain across the whole day. |
| Temperature | Forecast daily maximum and minimum in °C. The dashboard headline reports the maximum. |
| Longest dry run | Longest consecutive span under 1 mm per day in the 16-day forecast. This is a descriptive statistic. Crop risk requires further evidence. |
| Soil moisture | Modeled volumetric water content at 3–9 cm at 15:00 EAT. Multiply m³/m³ by 100. A single estimate cannot establish a trend. |
| Soil profile | SoilGrids mapped means at 0–5 cm. Divide pH × 10 and clay/sand g/kg by 10 to obtain pH and percentages. Some town centres lack coverage. |

Missing precipitation invalidates a total and dry run for any period that includes the gap. Zero remains valid. Weather expires on a local date change or after an hour, checked every 30 seconds while visible and on return to the tab. The displayed refresh timestamp records retrieval time. Provider model runs may be older.

The [Open-Meteo documentation](https://open-meteo.com/en/docs) describes daily and hourly fields. See [ISRIC data definitions](https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_01.html) and [service availability](https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_02.html) before planning coverage.

## Town soil estimates

[SoilGrids masks some land cover](https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_01.html), including urban areas and inland water. When all three requested readings are absent or the provider fails, the server checks for an exact coordinate match in `data/town-soil.json`. Other pins never inherit a town sample. Any usable SoilGrids reading keeps that whole profile at its original depth, even if incomplete.

The six public preset pixels come from [iSDAsoil by Innovative Solutions for Decision Agriculture](https://registry.opendata.aws/isdasoil/), accessed 24 December 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The script extracts band 1 (`mean_0_20`) of the [30 m soil maps](https://www.isda-africa.com/isdasoil/isdasoil-on-aws/) at 0–20 cm. It divides [pH](https://isdasoil.s3.amazonaws.com/soil_data/ph/ph.json) by 10 and retains [clay](https://isdasoil.s3.amazonaws.com/soil_data/clay_content/clay_content.json) and [sand](https://isdasoil.s3.amazonaws.com/soil_data/sand_content/sand_content.json) as percentages. These are static model estimates. The app sends no user coordinates to iSDA.

To regenerate after changing a public preset, install the Node dependencies and Python packages `rasterio` and `certifi`. Run `python scripts/sample-town-soil.py` and review the changed readings before committing the JSON. The deployed app needs only the JSON.

## Local date and speech

Ask Zinab displays forecast dates in the Ethiopian calendar. Planting answers keep the Gregorian dates used in the planner for comparison. Speech uses Ethiopian dates in both cases. The same dated measurements feed both versions.

An unsent question stays in memory across a forecast refresh, including a failed refresh and retry. Refreshing clears the answer and cancels pending work. Changing field, crop, stage, planting dates or language also clears the draft. Cancelling while recording discards the clip before upload. Once transcription begins, cancellation can stop the client waiting for a result, but the provider may already have received the clip.

The heading and spoken dates use the [Ethiopian calendar](https://ethiopianembassy.org/ethiopian-time/). The [Ethiopian clock](https://www.ethiopia-emb.or.jp/e-front/e-profile/) counts from 12 at 06:00 and again at 18:00 EAT. The update label reads the retrieval instant in Addis Ababa with a daypart. A reading of 07:05 EAT becomes 1:05 in the morning. The forecast day still changes at local midnight. Weather keys, date inputs and the published planting examples remain Gregorian.

The full briefing uses the active forecast, the mapped district or preset, and a field check for the selected crop and stage. Listening expands dates and measurement units. A voice provider may receive the district name along with the spoken text. Raw GPS coordinates are excluded from the generated briefing. Playback and recording tests use mocked providers. Check actual device playback and local phrasing before a pilot.

## Crop observations and dates

The crop guide, planting planner, forecast and assistant share one selection. Changing the field or crop clears the stage and dates. Selecting a stage after sowing clears the dates. Changing language preserves both inputs. Changing the stage or dates clears the previous reply and stops playback.

The planner uses the first date of the current Ethiopian forecast as today. Each date in the overlap must have exactly one valid rainfall amount for the total to be available. A request about a specific day or the coming week narrows the comparison to that period. Irrigation questions do not use sowing dates.

Selections live in page memory until reload. The planner never submits dates to weather or classification services. A spoken question or an answer read aloud may include dates and passes through the relevant speech provider.

## Failure handling and privacy

- Forecast requests time out after eight seconds. Independent soil requests have 12 seconds upstream. An outage of either service leaves the other usable.
- Complete SoilGrids profiles use exact coordinates, up to 256 entries for 24 hours, at most five upstream requests per minute per process. Concurrent identical requests share one fetch. Incomplete results remain retryable.
- Search caches up to 256 results for a day and throttles requests to one per second per process. Use a shared limiter or alternative provider before scaling. Follow [Nominatim usage rules](https://operations.osmfoundation.org/policies/nominatim/) and [tile usage rules](https://operations.osmfoundation.org/policies/tiles/).
- Saved places live in this browser under `zinab.saved-places.v1`. Weather services receive the chosen coordinates. Map providers receive requested tile areas. Search sends submitted place names. The app does not require a farmer account.
- Groq receives unrecognized questions when configured. Speech providers receive a recording or the text to read aloud. The app does not intentionally log transcripts. Speech clips are cached in process for up to ten minutes, limited to 8 MiB of audio. Review provider handling and hosting logs before a pilot.
- The client can still answer common questions against a loaded snapshot during a brief outage. Loading a new place or reopening the app requires a network connection.
