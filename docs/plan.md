# Zinab project plan

## Goal

A farmer can select a place, ask about near-term rain in a familiar language and repeat back the right day, measurement and uncertainty. The first pilot should establish whether that interaction is useful on a phone under real connectivity conditions.

## Milestones

| Order | Work | Evidence to move forward |
| --- | --- | --- |
| 1 · Answer accuracy | Bind each measurement to its own date and unit. Restrict the language model to topic selection. | Regression tests distinguish 0 mm and 12 mm tomorrow even when totals match. A temperature cannot become rainfall. |
| 2 · Data reliability | Use Ethiopian calendar days in the Gregorian calendar, preserve missing values, isolate selected coordinates and bound upstream waits. | Tests cover midnight in Ethiopia, broken provider responses, true zeroes, partial soil data and stale dates. |
| 3 · Farmer experience | Provide three written languages, optional speech, manual GPS, town selection, a map, saved places and crop-specific checks. | Review the responsive UI and verify crop, location and language changes clear the previous reply. Confirm speech on actual devices before public claims. |
| 4 · Supervised pilot | Select one woreda and two crops with local development agents. Review wording and test comprehension in each supported language. | Complete [field testing](field-testing.md) and record open problems by device, language and task. |
| 5 · Responsible expansion | Compare forecasts with dated local observations. Test demand for alerts, low-bandwidth access and an opt-in SMS or call service. | Establish forecast quality, costs, consent and an opt-out process before sending any notifications. |

The first three milestones describe implementation in this branch. The pilot, field accuracy study, offline launch and outbound alerts remain proposed work.

## Crop guidance

Early versions assigned the same risk badge to all crops using rainfall totals and dry runs. The dashboard now reports those values directly. Each crop has a different field check. The forecast cannot establish root-zone water, cultivar, drainage, irrigation access or sowing readiness.

| Crop | Observation to discuss | Reference |
| --- | --- | --- |
| Teff | Surface moisture during emergence | [Ethiopian irrigation project agronomy report, section 10.6](https://pasidp-moa.gov.et/wp-content/uploads/2020/10/Misrar-Agronomy-Report.pdf) |
| Maize | Root-zone moisture at flowering and grain filling | [FAO, water shortages, table 2](https://www.fao.org/4/t7202e/t7202e05.htm) |
| Wheat | Water stress at flowering | [FAO, water shortages, table 2](https://www.fao.org/4/t7202e/t7202e05.htm) |
| Sorghum | Water stress during flowering and grain formation | [FAO, water shortages, table 2](https://www.fao.org/4/t7202e/t7202e05.htm) |
| Barley | Moisture during establishment and flowering | [Ethiopian irrigation project agronomy report, section 10.8](https://pasidp-moa.gov.et/wp-content/uploads/2020/10/Misrar-Agronomy-Report.pdf) |

Before adding a planting recommendation, document the region, variety, growth stage, data requirements and source. Have a local agronomist review the proposed rule and failure cases. Test it against field observations across seasons. Retain an explicit unavailable result when inputs are insufficient.

## Before public deployment

- Review translations and speech with native speakers, including place names, dates, percentages and millimetres.
- Configure HTTPS, provider spending limits, request quotas and shared rate limits. Verify map, soil and forecast provider terms for the expected usage.
- Agree on data retention, access to operational logs and redaction of precise locations, transcripts and recordings.
- Record response times, unavailable measurements, failed audio and recovery rates without storing farmers’ questions. Define an outage response and budget owner before rollout.
