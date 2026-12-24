# HTTP API

## Status and scope

These routes serve Zinab's web client. They use same-origin requests and JSON unless otherwise noted. They require no user account. Configure quotas, request body limits and spending controls at the deployment boundary before exposing paid services publicly.

| Method | Path | Request | Success | Expected failures |
| --- | --- | --- | --- | --- |
| POST | `/api/conditions` | JSON `{lat, lon}` as numbers | `{lat, lon, fetchedAt, facts}` | 400 invalid coordinates or extra fields, 503 weather unavailable |
| POST | `/api/district` | JSON `{lat, lon}` as numbers | `{district: {woreda, zone, region}}` or `{district: null}` when the point has no unique match | 400 invalid coordinates or extra fields, 503 boundary data unavailable |
| GET | `/api/search` | `q` of 2–100 characters and optional `lang` | `{results: [{name, displayName, lat, lon}]}` | 400 invalid input, 429 retry after one second, 502 provider failure |
| POST | `/api/text-ask` | JSON `{text}` of 1–360 characters | `{topic}` | 400 invalid or unexpected input. Model failure returns the topic `unknown` |
| GET | `/api/voice` | `language` | `{available}` indicating configured credentials | Unsupported language reports false |
| POST | `/api/voice` | Multipart fields `audio` and `language` | `{question}` containing up to 360 characters | 400 missing recording, 413 over 3 MiB, 415 unsupported format, 422 unclear or long question, 502 upstream, 503 configuration |
| POST | `/api/tts` | JSON `{text, language}` up to 1,000 characters | Binary WAV or MP3 | 400 invalid input, 413 oversized body, 502 upstream, 503 configuration |

Language codes are `en`, `am` and `om`. Error responses carry an `error` string. The UI translates its own failure messages. Voice input accepts WebM, Ogg, WAV and M4A including audio-only MP4. The browser stops recording at 30 seconds. Playback can fall back to an installed device voice matching the selected language.

## Forecast contract

A request for the public Bahir Dar preset uses these coordinates.

```json
{"lat": 11.59, "lon": 37.39}
```

`fetchedAt` is an ISO timestamp. `facts.daily` contains 16 rows starting today in Ethiopia. Each row has `date`, `rainMm`, `rainProb`, `tMax` and `tMin`. Each numeric field may be null. Complete totals, dry-run length, today's high and moisture, and soil estimates appear alongside the rows. See [measurement definitions](architecture.md) and the TypeScript `ComputedFacts` type. The endpoint returns private, non-cacheable responses.

## Migration from the MVP

- The browser now calls `/api/conditions`. It no longer passes computed weather or soil facts to an AI model.
- `/api/text-ask` returns a classification from `rain`, `temperature`, `weather`, `soil`, `planting`, `irrigation`, `growth`, `drySpell`, `nextRain` or `unknown`. The UI resolves time and formats the final answer. Recognized weekday names refer to their first occurrence in the forecast. An ISO date must be in the forecast.
- `/api/voice` returns a transcript only. The web client sends the final localized wording separately to `/api/tts`. That endpoint now returns audio bytes instead of JSON with base64.
- The old `/api/explain` and `/api/translate` endpoints were removed. The dashboard uses measured facts and prewritten translations. Migrate any separate clients before deploying.

## Provider references

- Gemini [transcription](https://ai.google.dev/gemini-api/docs/speech-to-text) and [speech generation](https://ai.google.dev/gemini-api/docs/speech-generation)
- Addis AI [transcription](https://docs.addisassistant.com/docs/capabilities/speech-to-text) and [speech generation](https://docs.addisassistant.com/docs/capabilities/text-to-speech)
