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

The first three milestones describe the initial implementation. The pilot, field accuracy study, offline launch and outbound alerts remain proposed work.

## Crop guidance

### Growth stages

Choose a crop under **My crop**, then select the stage that best fits observations across the field. The guide covers preparation before sowing, emergence, leaf growth, flowering, grain filling and maturity. These are broad categories. Conditions vary within a field and between varieties. If unsure, clear the stage and compare the physical signs with a development agent.

The selected stage informs field checks and answers to “What growth stage?” in all three languages. Asking about a different stage shows its signs without changing the selection. A crop or field change clears it. The observation lives in the current tab until reload. Weather, soil estimates and days since sowing cannot determine a stage.

Sources for identification include the University of Minnesota guides to [maize](https://extension.umn.edu/agriculture/crop-production/corn/growth-and-development), [wheat](https://extension.umn.edu/agriculture/crop-production/small-grains/spring-wheat-growth-and-development-guide) and [barley](https://extension.umn.edu/agriculture/crop-production/small-grains/spring-barley-growth-and-development-guide), [Texas A&M on sorghum](https://mytexas.ag.tamu.edu/publications/sorghum-growth-and-development/), and [KEPHIS, teff observations on pages 97–98](https://www.kephis.go.ke/sites/default/files/2025-05/NPT%20MANUAL%20-%20ALL%20CROPS%20with%20photos-January%202025%20Edition.pdf#page=97). The guide uses physical signs only. Ethiopian variety, wording and language review is still pending.

### Planting windows

Enter dates from a local development agent for the selected field, season and variety. Zinab compares both endpoints with the 16-day forecast and marks matching days. The rain total covers only the dates shown under **Forecast coverage**. A missing reading in that period makes the total unavailable. Dates outside the forecast have no forecast total.

Two examples show how local practice varies. Select a source under **Compare published calendars** to see its dates for the current crop. Examples never populate the date fields, trigger a recommendation or get selected by GPS.

| Published example | Scope |
| --- | --- |
| [Mayese One agronomy report, table 12, printed page 16](https://www.amhpasidp.gov.et/uploads/Mayese%201%20diversion%20weir%20agronomy%20report.pdf#page=25) | Rain-fed Meher practices in kebeles 034 and 035, Mehal Sayent, South Wollo. The 2016 survey is historical. |
| [Ministry of Agriculture community guide, item 6](https://www.moa.gov.et/wp-content/uploads/2024/11/202308_Flood-based-Farming-TTLM-for-Community_2-pages-compressed-1.pdf#page=51) | Flood-based farming in Aba’ala, Afar. Actual timing depends on floodwater. The example gives no dates for wheat. |

Before adding more calendars, verify the source table, calendar system, crop, geography, water supply and season. Review the entries and translations with local advisers.

### Field observations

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
