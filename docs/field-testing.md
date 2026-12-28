# Field testing in one woreda

**Proposed checklist before a pilot.** No field results or approvals are recorded here. Use a supervised rehearsal to decide which languages, devices and tasks are ready to try with a larger group.

## 1. Prepare with the local development agent

- [ ] Choose one woreda, two public locations within it and two crops grown locally. Record the build commit, date, phone models, browsers and network conditions.
- [ ] Ask a development agent to review the crop wording for the local season. Ask fluent speakers to check written and spoken Amharic (`am`), Afaan Oromo (`om`) and English (`en`), especially dates, units and expressions of uncertainty.
- [ ] Invite farmers with different levels of phone and reading experience. Aim for five independent sessions per language. Record any language or device without enough coverage as untested.
- [ ] Explain in each participant’s preferred language that the forecast can be wrong. Use practice questions. Leave real planting and irrigation decisions to the farmer and their local adviser.
- [ ] Ask permission before taking notes. Explain that external services may process locations, questions or audio. Offer a preset town and typing. Ask separately before using GPS or the microphone. Anyone can skip a task or stop.
- [ ] Use anonymous session numbers. Keep names, phone numbers, exact field coordinates, audio and private transcripts out of shared notes and GitHub. Agree who keeps the notes and when to delete them.

## 2. Observe one farmer at a time

Let the farmer try each task before giving hints. Record each hint. Ask the farmer to explain the answer in their own words.

| Task | What to check |
| --- | --- |
| Select a language, town and crop | The farmer can identify the selected town and crop. Declining location access still allows town selection. |
| Find a field | Compare two known pins in different woredas. Confirm the district with the development agent. Open location details, save and reopen a pin, and verify the forecast stays tied to the pin. Check the missing district message. |
| Listen to today’s forecast | Confirm the Ethiopian date, morning or evening clock reading, location, temperature range, rainfall amounts for each day, soil estimate and crop check. Ask the participant to repeat the difference between zero and unavailable. |
| Ask about tomorrow’s rain | Compare the reply with the same forecast snapshot and the next calendar day in Ethiopia. Ask what the millimetres and percentage each mean. |
| Switch the forecast length | Compare 5 and 16 days. Ask what changes in the rainfall summary and what the previous seven days refer to. Check that marked planting dates match the Gregorian inputs and the corresponding Ethiopian dates. |
| Check soil coverage | Compare the Bahir Dar preset with a field pin. Ask which depth the pH and texture describe, where moisture comes from and whether these are field measurements. A missing profile must never inherit a neighbouring town’s readings. |
| Repeat by voice, with permission | Check the recording timer and finish the question. Verify the transcript and day. Use the pencil to correct a word and send again. Listen for the right language, units and numbers. Stop playback, then choose New question. |
| Ask about soil and planting | The farmer can distinguish a model estimate from a measurement taken in the field and identify what to confirm with the development agent. Switch crops and check that the guidance changes. |
| Compare a sowing window | Enter practice dates that extend beyond the forecast. Ask which days the total covers, what a missing value means and whether a highlighted day proves the field is ready. Repeat with reversed dates, a single day and dates outside the forecast. |
| Check the source and reset the dates | Compare the examples for wheat. The Aba’ala example has no dates and neither example changes the inputs. Changing language preserves dates. Switching field, crop or choosing a stage after sowing clears them. |
| Try a second town | Check the new place against the forecast. The previous answer and audio must clear. Remove any saved test locations from a shared phone afterward. |

Use natural wording first. For a repeatable comparison, try “Will it rain tomorrow?”, “ነገ ዝናብ ይዘንባል?” and “Boruu ni roobaa?”.

## 3. Rehearse failures before the pilot

- [ ] Delay the soil response. Check the weather while it loads. Block soil, retry it and verify that the forecast stays in place. Switch locations before a delayed reply arrives and check that only the new location’s readings appear.
- [ ] Type part of a practice question, then deny microphone access. Check the draft. With permission, cancel once while recording and once during transcription. Check that the draft stays usable and no late answer starts playing.
- [ ] With a draft in the box, tap a suggestion and edit it. Restore the original draft. Repeat, submit the edited question, then choose New question and check the original draft again.
- [ ] Refresh with a draft and a blocked forecast request. Reconnect and retry from Ask Zinab. Check that the draft survives, the old reply clears and all four quick questions work in each language without a classification service.
- [ ] Stop a reply while audio loads. Block playback, try again and verify that the written answer stays readable and the pencil still lets you edit the question.
- [ ] On a slow connection, switch from the first town to the second before the first request returns. Repeat during voice playback and while waiting for a reply. Block the second request. Verify that the first town’s numbers never appear under the second town’s name.
- [ ] Disconnect after loading a forecast. Change towns, then reconnect and retry. Check that the failure is visible and recovery shows the selected place. Record a cold offline launch separately.
- [ ] With controlled test data, compare tomorrow with 0 mm and 12 mm while keeping the same forecast total. Then remove tomorrow’s rainfall and soil moisture. Missing values must stay unavailable. Zero rain must remain zero.
- [ ] Repeat at 200% text size and with a phone screen reader. Check the location dialog, crop options, question field and recording status without relying on colour or sound.

## 4. Decide what can proceed

For each attempt, record the anonymous session number, language, device, task, network, elapsed time, help needed, expected outcome, observed outcome and follow-up owner. Record skipped attempts separately.

| Proposed acceptance check | Decision |
| --- | --- |
| Place, date, units, missing values and crop guidance | Zero mismatches, invented readings or unconditional planting instructions across all checks. Pause on any such error, fix it and repeat the affected cases in all languages. |
| Understanding and independent use | At least four of five farmers per language can select a place and crop, obtain the correct rain answer and explain its uncertainty without help. Report counts per language. |
| Speech | For each language and device combination proposed for voice use, at least four of five consented trials capture the intended question. Every spoken reading matches the written value and unit. Keep unverified combinations out of voice claims. |
| Recovery | All denied-permission and simulated outage checks leave a usable alternative or an honest unavailable state. Every retry after service returns shows the correct place. |

Record the development agent’s review, unresolved issues and agreed scope before expanding. These checks assess comprehension and agreement with the data shown. Forecast accuracy in the field needs separate dated observations over a season.
